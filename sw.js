// Service worker GEXWAR: после первого открытия игра запускается без интернета.
// Чтобы выпустить обновление, поменяйте VERSION — старый кэш удалится сам.
const VERSION = 'gexwar-v4-0-ne';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                       // WebSocket и чужие адреса не трогаем
  if (req.mode === 'navigate') {                                    // страница: сеть (до 3 с), иначе кэш
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const net = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 3000))]);
        if (net && net.ok) cache.put('index.html', net.clone());
        return net;
      } catch (err) {
        return (await cache.match('index.html')) || (await cache.match('./')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith((async () => {                                      // остальное: кэш, иначе сеть
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req);
    if (hit) return hit;
    try { const net = await fetch(req); if (net && net.ok) cache.put(req, net.clone()); return net; }
    catch (err) { return Response.error(); }
  })());
});
