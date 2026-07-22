/* Ini's Quest — service worker. Runtime cache-on-fetch (stale-while-revalidate).
   No hardcoded precache list — new files just get cached the first time they're fetched. */
const CACHE_VERSION = 'ini-quest-v1';

self.addEventListener('install', (e)=>{ self.skipWaiting(); });

self.addEventListener('activate', (e)=>{
  e.waitUntil((async ()=>{
    const keys = await caches.keys();
    await Promise.all(keys.filter(k=>k!==CACHE_VERSION).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e)=>{
  const req = e.request;
  if(req.method!=='GET') return;
  if(new URL(req.url).origin!==self.location.origin) return;

  e.respondWith((async ()=>{
    const cache = await caches.open(CACHE_VERSION);
    const cached = await cache.match(req);
    const network = fetch(req).then(res=>{
      if(res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(()=>null);
    return cached || (await network) || Response.error();
  })());
});
