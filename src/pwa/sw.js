// Offline copy. The network always wins, so a reload shows the newest deployment; the cache is for when there is none.
const CACHE = 'steno-practice', FONTS = 'steno-practice-fonts';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(font(r)); return; }
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || u.pathname.endsWith('/version.json')) return;
  e.respondWith(page(e, r, u));
});
async function page(e, r, u) {
  const key = r.mode === 'navigate' ? self.registration.scope : u.origin + u.pathname;
  try {
    const res = await fetch(r.url, { cache: 'no-cache' });
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return res;
  } catch (err) {
    const hit = await caches.match(key);
    if (hit) return hit;
    throw err;
  }
}
async function font(r) {
  const c = await caches.open(FONTS), hit = await c.match(r.url);
  if (hit) return hit;
  const res = await fetch(r);
  if (res.ok || res.type === 'opaque') c.put(r.url, res.clone());
  return res;
}
