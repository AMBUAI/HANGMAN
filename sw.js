/* HANGMAN — offline app shell. Bump CACHE_VERSION whenever files change. */
var CACHE_VERSION = 'hangman-shell-v3';
var APP_SHELL = [
  './',
  './index.html',
  './css/styles.css',
  './js/words.js',
  './js/audio.js',
  './js/art.js',
  './js/game.js',
  './js/pwa.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon.ico'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      return cache.addAll(APP_SHELL);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) { return key !== CACHE_VERSION; }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;

  // Pages: always fetch the canonical root URL. Fetching /index.html directly
  // can return a redirect response that browsers reject inside a service worker,
  // which makes an installed PWA report "site not reachable".
  if (request.mode === 'navigate') {
    var canonical = new URL('./', self.registration.scope).href;
    event.respondWith(
      fetch(canonical).then(function (response) {
        if (response && response.ok) {
          var a = response.clone(), b = response.clone();
          caches.open(CACHE_VERSION).then(function (cache) {
            return Promise.all([cache.put(canonical, a), cache.put('./index.html', b)]);
          });
          return response;
        }
        // Server errors still count as offline for an app shell.
        return caches.match(canonical).then(function (cached) {
          return cached || caches.match('./index.html').then(function (old) { return old || response; });
        });
      }).catch(function () {
        return caches.match(canonical).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
    );
    return;
  }

  // Static assets: cache first, then fetch and cache on a miss.
  event.respondWith(
    caches.match(request).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_VERSION).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      });
    })
  );
});
