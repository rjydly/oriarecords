/**
 * PWA Service Worker Registration & Mobile Install Prompt Controller
 */

(function () {
  let deferredPrompt = null;
  const DISMISS_KEY = 'oria_pwa_dismissed';

  function isStandalone() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
  }

  function isMobile() {
    return /android|iphone|ipad|ipod/i.test(navigator.userAgent);
  }

  // 1. Register Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/portal/sw.js', { scope: '/portal/' })
        .then((reg) => {
          console.log('Oria Portal PWA ServiceWorker registered with scope:', reg.scope);
        })
        .catch((err) => {
          console.warn('Oria Portal PWA ServiceWorker registration failed:', err);
        });
    });
  }

  // 2. Handle Android & Chrome install prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!localStorage.getItem(DISMISS_KEY) && !isStandalone()) {
      showInstallBanner(false);
    }
  });

  // 3. Handle iOS Safari install prompt
  window.addEventListener('DOMContentLoaded', () => {
    if (isIOS() && isMobile() && !isStandalone() && !localStorage.getItem(DISMISS_KEY)) {
      // Delay showing on iOS so it feels natural
      setTimeout(() => {
        showInstallBanner(true);
      }, 2000);
    }
  });

  function showInstallBanner(isApple) {
    let banner = document.getElementById('pwa-install-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'pwa-install-banner';
      banner.className = 'pwa-install-banner show';
      banner.innerHTML = `
        <div class="pwa-info">
          <div class="pwa-icon-thumb">
            <img src="/assets/favicon.png" alt="Oria Portal">
          </div>
          <div class="pwa-texts">
            <h4>Install Oria Portal</h4>
            <p>${isApple ? 'Tap Share ⎋ then "Add to Home Screen"' : 'Fast, secure access on your home screen'}</p>
          </div>
        </div>
        <div class="pwa-actions">
          ${isApple ? '' : '<button type="button" class="btn-pwa-install" id="btn-install-pwa">Install</button>'}
          <button type="button" class="btn-pwa-dismiss" id="btn-dismiss-pwa" aria-label="Dismiss">&times;</button>
        </div>
      `;
      document.body.appendChild(banner);

      const installBtn = document.getElementById('btn-install-pwa');
      if (installBtn && deferredPrompt) {
        installBtn.addEventListener('click', () => {
          deferredPrompt.prompt();
          deferredPrompt.userChoice.then((choiceResult) => {
            if (choiceResult.outcome === 'accepted') {
              banner.classList.remove('show');
            }
            deferredPrompt = null;
          });
        });
      }

      document.getElementById('btn-dismiss-pwa').addEventListener('click', () => {
        banner.classList.remove('show');
        localStorage.setItem(DISMISS_KEY, 'true');
      });
    } else {
      banner.classList.add('show');
    }
  }
})();
