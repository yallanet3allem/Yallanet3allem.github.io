// 20270102-walletwithdraw1
// 20270102-walletwithdraw1
// 20270102-walletwithdraw1
// 20270102-walletwithdraw1
// 20270102-walletwithdraw1
// أكاديمية يلا نتعلم — إلغاء Service Worker والكاش نهائياً: الموقع يفتح مباشرة بدون شاشة شعار
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{try{const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}catch(_){} try{await self.registration.unregister()}catch(_){} try{const cs=await self.clients.matchAll({type:'window'});cs.forEach(c=>{try{c.navigate(c.url)}catch(_){}})}catch(_){}})())});
