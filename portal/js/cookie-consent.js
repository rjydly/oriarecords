/**
 * Cookie Consent & GDPR / Analytics Controller
 * Ensures no non-essential cookies or Google Analytics run without explicit user consent.
 */

(function () {
  const STORAGE_KEY = 'oria_cookie_consent';

  function initCookieBanner() {
    const consent = localStorage.getItem(STORAGE_KEY);
    if (consent === 'accepted') {
      loadGoogleAnalytics();
      return;
    }
    if (consent === 'rejected') {
      return;
    }

    renderBanner();
  }

  function renderBanner() {
    let banner = document.getElementById('cookie-consent-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'cookie-consent-banner';
      banner.className = 'cookie-banner show';
      banner.innerHTML = `
        <h4 class="cookie-title">Cookie & Privacy Preferences</h4>
        <p class="cookie-text">
          We use strictly necessary cookies to keep you securely signed in to your Artist Portal. 
          With your permission, we also use analytical cookies (Google Analytics) to measure system performance and prevent rate limit abuse. 
          Learn more in our <a href="/portal/privacy/" target="_blank">Privacy & Cookie Policy</a>.
        </p>
        <div class="cookie-actions">
          <button type="button" class="btn-cookie-accept" id="btn-cookie-accept">Accept All</button>
          <button type="button" class="btn-cookie-reject" id="btn-cookie-reject">Essential Only</button>
        </div>
      `;
      document.body.appendChild(banner);

      document.getElementById('btn-cookie-accept').addEventListener('click', () => {
        localStorage.setItem(STORAGE_KEY, 'accepted');
        banner.classList.remove('show');
        loadGoogleAnalytics();
      });

      document.getElementById('btn-cookie-reject').addEventListener('click', () => {
        localStorage.setItem(STORAGE_KEY, 'rejected');
        banner.classList.remove('show');
      });
    } else {
      banner.classList.add('show');
    }
  }

  function loadGoogleAnalytics() {
    const gaId = window.ORIA_FIREBASE_CONFIG && window.ORIA_FIREBASE_CONFIG.measurementId;
    if (!gaId || gaId === 'G-XXXXXXXXXX') {
      return; // Skip placeholder or empty measurement IDs
    }

    if (document.getElementById('ga-script-tag')) return;

    const script = document.createElement('script');
    script.id = 'ga-script-tag';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', gaId, { anonymize_ip: true });
  }

  window.openCookiePreferences = function () {
    renderBanner();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCookieBanner);
  } else {
    initCookieBanner();
  }
})();
