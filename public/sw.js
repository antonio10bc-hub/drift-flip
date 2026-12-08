// Juego sin conexión: cache-first para assets inmutables con hash (/assets/*, /icons/*) y network-first para navegación/HTML
const C = 'driftflip-v2';
const CORE = ['/', '/manifest.webmanifest', '/favicon.ico', '/icons/icon-192.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => Promise.allSettled(CORE.map(u => c.add(u)))));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !/^https?:/.test(r.url)) return;
  const u = new URL(r.url);
  const immutable = u.origin === self.location.origin && (/^\/assets\//.test(u.pathname) || /^\/icons\//.test(u.pathname));
  if (immutable) {
    e.respondWith(
      caches.open(C).then(async c => {
        const hit = await c.match(r);
        if (hit) return hit;
        const res = await fetch(r);
        if (res.ok) c.put(r, res.clone());
        return res;
      })
    );
    return;
  }
  e.respondWith(
    fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') {
        const cp = res.clone();
        caches.open(C).then(c => c.put(r, cp));
      }
      return res;
    }).catch(async () => (await caches.match(r)) || (r.mode === 'navigate' ? caches.match('/') : Response.error()))
  );
});
