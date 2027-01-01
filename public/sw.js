const CACHE = "__CACHE_VERSION__";
const PRECACHE = ["__PRECACHE__"];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(PRECACHE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('animesh-fit-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 const scope=self.registration.scope;
 if(!request.url.startsWith(scope))return;
 if(request.mode==='navigate'){
   event.respondWith((async()=>{
     const cache=await caches.open(CACHE);
     try{const result=await fetch(request);if(result.ok)return result;}catch{}
     return (await cache.match(new URL('index.html',scope).href))||Response.error();
   })());
   return;
 }
 event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(request.url,{ignoreVary:true}))||fetch(request)));
});
