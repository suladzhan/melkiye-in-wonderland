const prefix='melkiye-'+self.registration.scope
const cacheName=prefix+version
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files)))
})
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(
    keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k))
  )).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope)||req.headers.has('range'))return
  const key=req.mode==='navigate'?'./index.html':req
  event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(key,{ignoreVary:true}))||fetch(req)))
})

