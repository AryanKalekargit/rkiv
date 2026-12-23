/* RKIV Service Worker — offline shell caching only.
 * Never caches external API calls (GitHub, Vercel, Google Drive) or tokens.
 */
const CACHE_NAME = 'rkiv-shell-v5';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/preview.png',
  '/config.js',
  '/theme.js',
  '/transitions.js',
  '/uiverse-templates.js',
  '/uiverse-ui.js',
  '/home-search.js',
  '/app.js',
  '/studio.js',
  '/experience.js',
  '/discovery.js',
  '/telemetry.js',
  '/flow.js',
  '/liquid.js',
  '/style.css',
  '/uiverse.css',
  '/theme.css',
  '/polish.css',
  '/studio.css',
  '/experience.css',
  '/motion-v2.css',
  '/motion-v3.css',
  '/technical.css',
  '/flow.css',
  '/motion54.css',
  '/liquid.css',
  '/discovery.css',
  '/icons/icon.svg',
  '/icons/favicon-32.png',
  '/icons/icon-180.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-192.png',
  '/icons/icon-maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never cache /api/* routes or external discovery calls.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put('/index.html', copy));
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req)
        .then(res => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
