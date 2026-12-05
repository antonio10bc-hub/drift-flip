// Juego sin conexión: red primero (siempre la última versión) y, si no hay red, lo guardado en caché
const C = 'driftflip';
const CORE = ['/', '/manifest.webmanifest', '/favicon.ico', '/icons/icon-192.png', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.allSettled(CORE.map(u => c.add(u))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !/^https?:/.test(r.url)) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(async c => { if (new URL(r.url).search) await c.delete(r, { ignoreSearch: true }); await c.put(r, cp); }); }
    return res;
  }).catch(async () => (await caches.match(r)) || (await caches.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? caches.match('/') : Response.error())));
});
