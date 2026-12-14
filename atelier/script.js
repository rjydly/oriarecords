/**
 * Oria Records — Film behaviour
 * 1. Header state on scroll
 * 2. Full-screen mobile index
 * 3. Scroll reveals
 * 4. Film still fallback for reduced motion
 * 5. Demo form (redirect to the thank-you page without a page reload)
 * 6. Footer year
 */

(() => {
  const html = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hasIO = 'IntersectionObserver' in window;

  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  /* ------------------------------------------------------------
     1. Header state on scroll
     ------------------------------------------------------------ */

  const head = document.getElementById('site-head');
  let ticking = false;

  function updateHead() {
    if (!head) return;
    head.classList.toggle('is-solid', window.scrollY > 24);
    ticking = false;
  }

  if (head) {
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(updateHead);
      },
      { passive: true }
    );
    updateHead();
  }

  /* ------------------------------------------------------------
     2. Full-screen mobile index
     ------------------------------------------------------------ */

  const menuToggle = document.getElementById('nav-toggle');
  const menuPanel = document.getElementById('nav-panel');
  const pageRegions = document.querySelectorAll('main, .site-foot, .skip-link');

  function setMenu(open) {
    if (!menuToggle || !menuPanel) return;
    menuPanel.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    head?.classList.toggle('is-menu-open', open);
    html.classList.toggle('menu-open', open);
    pageRegions.forEach((region) => {
      region.inert = open;
    });
    if (open && menuPanel) menuPanel.scrollTop = 0;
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
    if (!menuPanel || menuPanel.hidden || !head) return;
    if (event.target instanceof Node && !head.contains(event.target)) closeMenu();
  });

  const menuQuery = window.matchMedia('(max-width: 1000px)');
  menuQuery.addEventListener?.('change', (event) => {
    if (!event.matches) closeMenu();
  });

  /* ------------------------------------------------------------
     3. Scroll reveals
     ------------------------------------------------------------ */

  const revealTargets = document.querySelectorAll('.reveal');

  document.querySelectorAll('.catalogue__list .rel').forEach((item, index) => {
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
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );

    revealTargets.forEach((element) => observer.observe(element));
  } else {
    revealAll();
  }

  reduceMotion.addEventListener?.('change', (event) => {
    if (event.matches) revealAll();
  });

  /* ------------------------------------------------------------
     4. Film still fallback for reduced motion
     ------------------------------------------------------------ */

  const film = document.querySelector('.film__video');

  function syncFilm() {
    if (!film) return;
    if (reduceMotion.matches) {
      film.pause();
      film.removeAttribute('autoplay');
      return;
    }
    const play = film.play();
    if (play && typeof play.catch === 'function') play.catch(() => {});
  }

  if (film) {
    syncFilm();
    reduceMotion.addEventListener?.('change', syncFilm);
    document.addEventListener('visibilitychange', () => {
      if (reduceMotion.matches) return;
      if (document.hidden) film.pause();
      else syncFilm();
    });
  }

  /* ------------------------------------------------------------
     5. Demo form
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
