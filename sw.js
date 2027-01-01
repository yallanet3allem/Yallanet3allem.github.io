// أكاديمية يلا نتعلم — Service Worker — نسخة موحدة مع الموقع كله
const VERSION = '20270101-teacher-orange1';
const C = 'yalla-' + VERSION;
// مرحلة 3: التخزين المسبق للحرج فقط؛ الوحدات الثقيلة (إدارة/مجتمع/خدمات/ولي أمر) تُخزّن عند أول استخدام
const ASSETS = [
  './', 'index.html', 'manifest.json',
  'style.css?v=' + VERSION, 'app.js?v=' + VERSION, 'qr.js?v=' + VERSION,
  'yn-phase3.js?v=' + VERSION, 'dev.js?v=' + VERSION,
  'icons/icon-192.png', 'assets/logo.png'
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
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request).then(hit => hit || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});

self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{d={body:e.data&&e.data.text()}}e.waitUntil(self.registration.showNotification(d.title||'أكاديمية يلا نتعلم',{body:d.body||'',icon:'assets/logo.png',badge:'assets/logo.png',data:{url:d.url||'#/notifications'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(cs=>{const u=(e.notification.data&&e.notification.data.url)||'#/notifications';if(cs.length){cs[0].focus();cs[0].navigate(u)}else clients.openWindow(u)}))});
