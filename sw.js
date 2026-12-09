const CACHE_NAME = 'aura-lifeos-v77';
const CORE_ASSETS = [
  './index.html', './privacy.html', './tailwind.css', './aura.css', './day.js',
  './vendor/fonts.css', './vendor/lucide-0.468.0.js', './manifest.json', './favicon.svg',
  './apple-touch-icon.png', './icon-192.png', './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Bypass HTTP browser cache on SW install so mobile PWAs immediately get the latest HTML/assets
    await Promise.all(CORE_ASSETS.map(async (assetUrl) => {
      const req = new Request(assetUrl, { cache: 'reload' });
      const res = await fetch(req);
      if (!res.ok) throw new Error(`Could not cache Aura asset: ${assetUrl}`);
      await cache.put(assetUrl, res.clone());
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('aura-lifeos-') && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    const rootUrl = new URL('./', self.registration.scope);
    const mainPath = new URL('./index.html', rootUrl).pathname;
    const privacyPath = new URL('./privacy.html', rootUrl).pathname;
    const page = url.pathname === rootUrl.pathname || url.pathname === mainPath
      ? './index.html'
      : url.pathname === privacyPath ? './privacy.html' : null;
    if (!page) return;
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(new Request(request.url, { cache: 'no-store' }));
        if (response && response.ok) {
          await cache.put(page, response.clone()).catch(() => {});
        }
        if (response.status < 500) return response;
        return (await cache.match(page)) || response;
      } catch (error) {
        return (await cache.match(page)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    const isAppCode = request.destination === 'script' || request.destination === 'style';
    if (cached && !isAppCode) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) {
        await cache.put(request, response.clone()).catch(() => {});
        return response;
      }
      return cached || response;
    } catch (error) {
      return cached || Response.error();
    }
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of allClients) {
      if ('focus' in client) {
        return client.focus();
      }
    }
    if (self.clients.openWindow) {
      return self.clients.openWindow('./');
    }
  })());
});
