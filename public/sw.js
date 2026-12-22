// Juego sin conexión: cache-first para assets inmutables con hash (/assets/*, /icons/*) y network-first para navegación/HTML
const C = 'driftflip-v7';
const CORE = ['/', '/manifest.webmanifest', '/favicon.ico', '/icons/icon-192.png', '/icons/carga-logo.webp', '/icons/carga-brillo.webp', '/icons/carga-ciudad.webp', '/icons/carga-nubes.webp'];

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
  if (r.headers.has('range')) {   // música: el navegador la pide a trozos; se guarda entera y se sirve el trozo
    if (u.origin !== self.location.origin || !/^\/assets\//.test(u.pathname)) return;
    e.respondWith(
      caches.open(C).then(async c => {
        let hit = await c.match(u.href);
        if (!hit) { const res = await fetch(u.href); if (res.status !== 200) return res; await c.put(u.href, res.clone()); hit = res; }
        const b = await hit.arrayBuffer(), m = /bytes=(\d*)-(\d*)/.exec(r.headers.get('range')) || [], n = b.byteLength;
        const from = m[1] ? +m[1] : m[2] ? Math.max(0, n - m[2]) : 0, to = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
        return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${n}`, 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes' } });
      })
    );
    return;
  }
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
