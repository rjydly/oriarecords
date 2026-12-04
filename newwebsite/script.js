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
  let introFinished = false;

  function finishIntro() {
    if (introFinished) return;
    introFinished = true;
    html.classList.remove('is-intro');
    document.body.classList.add('is-ready');
    window.removeEventListener('keydown', onIntroKeydown);
    if (intro) intro.remove();
  }

  function skipIntro() {
    if (introFinished || !intro) return;
    intro.classList.add('is-skipped');
    window.setTimeout(finishIntro, 360);
  }

  function onIntroKeydown(event) {
    if (event.key === 'Escape') skipIntro();
  }

  if (!intro || reduceMotion.matches) {
    if (intro) intro.remove();
    finishIntro();
  } else {
    const introTimer = window.setTimeout(finishIntro, 3700);

    skipIntroButton?.addEventListener('click', () => {
      window.clearTimeout(introTimer);
      skipIntro();
    });

    intro.addEventListener('click', (event) => {
      if (event.target === intro) {
        window.clearTimeout(introTimer);
        skipIntro();
      }
    });

    window.addEventListener('keydown', onIntroKeydown);
  }

  /* ------------------------------------------------------------
     2. Navigation visibility
     ------------------------------------------------------------ */

  const nav = document.getElementById('nav');
  const SHOW_AFTER = 90;
  let scrollTicking = false;

  function updateNav() {
    if (!nav) return;
    const shouldShow = window.scrollY > SHOW_AFTER;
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

  const menuToggle = document.getElementById('nav-toggle');
  const menuPanel = document.getElementById('nav-panel');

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
