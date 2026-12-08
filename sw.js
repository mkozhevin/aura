const CACHE_NAME = 'aura-lifeos-v73';
const CORE_ASSETS = [
  './index.html', './tailwind.css', './aura.css', './day.js', './manifest.json', './favicon.svg',
  './apple-touch-icon.png', './icon-192.png', './icon-512.png'
];
const EXTERNAL_ASSETS = [
  { url: 'https://unpkg.com/lucide@0.468.0', mode: 'no-cors' },
  { url: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.102.0', mode: 'no-cors' },
  { url: 'https://fonts.googleapis.com/css2?family=Golos+Text:wght@400..800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap', mode: 'cors' }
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
      if (assetUrl === './index.html') {
        await cache.put('./', res.clone());
      }
    }));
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

async function cachedNavigation(cache, request) {
  return (await cache.match(request, { ignoreSearch: true })) || (await cache.match('./index.html')) || (await cache.match('./'));
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isApi = url.hostname.endsWith('.supabase.co') || url.pathname.includes('/rest/v1/') || url.pathname.includes('/auth/') || url.pathname.includes('/realtime/');
  if (isApi) return;

  if (url.origin !== self.location.origin) {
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
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(new Request(request.url, { cache: 'no-store' }));
        if (response && response.ok) {
          await cache.put('./index.html', response.clone()).catch(() => {});
          await cache.put('./', response.clone()).catch(() => {});
        }
        if (response.status < 500) return response;
        return (await cachedNavigation(cache, request)) || response;
      } catch (error) {
        return (await cachedNavigation(cache, request)) || Response.error();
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

self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data?.json() || {}; } catch {}
  const title = typeof payload.title === 'string' ? payload.title.slice(0, 100) : 'AURA · Напоминание';
  const body = typeof payload.body === 'string' ? payload.body.slice(0, 180) : 'Откройте Aura, чтобы посмотреть детали.';
  const tag = typeof payload.tag === 'string' ? payload.tag.slice(0, 256) : 'aura-background';
  event.waitUntil(self.registration.showNotification(title, {
    body,
    tag,
    icon: './icon-192.png',
    badge: './icon-192.png'
  }));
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
