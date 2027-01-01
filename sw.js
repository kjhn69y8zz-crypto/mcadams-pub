const CACHE='mcadams-pub-v75';
const ASSETS=['./','./index.html','./pub.html','./book.html','./blarney-home.css?v=1','./blarney-home.js?v=3','./blarney-family.webp','./style.css?v=25','./buildout-gallery.css?v=1','./app.js?v=61','./book-register.js?v=6','./data.js?v=4','./seamus-orules.png','./seamus-vintage.png','./seamus-demo.js?v=10','./book-of-blarney.jpg','./fc-barcade.png','./crest.jpg','./icon-192.png','./icon-512.png','./manifest.webmanifest','./whiskey-guide.pdf','./wine-guide.pdf','./McAdams_Irish_Pub_Family_Brochure.pdf','./live.js?v=6','./labels.js?v=2','./labels-2.js?v=2','./labels-3.js?v=2','./labels-4.js?v=2','./labels-5.js?v=2','./labels-6.js?v=2','./labels-7.js?v=2','./labels-8.js?v=2','./labels-9.js?v=2','./cellar.js?v=3','./firebase-menu.js?v=2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mcadams-pub-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin||/\/(?:club|blarney-ledger|blarney-letters|admin)\.(html|js)$/.test(new URL(e.request.url).pathname))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;}).catch(()=>caches.match(e.request).then(r=>r|| (e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));});























