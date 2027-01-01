// أكاديمية يلا نتعلم — Service Worker — نسخة موحدة مع الموقع كله
const VERSION = '20270101-phase2';
const C = 'yalla-' + VERSION;
const ASSETS = [
  './', 'index.html', 'manifest.json',
  'style.css?v=' + VERSION, 'app.js?v=' + VERSION, 'qr.js?v=' + VERSION,
  'community.js?v=' + VERSION, 'admin.js?v=' + VERSION,
  'services.js?v=' + VERSION, 'parent.js?v=' + VERSION,
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'assets/logo.png'
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => c.addAll(ASSETS)).catch(() => undefined));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
    .then(() => clients.claim())
));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // لا نخزّن ردود الـ API أبداً
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request).then(hit => hit || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
