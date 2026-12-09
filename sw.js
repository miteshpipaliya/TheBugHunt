'use strict';
const CACHE='mitdev-shell-kiro-14-apk';
const SHELL=['./','./index.html','./style.css','./curriculum.js','./anatomy.js','./app.js','./dock.js','./pwa.js','./manifest.webmanifest','./icons/kiro-192.png','./icons/kiro-512.png','./icons/kiro-1024.png','./icons/kiro-maskable-512.png','./icons/kiro-180.png','./icons/kiro-32.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mitdev-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);if(req.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/downloads/'))return;
 if(url.pathname==='/api/news-photo'&&/^\d{5,9}$/.test(url.searchParams.get('id')||'')&&url.searchParams.size===1){e.respondWith((async()=>{const cache=await caches.open('mitdev-news-photo-v1'),hit=await cache.match(req);if(hit)return hit;const res=await fetch(req);if(res.ok&&res.headers.get('content-type')?.startsWith('image/')){await cache.put(req,res.clone());const keys=await cache.keys();if(keys.length>40)await cache.delete(keys[0])}return res})());return}
 const scope=self.registration.scope,allowed=SHELL.some(p=>new URL(p,scope).href===url.href);
 if(req.mode==='navigate'){e.respondWith(fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(new URL('./index.html',scope).href,copy)).catch(()=>{})}return res}).catch(()=>caches.match(new URL('./index.html',scope).href)));return}
 if(!allowed)return;
 e.respondWith(fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{})}return res}).catch(()=>caches.match(req)));
});
