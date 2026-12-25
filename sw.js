const CACHE='mcadams-pub-v20';
const ASSETS=['./','./index.html','./style.css?v=9','./app.js?v=15','./data.js?v=3','./seamus-orules.png','./book-of-blarney.jpg','./fc-barcade.png','./crest.jpg','./icon-192.png','./icon-512.png','./manifest.webmanifest','./whiskey-guide.pdf','./wine-guide.pdf','./McAdams_Irish_Pub_Family_Brochure.pdf','./live.js?v=5','./labels.js?v=2','./labels-2.js?v=2','./labels-3.js?v=2','./labels-4.js?v=2','./labels-5.js?v=2','./labels-6.js?v=2','./labels-7.js?v=2','./labels-8.js?v=2','./labels-9.js?v=2','./cellar.js?v=3','./firebase-menu.js?v=2','./admin.html','./admin.js?v=4'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mcadams-pub-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin||/\/club\.(html|js)$/.test(new URL(e.request.url).pathname))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;}).catch(()=>caches.match(e.request).then(r=>r|| (e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));});


