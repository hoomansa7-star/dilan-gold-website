/* ==========================================================================
   DILAN GOLD GALLERY — PROGRESSIVE WEB APP SERVICE WORKER
   - Network-first for HTML navigations (always fresh, offline fallback)
   - Cache-first for fonts & images (instant repeat loads on mobile)
   - Stale-while-revalidate for CSS, JS & webmanifest
   ========================================================================== */

const CACHE_NAME = 'dilan-gold-pwa-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './category.html',
  './manifest.webmanifest',
  './assets/css/style.css',
  './assets/css/fonts.css',
  './assets/js/data.js',
  './assets/js/app.js',
  './assets/images/dilan-logo-gold.png',
  './assets/images/dilan-logo-black.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function isNavigationRequest(request) {
  return request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html');
}

function isMediaStatic(pathname) {
  return pathname.includes('/assets/fonts/') ||
    pathname.includes('/assets/images/') ||
    pathname.includes('/assets/icons/');
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;
  if (request.headers.has('range')) return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/assets/video/')) return;

  if (isNavigationRequest(request)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cachedExact = await caches.match(request, { ignoreSearch: true });
          if (cachedExact) return cachedExact;
          if (url.pathname.endsWith('/category') || url.pathname.endsWith('/category.html')) {
            const cachedCat = await caches.match('./category.html');
            if (cachedCat) return cachedCat;
          }
          return caches.match('./index.html');
        })
    );
    return;
  }

  if (isMediaStatic(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // Stale-while-revalidate for CSS, JS, and manifest
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
