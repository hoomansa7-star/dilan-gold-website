/* ==========================================================================
   DILAN GOLD GALLERY — PROGRESSIVE WEB APP SERVICE WORKER
   - Network-first for HTML navigations, CSS, JS & manifest (instant updates)
   - Cache-first for immutable fonts, icons & product photos
   ========================================================================== */

const CACHE_NAME = 'dilan-gold-pwa-v10';

const CORE_ASSETS = [
  './',
  './index.html',
  './category.html',
  './manifest.webmanifest',
  './assets/css/style.css?v=14',
  './assets/css/fonts.css',
  './assets/js/data.js?v=15',
  './assets/js/app.js?v=14',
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

  // Network-first for CSS, JS & webmanifest so new catalog/design deploys appear immediately
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
