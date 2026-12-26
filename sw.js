/* Range Rat playtest service worker, build 2026-12-26-1c4d80eb6-37f2b4fe */
const ROOT = self.registration.scope;
const CACHE = 'range-rat-2026-12-26-1c4d80eb6-37f2b4fe-d4d29a4a8c:' + ROOT;
const PAGE = ROOT + 'index.html';
const FILES = ['index.html', 'manifest.webmanifest?art=d4d29a4a8c', 'icon-180.png?art=d4d29a4a8c', 'icon-192.png?art=d4d29a4a8c', 'icon-512.png?art=d4d29a4a8c'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  // CacheStorage belongs to the whole origin. The previous worker had no
  // scope suffix, so check that its cached index belongs to this install.
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.map(async key => {
    if (key === CACHE || !key.startsWith('range-rat-')) return;
    if (key.endsWith(':' + ROOT) || (/^range-rat-[\w.-]+-[a-f0-9]{8}-[a-f0-9]{10}$/.test(key) &&
        await caches.match(PAGE, { cacheName: key }))) await caches.delete(key);
  }))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET' || !req.url.startsWith(ROOT)) return;
  const path = req.url.split('?')[0];
  if (path === ROOT + 'version.txt') return;
  const isApp = path === ROOT || path === PAGE;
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
      .catch(() => caches.match(PAGE, { cacheName: CACHE }).then((hit) => hit || fetch(req))));
    return;
  }
  // another page next to the game (site/privacy*.html, opened as a page or in the game's policy sheet): network first,
  // its own cached copy offline. Never stored as index.html (it used to be: opening the policy could replace the offline copy of the game).
  if (req.mode === 'navigate') {
    e.respondWith(Promise.race([fetch(req), new Promise((_, rej) => setTimeout(rej, 3000))])
      .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then((hit) => hit || Response.error())));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE }).then((hit) => hit || fetch(req)));
});
