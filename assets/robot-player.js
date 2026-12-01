(() => {
  const modes = {
    operation: {
      duration: 8500,
      text: 'The wheeled platform’s front camera detects the bottle. The base moves into reach, then the SO-101 arm lifts the bottle and folds back over the collection bin.'
    },
    physical: {
      duration: 4000,
      text: 'Four powered wheels carry the AgiBot D1 Ultra base, arm, electronics and collection bin into pickup range.'
    },
    perception: {
      duration: 4300,
      text: 'The wheeled platform’s front camera detects the plastic bottle and tracks it as the base rolls into pickup range. The blue overlay illustrates the camera view.'
    },
    action: {
      duration: 6500,
      text: 'The SO-101 wrist lowers over the target. The gripper closes and lifts the bottle. The arm folds backward over the onboard bin and releases it.'
    }
  };

  const inspections = {
    overview: ['operation', 0, 'Integrated prototype with wheeled platform, front camera, arm and bin.'],
    perception: ['perception', .48, 'Front RGB camera · Image input for candidate object detection and tracking.'],
    mobility: ['physical', .43, 'AgiBot D1 Ultra · Four powered wheels position the arm near the target.'],
    manipulation: ['action', .39, 'SO-101 arm · The gripper closes, lifts, and folds back over the bin.'],
    collection: ['action', .82, 'Onboard collection bin · The arm releases the target above the bin.']
  };

  const scriptBase = new URL('.', document.currentScript.src);
  let dependencies;

  function loadScript(file) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL(file, scriptBase);
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }

  function setupViewer(root) {
    const viewport = root.querySelector('.robot-viewport');
    const canvas = root.querySelector('canvas');
    const fallback = root.querySelector('.robot-fallback');
    const controls = root.querySelector('.robot-controls');
    const buttons = [...root.querySelectorAll('[data-robot-mode]')];
    const play = root.querySelector('.robot-play');
    const slider = root.querySelector('input[type=range]');
    const description = root.querySelector('.robot-description');

    const loading = root.querySelector('.robot-loading');
    const componentButtons = [...root.querySelectorAll('[data-component]')];
    const componentNote = root.querySelector('[data-component-note]');
    const orbitEnabled = root.hasAttribute('data-orbit');
    let initialized = false;

    async function startViewer() {
      if (initialized) return;
      initialized = true;
      if (loading) loading.hidden = false;

      let renderer;
      try {
        dependencies ??= loadScript('three/three.min.js').then(() => loadScript('robot-scene.js'));
        await dependencies;
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = .93;
      } catch {
        if (loading) loading.hidden = true;
        return;
      }
      if (loading) loading.hidden = true;

      const { scene, camera, setPose, setWireframe, setComponent, aimAtComponent, focus } = buildRobotScene();
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      let mode = 'operation';
      let progress = 0;
      let previous = 0;
      let frame = 0;

      let yaw = 0;
      let pitch = 0;
      let zoom = 1;
      let component = 'overview';
      let transition;
      let transitionFrame = 0;
      let lastView;

      function stopTransition() {
        cancelAnimationFrame(transitionFrame);
        transitionFrame = 0;
        transition = undefined;
      }

      function inspect(name, animate = true) {
        if (!Object.hasOwn(inspections, name)) return;
        pause();
        stopTransition();
        if (animate && !reduced.matches && lastView) {
          transition = { ...lastView, start: performance.now() };
        }
        component = name;
        [mode, progress] = inspections[name];
        setComponent(name);
        if (componentNote) componentNote.textContent = inspections[name][2];
        for (const button of componentButtons) {
          button.setAttribute('aria-pressed', String(button.dataset.component === name));
        }
        for (const button of buttons) {
          button.setAttribute('aria-pressed', String(button.dataset.robotMode === mode));
        }
        description.textContent = modes[mode].text;
        syncTimeline();
        pause();
        draw();
      }
      componentButtons.forEach(button => button.addEventListener('click', () => inspect(button.dataset.component)));
      root.addEventListener('robot-inspect', event => inspect(event.detail));

      function draw() {
        setPose(mode, progress);
        if (component !== 'overview') aimAtComponent(component);
        let look = focus;

        if (orbitEnabled) {
          const offset = camera.position.clone().sub(focus);
          const orbit = new THREE.Spherical().setFromVector3(offset);
          orbit.theta += yaw;
          orbit.phi = THREE.MathUtils.clamp(orbit.phi + pitch, .22, Math.PI / 2 - .05);
          orbit.radius *= zoom;
          camera.position.copy(focus).add(offset.setFromSpherical(orbit));
          camera.lookAt(focus);
        }
        if (transition) {
          const t = Math.min(1, (performance.now() - transition.start) / 560);
          const ease = 1 - Math.pow(1 - t, 3);
          camera.position.lerpVectors(transition.position, camera.position, ease);
          look = transition.focus.clone().lerp(focus, ease);
          if (t < 1) {
            cancelAnimationFrame(transitionFrame);
            transitionFrame = requestAnimationFrame(draw);
          } else {
            stopTransition();
          }
        }
        if (transition || orbitEnabled || component !== 'overview') camera.lookAt(look);
        if (componentButtons.length || root.hasAttribute('data-story-view')) {
          lastView = { position: camera.position.clone(), focus: look.clone() };
        }
        renderer.render(scene, camera);
      }

      if (orbitEnabled) {
        const wire = root.querySelector('.tech-wire');
        let drag;

        function moveView(horizontal, vertical, scale = 1) {
          yaw += horizontal;
          pitch = THREE.MathUtils.clamp(pitch + vertical, -1, 1);
          zoom = THREE.MathUtils.clamp(zoom * scale, .55, 1.75);
          draw();
        }

        canvas.addEventListener('pointerdown', event => {
          if (event.button !== 0 || drag) return;
          canvas.focus({ preventScroll: true });
          drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
          canvas.setPointerCapture(event.pointerId);
        });
        canvas.addEventListener('pointermove', event => {
          if (drag?.id !== event.pointerId) return;
          moveView((drag.x - event.clientX) * .009, (drag.y - event.clientY) * .009);
          drag.x = event.clientX;
          drag.y = event.clientY;
        });
        canvas.addEventListener('lostpointercapture', () => { drag = undefined; });
        canvas.addEventListener('wheel', event => {
          if (document.activeElement !== canvas) return;
          event.preventDefault();
          moveView(0, 0, Math.sign(event.deltaY) > 0 ? 1.08 : 1 / 1.08);
        }, { passive: false });
        canvas.addEventListener('keydown', event => {
          const steps = {
            ArrowLeft: [.12, 0], ArrowRight: [-.12, 0],
            ArrowUp: [0, -.12], ArrowDown: [0, .12],
            '+': [0, 0, 1 / 1.1], '=': [0, 0, 1 / 1.1], '-': [0, 0, 1.1]
          };
          const step = steps[event.key];
          if (!Array.isArray(step)) return;
          event.preventDefault();
          moveView(...step);
        });
        wire.addEventListener('click', () => {
          const enabled = wire.getAttribute('aria-pressed') !== 'true';
          wire.setAttribute('aria-pressed', String(enabled));
          setWireframe(enabled);
          draw();
        });
        root.querySelector('.tech-reset').addEventListener('click', () => {
          yaw = pitch = 0;
          zoom = 1;
          draw();
        });
      }

      function resize() {
        const { clientWidth: width, clientHeight: height } = viewport;
        if (!width || !height) return;
        camera.aspect = width / height;
        camera.fov = width / height < 1.35 ? 45 : 35;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        draw();
      }

      function pause() {
        cancelAnimationFrame(frame);
        frame = 0;
        play.textContent = progress >= 1 ? 'Replay' : 'Play';
      }

      function syncTimeline() {
        slider.value = Math.round(progress * 1000);
        slider.setAttribute('aria-valuetext', Math.round(progress * 100) + '%');
      }

      function tick(now) {
        progress = Math.min(1, progress + Math.min(now - previous, 50) / modes[mode].duration);
        previous = now;
        draw();
        syncTimeline();
        if (progress < 1) frame = requestAnimationFrame(tick);
        else pause();
      }

      function resume() {
        if (progress >= 1) progress = 0;
        previous = performance.now();
        frame = requestAnimationFrame(tick);
        play.textContent = 'Pause';
      }

      function select(button) {
        pause();
        stopTransition();
        if (component !== 'overview') {
          component = 'overview';
          setComponent(component);
          if (componentNote) componentNote.textContent = inspections.overview[2];
          for (const option of componentButtons) option.setAttribute('aria-pressed', String(option.dataset.component === component));
        }
        mode = button.dataset.robotMode;
        progress = 0;
        for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
        description.textContent = modes[mode].text;
        syncTimeline();
        draw();
        if (!reduced.matches) resume();
      }

      buttons.forEach(button => button.addEventListener('click', () => select(button)));
      play.addEventListener('click', () => frame ? pause() : resume());
      slider.addEventListener('input', () => {
        progress = Number(slider.value) / 1000;
        pause();
        syncTimeline();
        draw();
      });
      function pauseOffscreen() {
        if (document.hidden || root.closest('[hidden]')) {
          pause();
          stopTransition();
        }
      }

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting) {
            pause();
            stopTransition();
          } else if (root.dataset.inspection && root.dataset.inspection !== component) {
            inspect(root.dataset.inspection, false);
          }
        }).observe(root);
      }
      document.addEventListener('visibilitychange', pauseOffscreen);
      addEventListener('hashchange', pauseOffscreen);
      canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        pause();
        controls.hidden = true;
        fallback.hidden = false;
        canvas.hidden = true;
      });
      canvas.addEventListener('webglcontextrestored', () => {
        canvas.hidden = false;
        resize();
        controls.hidden = false;
        fallback.hidden = true;
      });

      canvas.hidden = false;
      resize();
      if ('ResizeObserver' in window) new ResizeObserver(resize).observe(viewport);
      else addEventListener('resize', resize);
      controls.hidden = false;
      fallback.hidden = true;
      if (root.dataset.inspection) inspect(root.dataset.inspection, false);
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        startViewer();
      }, { rootMargin: '150px' });
      observer.observe(root);
    } else {
      startViewer();
    }
  }

  document.querySelectorAll('.robot-player').forEach(setupViewer);
})();
