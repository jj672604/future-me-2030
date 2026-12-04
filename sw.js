// Offline cache. build.py rewrites V whenever a file changes, so phones pick up updates.
const V = 'fm-c728a508';
const SHELL = ['./', 'index.html', 'plan.json', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
const FONTC = 'fm-fonts';
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
// cache:'reload' skips the browser's HTTP cache, so a new deploy never precaches the old files
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== FONTC).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin === location.origin) {
    // stale-while-revalidate: answer from cache at once, refresh in the background
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(req, {ignoreSearch: true}) || (req.mode === 'navigate' && await c.match('index.html'));
      const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; })
        .catch(() => hit || new Response('Offline and not saved yet. Open the app once with signal.', {status: 503, headers: {'Content-Type': 'text/plain'}}));
      return hit || net;
    }));
  } else if (FONTS.test(req.url)) {
    e.respondWith(caches.open(FONTC).then(async c => (await c.match(req)) ||
      fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => new Response('', {status: 503}))));
  }
});
