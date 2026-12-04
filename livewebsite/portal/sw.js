const CACHE_NAME = 'oria-portal-cache-v2';
const STATIC_ASSETS = [
  '/portal/',
  '/portal/index.html',
  '/portal/css/portal.css',
  '/portal/js/firebase-config.js',
  '/portal/js/inapp-escape.js',
  '/portal/js/cookie-consent.js',
  '/portal/js/pwa.js',
  '/portal/js/auth.js',
  '/portal/js/artist.js',
  '/portal/manifest.json',
  '/assets/blacklogo.png',
  '/assets/favicon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('Pre-cache error (some assets might be fetched at runtime):', err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);

  // Never cache Firebase Authentication, Firestore calls, or Cloud Functions
  if (
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('firestore.googleapis.com') ||
    url.hostname.includes('identitytoolkit.googleapis.com') ||
    url.hostname.includes('googleapis.com') ||
    e.request.method !== 'GET'
  ) {
    return;
  }

  // Network-first strategy for HTML documents to ensure freshness
  if (e.request.headers.get('accept') && e.request.headers.get('accept').includes('text/html')) {
    e.respondWith(
      fetch(e.request)
        .then((response) => {
          const resClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
          return response;
        })
        .catch(() => caches.match(e.request).then((res) => res || caches.match('/portal/index.html')))
    );
    return;
  }

  // Cache-first strategy for static assets
  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;
      return fetch(e.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        const resClone = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
        return networkResponse;
      });
    })
  );
});
