const CACHE = 'lucky-claw-v6';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './js/app.js',
  './js/bgm.js',
  './js/dollCatalog.js',
  './js/fortuneSeed.js',
  './js/fortuneStore.js',
  './js/fortunes.js',
  './js/dolls3d.js',
  './js/clawScene3d.js',
  './js/inspector3d.js',
  './js/sakura.js',
  './js/adminPanel.js',
  './assets/aistudio/image_85e03441.png',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './manifest.webmanifest',
];

self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  )
);

self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE && k.startsWith('lucky-claw-'))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  )
);

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const allowed = ASSETS.some(
    (a) => new URL(a, self.registration.scope).pathname === url.pathname
  );
  if (!allowed) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((hit) => hit || caches.match('./index.html'))
      )
  );
});
