// أكاديمية يلا نتعلم — إشعارات دفع فقط، بلا كاش وبلا شاشة بداية
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={body:e.data?e.data.text():''}}e.waitUntil(self.registration.showNotification(d.title||'أكاديمية يلا نتعلم 🔔',{body:d.body||'لديك إشعار جديد من الأكاديمية.',icon:'assets/logo.png',badge:'assets/logo.png',data:{url:d.url||'/#/notifications'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'/#/notifications';e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus'in c){c.navigate(url);return c.focus()}}return clients.openWindow(url)}))});
