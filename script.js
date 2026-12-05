/**
 * Oria Records — new site behaviour
 * 1. Intro sequence (skippable, reduced-motion aware)
 * 2. Glass nav that appears after a short scroll
 * 3. Mobile menu
 * 4. Scroll reveals for OUT / NOW and content
 */

(() => {
  const html = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hasIO = 'IntersectionObserver' in window;

  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  /* ------------------------------------------------------------
     1. Intro
     ------------------------------------------------------------ */

  const intro = document.getElementById('intro');
  const skipIntroButton = document.getElementById('intro-skip');
  const introWords = intro ? Array.from(intro.querySelectorAll('.intro__word')) : [];
  const introLogo = intro ? intro.querySelector('.intro__logo') : null;

  /* Words appear and disappear one at a time; the logo then closes the sentence. */
  const WORD_HOLD = 560;
  const WORD_GAP = 180;
  const LOGO_HOLD = 1000;
  const START_DELAY = 340;

  let introFinished = false;
  let introTimers = [];

  function introLater(callback, delay) {
    introTimers.push(window.setTimeout(callback, delay));
  }

  function clearIntroTimers() {
    introTimers.forEach((timer) => window.clearTimeout(timer));
    introTimers = [];
  }

  function finishIntro() {
    if (introFinished) return;
    introFinished = true;
    clearIntroTimers();
    html.classList.remove('is-intro');
    document.body.classList.add('is-ready');
    window.removeEventListener('keydown', onIntroKeydown);
    if (!intro) return;
    intro.classList.add('is-out');
    window.setTimeout(() => intro.remove(), 700);
  }

  function skipIntro() {
    if (introFinished || !intro) return;
    finishIntro();
  }

  function playIntro() {
    let at = START_DELAY;

    introWords.forEach((word) => {
      introLater(() => word.classList.add('is-on'), at);
      introLater(() => word.classList.remove('is-on'), at + WORD_HOLD);
      at += WORD_HOLD + WORD_GAP;
    });

    introLater(() => introLogo?.classList.add('is-on'), at);
    introLater(() => introLogo?.classList.remove('is-on'), at + LOGO_HOLD);
    introLater(finishIntro, at + LOGO_HOLD + 320);
  }

  function onIntroKeydown(event) {
    if (event.key === 'Escape') skipIntro();
  }

  if (!intro || reduceMotion.matches) {
    if (intro) intro.remove();
    finishIntro();
  } else {
    playIntro();

    skipIntroButton?.addEventListener('click', skipIntro);

    intro.addEventListener('click', (event) => {
      if (event.target === intro) skipIntro();
    });

    window.addEventListener('keydown', onIntroKeydown);
  }

  /* ------------------------------------------------------------
     2. Navigation visibility
     ------------------------------------------------------------ */

  const nav = document.getElementById('nav');
  const menuToggle = document.getElementById('nav-toggle');
  const menuPanel = document.getElementById('nav-panel');
  const SHOW_AFTER = 90;
  const navAlwaysVisible = !intro;
  let scrollTicking = false;

  function updateNav() {
    if (!nav) return;
    const shouldShow = navAlwaysVisible || window.scrollY > SHOW_AFTER;
    nav.classList.toggle('is-visible', shouldShow);
    nav.inert = !shouldShow;
    if (!shouldShow) closeMenu();
    scrollTicking = false;
  }

  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateNav);
  }

  if (nav) {
    nav.inert = true;
    window.addEventListener('scroll', onScroll, { passive: true });
    updateNav();
  }

  /* ------------------------------------------------------------
     3. Mobile menu
     ------------------------------------------------------------ */

  function setMenu(open) {
    if (!menuToggle || !menuPanel) return;
    menuPanel.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  function closeMenu() {
    if (menuPanel && !menuPanel.hidden) setMenu(false);
  }

  menuToggle?.addEventListener('click', () => {
    if (!menuPanel) return;
    setMenu(menuPanel.hidden);
  });

  menuPanel?.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuPanel && !menuPanel.hidden) {
      setMenu(false);
      menuToggle?.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!menuPanel || menuPanel.hidden || !nav) return;
    if (event.target instanceof Node && !nav.contains(event.target)) closeMenu();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 860) closeMenu();
  });

  /* ------------------------------------------------------------
     4. Scroll reveals
     ------------------------------------------------------------ */

  const revealTargets = document.querySelectorAll('.reveal, .outnow');

  document.querySelectorAll('.releases__list .release').forEach((item, index) => {
    item.style.setProperty('--d', `${Math.min(index, 3) * 60}ms`);
  });

  function revealAll() {
    revealTargets.forEach((element) => element.classList.add('is-in'));
  }

  if (hasIO && !reduceMotion.matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }
    );

    revealTargets.forEach((element) => observer.observe(element));
  } else {
    revealAll();
  }

  reduceMotion.addEventListener?.('change', (event) => {
    if (event.matches) revealAll();
  });

  /* ------------------------------------------------------------
     5. Footer year
     ------------------------------------------------------------ */

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
