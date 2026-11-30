const CACHE_NAME = 'aura-lifeos-v45';
const CORE_ASSETS = [
  './', './index.html', './manifest.json', './favicon.svg',
  './apple-touch-icon.png', './icon-192.png', './icon-512.png'
];
const EXTERNAL_ASSETS = [
  { url: 'https://cdn.tailwindcss.com/3.4.17', mode: 'no-cors' },
  { url: 'https://unpkg.com/lucide@0.468.0', mode: 'no-cors' },
  { url: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.102.0', mode: 'no-cors' },
  { url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap', mode: 'cors' }
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Core same-origin assets are required for a successful install.
    await cache.addAll(CORE_ASSETS);
    // Cross-origin script/style responses are opaque; Cache API can retain them
    // for offline reloads after a successful first online visit.
    await Promise.allSettled(EXTERNAL_ASSETS.map(async (asset) => {
      const request = new Request(asset.url, { mode: asset.mode });
      const response = await fetch(request);
      if (response && (response.ok || response.type === 'opaque')) {
        await cache.put(request, response.clone());
      }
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
  const isApi = url.hostname.endsWith('.supabase.co') || url.pathname.includes('/rest/v1/') || url.pathname.includes('/auth/') || url.pathname.includes('/realtime/');
  if (isApi) return; // Never cache private/authenticated API traffic.

  if (url.origin !== self.location.origin) {
    // Network-first for CDN assets: online clients receive current versions,
    // while previously cached opaque/CORS responses remain available offline.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) {
          await cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch (error) {
        const cached = await cache.match(request);
        return cached || Response.error();
      }
    })());
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) (await caches.open(CACHE_NAME)).put('./index.html', response.clone()).catch(() => {});
        return response;
      } catch (error) {
        return (await caches.match(request)) || (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone()).catch(() => {});
      return response;
    } catch (error) {
      return Response.error();
    }
  })());
});
