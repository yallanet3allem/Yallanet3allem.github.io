// Binary assets are stored as .b64 text (GitHub connector pushes UTF-8 only).
// Decode them on the fly so the full site runs on GitHub Pages.
const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', ttf: 'font/ttf', woff: 'font/woff', woff2: 'font/woff2', otf: 'font/otf' };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const ext = url.pathname.split('.').pop().toLowerCase();
  if (!TYPES[ext]) return;
  e.respondWith((async () => {
    const cache = await caches.open('yalla-assets-v1');
    const hit = await cache.match(e.request);
    if (hit) return hit;
    const res = await fetch(url.pathname + '.b64');
    if (!res.ok) return fetch(e.request);
    const b64 = (await res.text()).trim();
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const out = new Response(bytes, { headers: { 'Content-Type': TYPES[ext], 'Cache-Control': 'public, max-age=31536000, immutable' } });
    cache.put(e.request, out.clone());
    return out;
  })());
});
