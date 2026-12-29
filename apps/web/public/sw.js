/* The creature lives on the phone, so it is there without the internet too. */
const CACHE = 'raise-1';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(['/', '/icon.svg'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const page = request.mode === 'navigate';
  const key = page ? '/' : request;
  const load = () =>
    fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put(key, copy)));
      }
      return response;
    });
  // Pages: newest first. Other files have their version in the name, so a copy is as good.
  event.respondWith(
    page
      ? load().catch(() => caches.match('/'))
      : caches.match(request).then((copy) => copy ?? load()),
  );
});
