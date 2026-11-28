/* JARVI OS service worker: keeps the app shell and the JS libraries available offline.
   Model weights are cached by the libraries themselves (browser Cache Storage). */
const VERSION = 'jarvi-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('jarvi-v') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const cdn = url.hostname === 'cdn.jsdelivr.net';
  if (!sameOrigin && !cdn) return; // model downloads and everything else are left alone

  e.respondWith(
    caches.match(req, { ignoreSearch: sameOrigin }).then((hit) => {
      if (hit) {
        if (sameOrigin) fetch(req).then((r) => { if (r && r.ok) caches.open(VERSION).then((c) => c.put(req, r)); }).catch(() => { });
        return hit;
      }
      return fetch(req).then((r) => {
        if (r && r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return r;
      }).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});
