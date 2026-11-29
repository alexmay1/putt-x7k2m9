// PuttGuide app shell. Bump VERSION when shipping so old caches are dropped.
// HTML, CSS, and JS are network-first, so an online phone picks up a new deploy
// on the next open. The cache is the offline copy.
const VERSION = '20261129-3';
const CACHE = 'puttguide-' + VERSION;

const FILES = [
  './index.html',
  './green-sim.html',
  './ar-view.html',
  './capture-mobile.html',
  './app.css',
  './app.js',
  './putt-core.js',
  './ar-core.js',
  './ar-detect.js',
  './manifest.json',
  './icons/icon.svg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/favicon-32.png',
  './samples/real-green-1.json'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function isShell(url) {
  return /\.(html|css|js|json|svg)$/.test(url.pathname) || url.pathname.endsWith('/manifest.json');
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/tests/')) return;

  if (req.mode === 'navigate' || isShell(url)) {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const networked = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || networked;
    })
  );
});
