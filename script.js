/**
 * Oria Records — new site behaviour
 * 1. Intro sequence (reduced-motion aware)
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
  const introWords = intro ? Array.from(intro.querySelectorAll('.intro__word')) : [];
  const introWordsEl = intro ? intro.querySelector('.intro__words') : null;
  const introLogo = intro ? intro.querySelector('.intro__logo') : null;

  /* "Made to be" arrives in one line, "Eternal" below, one word at a time.
     The words then clear and the logo closes the sequence. */
  const START_DELAY = 340;
  const WORD_GAP = 320;
  const WORDS_OUT_DELAY = 700;
  const LOGO_GAP = 480;
  const LOGO_HOLD = 1300;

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
      at += WORD_GAP;
    });

    const wordsOutAt = at + WORDS_OUT_DELAY;
    introLater(() => introWordsEl?.classList.add('is-out'), wordsOutAt);
    introLater(() => introLogo?.classList.add('is-on'), wordsOutAt + LOGO_GAP);
    introLater(() => introLogo?.classList.remove('is-on'), wordsOutAt + LOGO_GAP + LOGO_HOLD);
    introLater(finishIntro, wordsOutAt + LOGO_GAP + LOGO_HOLD + 320);
  }

  function onIntroKeydown(event) {
    if (event.key === 'Escape') skipIntro();
  }

  if (!intro || reduceMotion.matches) {
    if (intro) intro.remove();
    finishIntro();
  } else {
    playIntro();
    window.addEventListener('keydown', onIntroKeydown);
  }

  /* ------------------------------------------------------------
     2. Navigation visibility
     ------------------------------------------------------------ */

  const nav = document.getElementById('nav');
  const menuToggle = document.getElementById('nav-toggle');
  const menuPanel = document.getElementById('nav-panel');
  const pageRegions = document.querySelectorAll('main, .footer, .skip-link');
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
    nav?.classList.toggle('is-menu-open', open);
    html.classList.toggle('menu-open', open);
    pageRegions.forEach((region) => {
      region.inert = open;
    });
    if (open) menuPanel.scrollTop = 0;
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

  nav?.querySelector('.nav__brand')?.addEventListener('click', closeMenu);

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

  /* Keep the expanded menu open when the address bar changes the viewport
     height on mobile, but close it when the layout leaves the mobile range. */
  const menuQuery = window.matchMedia('(max-width: 860px)');
  menuQuery.addEventListener?.('change', (event) => {
    if (!event.matches) closeMenu();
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
     5. Demo form (redirect to the thank-you page without a page reload)
     ------------------------------------------------------------ */

  const demoForm = document.querySelector('.demo-form');
  const demoStatus = document.querySelector('[data-demo-status]');
  const demoButton = demoForm?.querySelector('.demo-submit');

  if (demoForm && demoButton) {
    const demoButtonLabel = demoButton.textContent;

    demoForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (demoStatus) demoStatus.hidden = true;
      demoButton.disabled = true;
      demoButton.textContent = 'Sending…';

      try {
        const response = await fetch(demoForm.action, {
          method: 'POST',
          body: new FormData(demoForm),
          headers: { Accept: 'application/json' },
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok) throw new Error(data.error || 'Submission failed');
        window.location.assign('thanks.html');
      } catch (error) {
        demoButton.disabled = false;
        demoButton.textContent = demoButtonLabel;
        if (demoStatus) {
          demoStatus.textContent =
            'We could not send your demo. Check your connection and try again, or message us on Instagram.';
          demoStatus.hidden = false;
        }
      }
    });
  }

  /* ------------------------------------------------------------
     6. Footer year
     ------------------------------------------------------------ */

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
