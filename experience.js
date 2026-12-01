(() => {
  const film = document.querySelector('[data-film-screen] video');
  const filmHome = film.parentElement;
  for (const player of document.querySelectorAll('[data-film-screen]')) {
    const trigger = player.querySelector('[data-film-play]');
    trigger.addEventListener('click', async () => {
      if (film.parentElement !== player) film.parentElement.classList.remove('is-playing');
      player.append(film);
      film.hidden = false;
      player.classList.add('is-playing');
      film.focus({ preventScroll: true });
      try { await film.play(); } catch { /* Native controls remain usable. */ }
    });
  }
  addEventListener('hashchange', () => {
    if (!film.closest('[hidden]') && !film.closest('main')?.hidden) return;
    film.pause();
    film.parentElement.classList.remove('is-playing');
    filmHome.append(film);
    film.hidden = true;
  });
  if ('IntersectionObserver' in window) {
    const filmObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) film.pause();
    });
    filmObserver.observe(film);
  }

  const excerpts = {
    detect: 'Annotated front camera',
    position: 'Platform positioning',
    manipulate: 'Gripper approach and grasp',
    collect: 'Lift and deposit'
  };
  let activeClip;
  let openButton;
  const dialog = document.createElement('dialog');
  dialog.className = 'clip-dialog';
  dialog.innerHTML = '<div class="clip-heading"><h2 id="clip-title"></h2><button type="button" aria-label="Close excerpt">Close</button></div>';
  dialog.setAttribute('aria-labelledby','clip-title');
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    activeClip?.pause();
    activeClip?.remove();
    if (!openButton?.closest('[hidden]')) openButton?.focus({ preventScroll: true });
  });
  document.body.append(dialog);
  for (const button of document.querySelectorAll('[data-clip]')) {
    button.addEventListener('click', () => {
      const name = button.dataset.clip;
      if (!Object.hasOwn(excerpts, name)) return;
      openButton = button;
      dialog.querySelector('h2').textContent = excerpts[name];
      activeClip = document.createElement('video');
      activeClip.controls = true;
      activeClip.playsInline = true;
      activeClip.src = 'assets/film/' + name + '.mp4';
      dialog.append(activeClip);
      dialog.showModal();
      activeClip.play().catch(() => {});
    });
  }
  addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      film.pause();
      activeClip?.pause();
    }
  });

  function selectIn(group, key, panelKey) {
    const buttons = [...group.querySelectorAll('[data-' + key + ']')];
    const panels = [...group.querySelectorAll('[data-' + panelKey + ']')];
    buttons.forEach(button => button.addEventListener('click', () => {
      const value = button.getAttribute('data-' + key);
      if (!value) return;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      panels.forEach(panel => { panel.hidden = panel.getAttribute('data-' + panelKey) !== value; });
    }));
  }
  for (const group of document.querySelectorAll('[data-vision-switch]')) {
    selectIn(group, 'vision', 'vision-panel');
  }
  for (const group of document.querySelectorAll('.engineering-flow')) {
    selectIn(group, 'node', 'node-info');
  }

  const viewer = document.querySelector('[data-story-view]');
  const chapters = [...document.querySelectorAll('[data-story-step]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 961px)');
  const mobileControls = [...document.querySelectorAll('[data-story-select]')];
  const story = viewer.closest('.product-story');
  let chapter;
  let scrollFrame;
  function setChapter(step) {
    if (step === chapter) return;
    chapter = step;
    viewer.dataset.inspection = step;
    viewer.dispatchEvent(new CustomEvent('robot-inspect', { detail: step }));
    for (const button of mobileControls) {
      button.setAttribute('aria-pressed', String(button.dataset.storySelect === step));
    }
    for (const article of chapters) {
      article.querySelector('button').setAttribute('aria-pressed', String(article.dataset.storyStep === step));
    }
  }
  for (const article of chapters) article.querySelector('button').addEventListener('click', () => setChapter(article.dataset.storyStep));
  setChapter('perception');
  for (const button of mobileControls) {
    button.addEventListener('click', () => setChapter(button.dataset.storySelect));
  }

  function sampleStory() {
    if (scrollFrame || reduced.matches || !wide.matches || story.closest('[hidden]')) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      const focus = innerHeight * .58;
      const bounds = story.getBoundingClientRect();
      if (bounds.top > focus || bounds.bottom < focus) return;
      const nearest = chapters.reduce((best, article) => {
        const rect = article.getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height / 2 - focus);
        return distance < best.distance ? { distance, article } : best;
      }, { distance: Infinity, article: chapters[0] });
      setChapter(nearest.article.dataset.storyStep);
    });
  }
  addEventListener('scroll', sampleStory, { passive: true });
  addEventListener('resize', sampleStory);
})();
