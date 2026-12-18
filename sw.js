const CACHE='spatial-stem-mixer-050-v3';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon.svg','./style.css','./engine.js','./scene.js','./mixer.js','./pairs.js','./output.js','./kemar.bin'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('spatial-stem-mixer-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!ASSETS.some(path=>new URL(path,self.registration.scope).href===event.request.url))return;
 event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(event.request))||fetch(event.request)))
});
