// Ganachti Plus PWA service worker
const CACHE_NAME = 'ganachti-pro-v23';
const CORE_URLS = [
  './',
  './index.html',
  './ChocolateFactoryPro.html',
  './manifest.json',
  './logo.svg',
  './vendor/fonts.css',
  './vendor/xlsx.full.min.js',
  './vendor/exceljs.min.js',
  './vendor/html2pdf.bundle.min.js'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_URLS))
      .catch(() => {})
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // Never cache API/data endpoints
  if (url.pathname.startsWith('/__api/') || url.searchParams.has('name')) return;

  const isStatic = /\.(?:css|js|woff2?|png|svg|jpg|jpeg|webp|ico)$/i.test(url.pathname) || url.pathname.includes('/vendor/');
  const isHtml = event.request.mode === 'navigate' || /\.html?$/.test(url.pathname) || url.pathname.endsWith('/');

  if (isStatic) {
    // Cache-first for static/vendor assets (fast on mobile)
    event.respondWith(
      caches.match(event.request).then(cached => {
        const net = fetch(event.request).then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)).catch(() => {});
          return response;
        }).catch(() => cached);
        return cached || net;
      })
    );
    return;
  }

  // Network-first for HTML/data, fallback to cache
  event.respondWith(
    fetch(event.request)
      .then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)).catch(() => {});
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
