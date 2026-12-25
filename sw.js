const CACHE='spatial-stem-mixer-210';
const ASSETS=['./', './inter-latin-wght-normal.woff2', './LICENSE-Inter.txt', './room-glass.js', './optics.js', './motion.js', './segments.js', './gestures.js', './envelope.js', './LICENSE-fvad.txt', './adm.js', './engine.js', './batch.js', './batch-worklet.js', './spatial-core.js', './spatial-fir.wasm', './fvad.js', './fvad.wasm', './windows.js', './glass.js', './head.js', './visual.wasm', './HEAD.glb', './icon.svg', './icons.js', './index.html', './kemar.bin', './locale.js', './loudness.js', './manifest.webmanifest', './meter-ui.js', './mixer.js', './output.js', './paging.js', './pairs.js', './pcm-worker.js', './studio.js', './scene.js', './depth.js', './orbs.js', './style.css', './tap.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('spatial-stem-mixer-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!ASSETS.some(path=>new URL(path,self.registration.scope).href===event.request.url))return;
 event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(event.request))||fetch(event.request)))
});
