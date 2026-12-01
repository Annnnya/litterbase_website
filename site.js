(() => {
  const routes = {
    home: ['index', 'Swiss field robotics', 'A prototype for selective litter collection on difficult terrain.'],
    solution: ['solution', 'The Robot', 'Explore the LitterBase prototype, the verified pickup sequence and an interactive reconstruction.'],
    technology: ['technology', 'Technology', 'See the prototype’s perception, onboard compute, mobility and manipulation systems.'],
    impact: ['impact', 'Applications', 'Explore alpine cleanup challenges and plan a hypothetical supervised trial.'],
    about: ['about', 'Company', 'How the first prototype was built in Leukerbad, with photos from the hackathon.'],
    team: ['team', 'Team', 'Meet the seven contributors behind the LitterBase prototype and get in touch.'],
    demo: ['demo', 'Prototype demo', 'Watch the original footage of a controlled litter pickup.'],
    pilot: ['pilot', 'Explore a pilot', 'Learn about a proposed supervised field pilot for robotic litter collection.']
  };
  const pages = [...document.querySelectorAll('[data-site-page]')];
  const navLinks = [...document.querySelectorAll('.navigation a, .nav-cta')];
  let scrollFrame;

  function route(moveFocus) {
    const [name, anchor] = location.hash.replace(/^#\/?/, '').split('/');
    const routeName = Object.hasOwn(routes, name) ? name : 'home';
    const [pageName, title, description] = routes[routeName];
    document.body.dataset.route = routeName;
    const page = pages.find(item => item.dataset.sitePage === pageName);
    for (const item of pages) {
      item.hidden = item !== page;
      if (item !== page && item.id === 'content') item.removeAttribute('id');
    }
    page.id = 'content';
    for (const image of page.querySelectorAll('img[data-src]')) {
      if (image.dataset.srcset) image.srcset = image.dataset.srcset;
      image.src = image.dataset.src;
      delete image.dataset.src;
    }
    for (const video of page.querySelectorAll('video[data-poster]')) {
      video.poster = video.dataset.poster;
      delete video.dataset.poster;
    }
    document.title = `${title} | LitterBase`;
    document.querySelector('meta[name="description"]').content = description;
    document.querySelector('meta[property="og:title"]').content = document.title;
    document.querySelector('meta[property="og:description"]').content = description;
    for (const link of navLinks) {
      const current = link.getAttribute('href') === '#/' + routeName;
      link.classList.toggle('active', current);
      if (current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    for (const video of document.querySelectorAll('video')) {
      if (video.closest('[hidden]') && !video.paused) video.pause();
    }

    const target = document.getElementById(anchor || (name === 'watch' ? 'watch' : ''));
    const section = target && page.contains(target) ? target : null;
    if (moveFocus) {
      const heading = (section || page).querySelector('h1, h2, h3') || page;
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      if (section) section.scrollIntoView({ behavior: 'instant' });
      else if (moveFocus) scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  addEventListener('hashchange', () => route(true));
  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    document.getElementById('content').focus();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#/"]');
    if (link?.getAttribute('href') === location.hash && !event.metaKey && !event.ctrlKey &&
        !event.shiftKey && !event.altKey && event.button === 0) route(true);
  });
  route(false);

  const calculator = document.getElementById('mission-calculator');
  const inputs = [...calculator.querySelectorAll('input')];
  const currency = new Intl.NumberFormat('en-CH', { style: 'currency', currency: 'CHF' });
  const manualOut = document.getElementById('manualOut');
  const robotOut = document.getElementById('robotOut');
  const result = document.getElementById('scenarioResult');
  function calculate() {
    if (inputs.some(input => !input.validity.valid)) {
      manualOut.value = robotOut.value = '—';
      result.textContent = 'Enter a non-negative value within range for each assumption.';
      return;
    }
    const [rate, manualHours, robotCost, supervision, setup, travel, maintenance, recovery] =
      inputs.map(input => input.valueAsNumber);
    const manual = rate * manualHours;
    const robot = robotCost + (supervision + setup + recovery) * rate + travel + maintenance;
    manualOut.value = currency.format(manual);
    robotOut.value = currency.format(robot);
    const difference = robot - manual;
    result.textContent = Math.abs(difference) < .005 ? 'The assumed costs are equal.' :
      `The robot-assisted scenario is ${currency.format(Math.abs(difference))} ${difference > 0 ? 'higher' : 'lower'} under these assumptions.`;
  }
  calculator.addEventListener('input', calculate);
  calculator.addEventListener('submit', event => event.preventDefault());
  calculate();
})();
