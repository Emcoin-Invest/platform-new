self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open('offline-v1').then(cache => {
      return cache.addAll(['/', '/offline.html']);
    })
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(
    (async () => {
      try {
        const network = await fetch(req);
        const cache = await caches.open('offline-v1');
        cache.put(req, network.clone());
        return network;
      } catch (e) {
        const cache = await caches.open('offline-v1');
        const cached = await cache.match(req);
        return cached || fetch('/offline.html');
      }
    })()
  );
});
