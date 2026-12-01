(() => {
  const header = document.querySelector('.header');
  const menu = document.querySelector('.nav-toggle');
  const navigation = document.querySelector('.navigation');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const updateScroll = () => header.classList.toggle('scrolled', scrollY > 24);

  function closeMenu() {
    navigation.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  }

  menu.addEventListener('click', () => {
    const open = navigation.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
    if (open) navigation.querySelector('a').focus();
  });
  navigation.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) closeMenu();
  });

  addEventListener('scroll', updateScroll, { passive: true });
  addEventListener('resize', updateScroll);
  addEventListener('hashchange', () => {
    closeMenu();
    updateScroll();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navigation.classList.contains('open')) {
      closeMenu();
      menu.focus();
    }
  });
  updateScroll();

  if (!motion.matches && 'IntersectionObserver' in window) {
    const hero = document.querySelector('.machine-hero');
    hero.classList.add('machine-enter');
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('image-revealed');
        reveal.unobserve(entry.target);
      }
    }, { threshold: .12 });
    for (const image of document.querySelectorAll('[data-image-reveal]')) reveal.observe(image);
  }
})();
