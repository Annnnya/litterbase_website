/* 3D geometry and reference-based motion for the LitterBase prototype. */
const buildRobotScene = (() => {
  const { Group, Vector3, Mesh, MeshStandardMaterial, BoxGeometry, CylinderGeometry } = THREE;
  const Y = new Vector3(0, 1, 0);
  const point = (x, y, z = 0) => new Vector3(x, y, z);
  const metal = (color, roughness = .45, metalness = .15) =>
    new MeshStandardMaterial({ color, roughness, metalness });

  function buildRobotScene() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#becad1');
    scene.fog = new THREE.Fog('#becad1', 8, 16);
    const camera = new THREE.PerspectiveCamera(35, 1, .04, 35);
    const robot = new Group();
    scene.add(robot);

    const shell = metal('#85847e');
    const joint = metal('#515357');
    const arm = metal('#24272d');
    const rubber = metal('#202123', .9, 0);
    const cardboard = metal('#aa8460', .96, 0);
    const tape = metal('#d1ba97', .72, 0);
    const blue = metal('#2069aa');
    const white = metal('#e4e0d5');
    const red = metal('#a83e35');
    const lens = new MeshStandardMaterial({ color: '#83c8ed', emissive: '#286fc8', emissiveIntensity: 1.8 });
    const beamMaterial = new THREE.MeshBasicMaterial({
      color: '#459ad2', transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide
    });

    const parts = [];
    let component = 'mobility';

    function mesh(shape, material, parent, position) {
      const object = new Mesh(shape, material);
      object.position.copy(position);
      object.castShadow = object.receiveShadow = true;
      parent.add(object);
      if (component) parts.push({ object, component, material });
      return object;
    }

    function box(parent, material, size, position, bevel = 0) {
      if (!bevel) return mesh(new BoxGeometry(...size), material, parent, position);
      const [width, height, depth] = size;
      const x = width / 2 - bevel;
      const y = height / 2 - bevel;
      const face = new THREE.Shape().moveTo(-x, -y).lineTo(x, -y)
        .lineTo(x, y).lineTo(-x, y).closePath();
      const shape = new THREE.ExtrudeGeometry(face, {
        depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
        bevelSegments: 3, steps: 1
      });
      shape.translate(0, 0, -(depth - 2 * bevel) / 2);
      return mesh(shape, material, parent, position);
    }

    function cylinder(parent, material, radius, height, position, segments = 28) {
      return mesh(new CylinderGeometry(radius, radius, height, segments), material, parent, position);
    }

    function orient(link, a, b) {
      link.position.copy(a).lerp(b, .5);
      link.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize());
      link.scale.y = a.distanceTo(b);
    }

    function rod(parent, material, radius, a, b) {
      const link = cylinder(parent, material, radius, 1, point(0, 0), 16);
      orient(link, a, b);
      return link;
    }

    function cable(points, material, radius = .009) {
      const route = new THREE.CatmullRomCurve3(points);
      mesh(new THREE.TubeGeometry(route, 24, radius, 7, false), material, robot, point(0, 0));
    }

    box(robot, shell, [1.46, .34, .63], point(0, .79), .04);
    box(robot, joint, [.10, .19, .39], point(.73, .82), .025);
    box(robot, lens, [.016, .10, .036], point(.79, .83, .13), .005);
    box(robot, white, [1.05, .042, .60], point(.18, .99), .012);
    box(robot, blue, [.26, .12, .27], point(0, 1.07, .08), .012);
    box(robot, arm, [.19, .074, .16], point(.17, 1.04, -.17), .01);
    component = 'perception';
    box(robot, arm, [.11, .095, .12], point(.70, 1.08, -.19), .013);
    const cameraLens = cylinder(robot, lens, .032, .015, point(.765, 1.08, -.19));
    cameraLens.rotation.z = Math.PI / 2;
    component = 'mobility';
    cable([point(.61, 1.09, .08), point(.38, 1.17, .19), point(.14, 1.07, .19), point(-.3, 1.04, .24)], red);
    cable([point(.68, 1.09, -.19), point(.49, 1.13, -.27), point(.01, 1.04, -.26), point(-.39, 1.19, -.23)], white);

    const wheels = [];
    for (const front of [-1, 1]) {
      for (const side of [-1, 1]) {
        const hip = point(front * .56, .81, side * .39);
        const knee = point(front * .66 + .10, .47, side * .47);
        const axle = point(front * .56 - .12, .176, side * .52);
        const motor = cylinder(robot, joint, .106, .19, hip);
        motor.rotation.x = Math.PI / 2;
        for (const [a, b, width] of [[hip, knee, .155], [knee, axle, .119]]) {
          const segment = box(robot, shell, [.155, 1, width], point(0, 0), .035);
          orient(segment, a, b);
        }
        for (const bolt of [hip, knee]) {
          const cap = cylinder(robot, joint, .043, .017, bolt.clone().add(point(0, 0, side * .092)));
          cap.rotation.x = Math.PI / 2;
        }
        const wheel = new Group();
        wheel.position.copy(axle);
        robot.add(wheel);
        for (const [material, radius, width] of [[rubber, .174, .124], [shell, .127, .133]]) {
          const disc = cylinder(wheel, material, radius, width, point(0, 0));
          disc.rotation.x = Math.PI / 2;
        }
        for (let index = 0; index < 26; index++) {
          const angle = index * 2 * Math.PI / 26;
          const tread = box(wheel, rubber, [.024, .014, .112], point(.172 * Math.sin(angle), .172 * Math.cos(angle)));
          tread.rotation.z = -angle;
        }
        wheels.push(wheel);
      }
    }

    component = 'collection';
    const binCenter = -.44;
    const bin = new Group();
    bin.position.set(binCenter, 1.01, 0);
    robot.add(bin);
    box(bin, cardboard, [.52, .039, .48], point(0, .02));
    for (const side of [-1, 1]) {
      box(bin, cardboard, [.52, .23, .028], point(0, .114, side * .226));
      box(bin, cardboard, [.026, .23, .45], point(side * .248, .114));
      box(bin, tape, [.075, .22, .009], point(.145, .12, side * .244));
    }
    box(bin, white, [.19, .098, .003], point(-.08, .124, .242));

    component = 'manipulation';
    const shoulder = point(.54, 1.155);
    cylinder(robot, white, .145, .05, point(.54, 1.014));
    box(robot, arm, [.215, .16, .21], point(.54, 1.105), .016);
    const upper = box(robot, arm, [.115, 1, .14], point(0, 0), .025);
    const lower = box(robot, arm, [.095, 1, .109], point(0, 0), .02);
    const armWire = rod(robot, red, .009, point(0, 0), point(1, 0));
    const elbowMotor = cylinder(robot, joint, .08, .154, point(0, 0));
    elbowMotor.rotation.x = Math.PI / 2;
    const wrist = new Group();
    robot.add(wrist);
    box(wrist, arm, [.138, .11, .12], point(0, .067), .013);
    box(wrist, joint, [.087, .059, .049], point(0, .062, .076), .008);
    const wristLens = cylinder(wrist, lens, .018, .011, point(0, .062, .105));
    wristLens.rotation.x = Math.PI / 2;
    const jaws = [-1, 1].map(side => {
      const jaw = box(wrist, arm, [.047, .12, .034], point(0, .038, side * .065), .01);
      jaw.rotation.x = side * .12;
      return jaw;
    });

    component = null;
    const object = new Group();
    scene.add(object);
    const bottle = metal('#9aa7a7', .26, .17);
    const profile = [[0, -.116], [.044, -.116], [.052, -.100], [.049, -.058],
      [.047, -.045], [.050, -.025], [.039, -.006], [.050, .028], [.045, .063],
      [.035, .081], [.017, .097], [.016, .114]];
    const bottleMesh = mesh(new THREE.LatheGeometry(profile.map(([radius, height]) =>
      new THREE.Vector2(radius, height)), 24), bottle, object, point(0, 0));
    bottleMesh.rotation.z = Math.PI / 2;
    bottleMesh.scale.z = .82;
    const bottleCap = cylinder(object, joint, .019, .023, point(-.114, 0));
    bottleCap.rotation.z = Math.PI / 2;
    const label = cylinder(object, metal('#77838a', .63, .08), .0505, .045, point(.034, 0));
    label.rotation.z = Math.PI / 2;
    label.scale.z = .82;

    const target = new Group();
    scene.add(target);
    const blueLine = new THREE.LineBasicMaterial({ color: '#1d689d' });
    const outline = new THREE.EdgesGeometry(new BoxGeometry(.30, .15, .18));
    target.add(new THREE.LineSegments(outline, blueLine));
    const reticle = mesh(new THREE.RingGeometry(.13, .138, 48),
      new THREE.MeshBasicMaterial({ color: '#398bc4', side: THREE.DoubleSide }), target, point(0, -.04));
    reticle.rotation.x = -Math.PI / 2;
    const beam = mesh(new THREE.CylinderGeometry(.024, .17, 1, 4, 1, true), beamMaterial, scene, point(0, 0));
    beam.castShadow = beam.receiveShadow = false;

    const floor = mesh(new THREE.PlaneGeometry(40, 40), metal('#c0c5c6', .94, 0), scene, point(0, -.004));
    floor.rotation.x = -Math.PI / 2;
    floor.castShadow = false;
    const grid = new THREE.GridHelper(24, 60, '#a7b0b6', '#aeb8bf');
    grid.position.y = .002;
    scene.add(grid);
    scene.add(new THREE.HemisphereLight('#eef7ff', '#907e6e', 2.15));
    const key = new THREE.DirectionalLight('#fff3e4', 3);
    key.position.set(3, 6, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = key.shadow.camera.bottom = -4;
    key.shadow.camera.right = key.shadow.camera.top = 4;
    key.shadow.normalBias = .025;
    scene.add(key);
    const fill = new THREE.DirectionalLight('#d2eaff', 1.5);
    fill.position.set(-4, 3, -3);
    scene.add(fill);

    const idle = point(.64, 1.89);
    const pickup = point(1.11, .052);
    const upperLength = .624;
    const lowerLength = .673;
    const fullReach = upperLength + lowerLength;
    const lifted = point(.98, 1.73);
    const overhead = point(shoulder.x, shoulder.y + fullReach);
    const drop = point(binCenter, 1.38);
    const parked = point(binCenter + .15, 1.58);
    const foldStart = { operation: .73, action: .59 };
    const litterX = 1.52;
    const modes = {
      operation: [
        [0, -.72, idle], [.24, .41, idle], [.34, .41, idle], [.50, .41, pickup],
        [.55, .41, pickup], [.66, .41, lifted], [foldStart.operation, .41, overhead],
        [.81, .41, drop], [.89, .41, drop], [1, .41, parked]
      ],
      physical: [[0, -.77, idle], [.82, .41, idle], [1, .41, idle]],
      perception: [[0, .26, idle], [.32, .41, idle], [1, .41, idle]],
      action: [[0, .41, idle], [.29, .41, pickup], [.36, .41, pickup], [.54, .41, lifted],
        [foldStart.action, .41, overhead], [.73, .41, drop], [.84, .41, drop], [1, .41, parked]]
    };

    const viewFocus = point(0, 0);
    const inspectionShots = {
      perception: [[.78, 1.04, -.14], [2.3, .9, -1.8]],
      mobility: [[0, .76, .1], [2.2, 1.1, 4.2]],
      manipulation: [[.52, 1.31, 0], [1.8, 1.20, 3.2]],
      collection: [[-.38, 1.1, 0], [-2.05, 1.55, 2.95]]
    };
    const signal = new THREE.Color('#80d8ae');
    const muted = new THREE.Color('#36464e');
    let wireframe = false;
    function setComponent(name) {
      const active = name !== 'overview';
      for (const part of parts) {
        if (!active) {
          part.object.material = part.material;
        } else {
          part.inspection ??= part.material.clone();
          const selected = part.component === name;
          part.inspection.color.copy(part.material.color).lerp(selected ? signal : muted, selected ? .48 : .66);
          part.object.material = part.inspection;
        }
        part.object.material.wireframe = wireframe;
      }
    }
    function aimAtComponent(name) {
      if (!inspectionShots[name]) return;
      const [target, offset] = inspectionShots[name];
      viewFocus.set(...target).add(robot.position);
      camera.position.set(...offset).add(viewFocus);
      camera.lookAt(viewFocus);
    }
    function setWireframe(enabled) {
      wireframe = enabled;
      for (const group of [robot, object]) {
        group.traverse(mesh => {
          if (mesh.isMesh) mesh.material.wireframe = enabled;
        });
      }
    }

    function setPose(mode, progress) {
      const timeline = modes[mode];
      const next = Math.max(1, timeline.findIndex(frame => frame[0] >= progress));
      const [start, fromX, fromHand] = timeline[next - 1];
      const [end, toX, toHand] = timeline[next];
      const t = THREE.MathUtils.smoothstep(progress, start, end);
      const baseX = THREE.MathUtils.lerp(fromX, toX, t);
      const hand = fromHand.clone().lerp(toHand, t);
      robot.position.x = baseX;
      for (const wheel of wheels) wheel.rotation.z = -baseX / .174;

      const delta = hand.clone().sub(shoulder);
      const distance = Math.min(delta.length(), fullReach);
      const direction = delta.normalize();
      // The shoulder and elbow pitch fore and aft in the same vertical plane.
      // The elbow switches sides at full extension, then folds over the bin.
      const foldingBack = progress > (foldStart[mode] ?? 1);
      const bendSide = foldingBack ? -1 : 1;
      const perpendicular = point(-direction.y, direction.x);
      const along = (upperLength ** 2 + distance ** 2 - lowerLength ** 2) / (2 * distance);
      const bend = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2));
      const elbow = shoulder.clone().addScaledVector(direction, along)
        .addScaledVector(perpendicular, bend * bendSide);
      orient(upper, shoulder, elbow);
      orient(lower, elbow, hand);
      orient(armWire, shoulder.clone().add(point(0, 0, .079)), elbow.clone().add(point(0, 0, .079)));
      elbowMotor.position.copy(elbow);
      wrist.position.copy(hand);

      const grip = mode === 'operation' ? [.55, .82] : mode === 'action' ? [.36, .76] : [2, 2];
      const closed = progress >= grip[0] && progress < grip[1];
      jaws.forEach((jaw, index) => { jaw.position.z = (index ? 1 : -1) * (closed ? .053 : .089); });
      if (closed) object.position.set(baseX + hand.x, hand.y, hand.z);
      else if (progress >= grip[1]) {
        const fall = THREE.MathUtils.smoothstep(progress, grip[1], grip[1] + .07);
        object.position.set(baseX + binCenter, THREE.MathUtils.lerp(drop.y, 1.075, fall), 0);
      } else object.position.set(litterX, .049, 0);

      const scanning = mode === 'perception' ? progress > .12 : mode === 'operation' && progress >= .10 && progress <= .43;
      beam.visible = target.visible = scanning;
      if (scanning) {
        target.position.copy(object.position);
        const lensOrigin = cameraLens.position.clone().add(point(baseX + .0075, 0));
        orient(beam, object.position, lensOrigin);
        beamMaterial.opacity = .13 + .07 * Math.sin(progress * 25) ** 2;
      }

      const shots = {
        operation: [[3.6, 2.46, 4.55], [.3, .88, 0]],
        physical: [[2.8, 1.63, 4.35], [.02, .71, 0]],
        perception: [[3.32, 2.22, 3.78], [.74, .86, 0]],
        action: [[3.17, 2.59, 4.3], [.59, 1.06, 0]]
      };
      const [position, focus] = shots[mode];
      camera.position.set(...position);
      viewFocus.set(...focus);
      camera.lookAt(viewFocus);
    }

    return { scene, camera, setPose, setWireframe, setComponent, aimAtComponent, focus: viewFocus };
  }
  return buildRobotScene;
})();
