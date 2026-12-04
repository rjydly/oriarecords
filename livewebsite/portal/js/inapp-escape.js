/**
 * In-App Browser Detector & Escape Utility
 * Forces users out of Instagram, TikTok, Facebook WebViews
 * to ensure PWA installation and persistent auth session.
 */

(function () {
  function isInAppBrowser() {
    const ua = navigator.userAgent || navigator.vendor || window.opera;
    const isInstagram = /instagram/i.test(ua);
    const isFacebook = /(fban|fbav)/i.test(ua);
    const isTikTok = /(tiktok|bytedance)/i.test(ua);
    const isTwitter = /twitter/i.test(ua);
    const isLine = /line\//i.test(ua);

    return isInstagram || isFacebook || isTikTok || isTwitter || isLine;
  }

  function isAndroid() {
    return /android/i.test(navigator.userAgent);
  }

  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
  }

  function handleInAppBrowser() {
    if (!isInAppBrowser()) return;

    // 1. Android automatic intent escape to Chrome
    if (isAndroid()) {
      const currentUrl = window.location.href.replace(/https?:\/\//, '');
      const chromeIntentUrl = `intent://${currentUrl}#Intent;scheme=https;package=com.android.chrome;end`;
      
      // Attempt automatic redirect
      window.location.href = chromeIntentUrl;
      
      // Fallback: show the modal if redirect is intercepted
      setTimeout(showEscapeOverlay, 1200);
      return;
    }

    // 2. iOS or other: Show graceful high-end escape overlay
    showEscapeOverlay();
  }

  function showEscapeOverlay() {
    let overlay = document.getElementById('inapp-escape-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'inapp-escape-overlay';
      overlay.className = 'inapp-overlay active';
      overlay.innerHTML = `
        <div class="inapp-pointer-top">
          <span>Tap Here</span>
          <div class="inapp-arrow">↗</div>
        </div>

        <div class="inapp-content">
          <p class="inapp-badge">Oria Records Portal</p>
          <h2 class="inapp-title">Open in Safari or Chrome</h2>
          <p class="inapp-desc">
            You are currently viewing this page inside a social media in-app browser. 
            For security, authentication, and to install this portal as an app, please open it in your device's external browser.
          </p>

          <div class="inapp-steps">
            <div class="inapp-step-item">
              <span class="inapp-num">1</span>
              <span>Tap the <strong>•••</strong> (three dots) icon in the top or bottom corner.</span>
            </div>
            <div class="inapp-step-item">
              <span class="inapp-num">2</span>
              <span>Select <strong>"Open in Safari"</strong> or <strong>"Open in external browser"</strong>.</span>
            </div>
            <div class="inapp-step-item">
              <span class="inapp-num">3</span>
              <span>Install to your home screen from the browser menu.</span>
            </div>
          </div>

          <button type="button" class="inapp-close-btn" id="dismiss-inapp-btn">
            Continue inside in-app browser anyway
          </button>
        </div>
      `;
      document.body.appendChild(overlay);

      const dismissBtn = document.getElementById('dismiss-inapp-btn');
      if (dismissBtn) {
        dismissBtn.addEventListener('click', () => {
          overlay.classList.remove('active');
        });
      }
    } else {
      overlay.classList.add('active');
    }
  }

  // Execute on DOM load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', handleInAppBrowser);
  } else {
    handleInAppBrowser();
  }
})();
