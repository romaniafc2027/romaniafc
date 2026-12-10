const CACHE_NAME = 'romania-fc-pwa-v20261210-2';
const APP_SHELL = ['./index.html', './manifest.webmanifest', './icons/romania-fc-icon-192.png', './icons/romania-fc-icon-512.png'];
const INDEX_URL = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try { await cache.addAll(APP_SHELL.map(path => new Request(new URL(path, self.registration.scope).href, {cache:'reload'}))); }
    catch (error) { console.warn('ROMANIA FC: precache partial', error); }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('romania-fc-pwa-') && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(INDEX_URL, response.clone()).catch(() => {});
        }
        return response;
      } catch (error) {
        const cached = await caches.match(request) || await caches.match(INDEX_URL);
        return cached || Response.error();
      }
    })());
    return;
  }

  if (url.pathname.endsWith('.webmanifest') || /\/icons\//.test(url.pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch (error) {
        return (await caches.match(request)) || Response.error();
      }
    })());
  }
});
