// أكاديمية يلا نتعلم — service worker
// Assets are real files now (no .b64 decoding). This worker only cleans old
// caches and keeps HTML fresh; it never rewrites asset responses.
const CACHE = 'yalla-site-v4';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return;
  const isHTML = event.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === '/' || url.pathname.startsWith('/yn-');
  if (isHTML) {
    // Network-first so route fixes and new bundles are picked up immediately.
    event.respondWith(fetch(event.request).catch(() => caches.match('/index.html')));
    return;
  }
  // Real static assets: cache-first, fall back to network (no .b64 involved).
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(event.request);
    if (hit) return hit;
    const res = await fetch(event.request);
    if (res.ok) cache.put(event.request, res.clone());
    return res;
  })());
});
