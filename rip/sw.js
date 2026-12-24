// Rip Along service worker. Bump VERSION on every deploy. Only ever deletes its own old caches (other apps share this address).
// The page and data: network first, saved copy when offline. Card photos and the font: saved copy first.
const VERSION = 'rip-along-v0.3.1', PICS = 'rip-along-pics';
const ASSETS = [
  './', './theme.css', './manifest.webmanifest',
  './app/ui.js', './app/parts.js', './app/rules.js', './app/player.js', './app/boxui.js', './app/box.js', './app/boxart.js', './app/stage.js',
  './data/episodes.json', './data/daily.json', './data/box.json',
  './kit/kit.css', './kit/look.js', './kit/store.js', './kit/fmt.js', './kit/pwa.js', './kit/swipe.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'
];
const KEEP = /\/(cards\/[^/]+\.webp|fonts\/[^/]+\.woff2)$/;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(ASSETS); }).then(function () { return caches.open(PICS); }).then(function (p) {
    return fetch('./data/daily.json').then(function (r) { return r.json(); }).then(function (d) {
      const want = ['./fonts/inter-latin-opsz.woff2'].concat(d.cards.map(function (c) { return './' + c.pic; }));
      return Promise.all(want.map(function (u) { return p.match(u).then(function (hit) { return hit || p.add(u); }); }));
    });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf('rip-along-') === 0 && n !== VERSION && n !== PICS; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin) return;
  const pic = KEEP.test(u.pathname), box = pic ? PICS : VERSION;
  const saved = function () { return caches.open(box).then(function (c) { return c.match(q, { ignoreSearch: true }); }); };
  const net = function () { return fetch(q).then(function (r) { if (r.ok) { const k = r.clone(); caches.open(box).then(function (c) { c.put(q, k); }); } return r; }); };
  e.respondWith(pic ? saved().then(function (h) { return h || net(); }) : net().catch(function () { return saved().then(function (h) { return h || (q.mode === 'navigate' ? caches.open(VERSION).then(function (c) { return c.match('./'); }) : Response.error()); }); }));
});
