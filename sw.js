const CACHE_NAME = 'eleventh8-calendar-v2';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/favicon.svg',
  './icons/logo-eleventh8-cream.png',
  './icons/logo-eleventh8-green.png'
];

self.addEventListener('install', (event) => {
  // Từng tệp riêng: thiếu một tệp không làm hỏng cả lần cài đặt
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(CORE_ASSETS.map((asset) => cache.add(asset).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

// Stale-while-revalidate: mở tức thì từ cache (quan trọng trên mạng di động yếu),
// đồng thời tải bản mới ngầm để lần mở sau dùng bản cập nhật.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  const isSameOrigin = url.origin === self.location.origin;
  if (!isFont && !isSameOrigin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request, { ignoreSearch: isSameOrigin });
    const network = fetch(event.request)
      .then((response) => {
        if (response && (response.status === 200 || response.type === 'opaque')) {
          cache.put(event.request, response.clone());
        }
        return response;
      })
      .catch(() => null);
    event.waitUntil(network);
    if (cached) return cached;
    const fresh = await network;
    if (fresh) return fresh;
    if (event.request.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
    return Response.error();
  })());
});
