/* Al-Iman Islamic Academy — service worker (PWA)
   HTML: network-first (updates always show, cache fallback offline).
   Same-origin assets: cache-first. Cross-origin / non-GET: untouched. */
var CACHE = 'al-iman-v1';
var CORE = [
  './',
  'index.html',
  'porichiti.html',
  'bibhag.html',
  'shikkha.html',
  'shikkhok.html',
  'gallery.html',
  'notice.html',
  'vorti.html',
  'jogajog.html',
  'manifest.webmanifest',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/icon-maskable-512.png',
  'assets/logo.jpg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(CORE.map(function (url) {
        return cache.add(url).catch(function () { /* tolerate individual failures */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;
  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; /* Firebase/ImgBB/Google untouched */

  var isPage = request.mode === 'navigate' ||
    /\.html$/.test(url.pathname) ||
    url.pathname.endsWith('/');

  if (isPage) {
    /* Network-first for pages */
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () {
        return caches.match(request).then(function (cached) {
          return cached || caches.match('index.html');
        });
      })
    );
  } else {
    /* Cache-first for same-origin assets */
    event.respondWith(
      caches.match(request).then(function (cached) {
        if (cached) return cached;
        return fetch(request).then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
          }
          return response;
        });
      })
    );
  }
});
