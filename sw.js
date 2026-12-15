/* Range Rat playtest service worker, build 2026-12-15-d5af484f-7fc781fd */
const CACHE = 'range-rat-2026-12-15-d5af484f-7fc781fd-d4d29a4a8c';
const FILES = ['./', 'index.html', 'manifest.webmanifest?art=d4d29a4a8c', 'icon-180.png?art=d4d29a4a8c', 'icon-192.png?art=d4d29a4a8c', 'icon-512.png?art=d4d29a4a8c'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isApp = /\/(index\.html)?$/.test(new URL(req.url).pathname);
  if (isApp) { // network first (3 s), fall back to the cached page offline
    // A temporary server error can use the installed game. Keep 404s, redirects and version checks
    // visible to the caller. Only a good page can replace the last working build.
    e.respondWith(Promise.race([fetch(req), new Promise((_, rej) => setTimeout(rej, 3000))])
      .then((res) => {
        if (res.type !== 'basic' || res.redirected) return res;
        if (req.mode === 'navigate' && res.status >= 500 && res.status < 600)
          return caches.match('index.html', { cacheName: CACHE }).then((hit) => hit || res, () => res);
        if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('index.html', copy)); }
        return res;
      })
      .catch(() => caches.match('index.html').then((hit) => hit || fetch(req))));
    return;
  }
  // another page next to the game (site/privacy*.html, opened as a page or in the game's policy sheet): network first,
  // its own cached copy offline. Never stored as index.html (it used to be: opening the policy could replace the offline copy of the game).
  if (req.mode === 'navigate') {
    e.respondWith(Promise.race([fetch(req), new Promise((_, rej) => setTimeout(rej, 3000))])
      .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || Response.error())));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
