/* ==========================================================================
   Ini's Quest — service worker
   --------------------------------------------------------------------------
   NETWORK-FIRST, falling back to cache.

   This used to be stale-while-revalidate (`return cached || network`), which
   meant the first load after a deploy always served the OLD game and only
   fetched the new one in the background — you had to load the page twice to
   see a change. For a game that gets updated and shown to a kid straight
   away, that is the wrong default.

   Now: if there is a connection, she always gets what was just pushed. If
   there is not, she gets the last good copy and the game still works on a
   plane, in a car, or on hotel wifi.

   Bump CACHE_VERSION whenever you want to force-evict everything; `activate`
   deletes every cache whose key does not match.
   ========================================================================== */
const CACHE_VERSION = 'ini-quest-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);

    try {
      /* `cache:'no-cache'` is load-bearing. A plain fetch(req) inside a service
         worker still goes through Chrome's ordinary HTTP cache, so it happily
         hands back a stale file and "network-first" quietly becomes
         "cache-first" — the exact bug this rewrite was meant to kill.
         'no-cache' forces a revalidation against the server every time: cheap
         304s while nothing has changed, fresh bytes the moment it has. */
      const res = await fetch(req.url, { cache:'no-cache', credentials:'same-origin' });
      /* Only cache real successes. Caching an opaque or error response would
         poison the offline copy with a page that never works. */
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      /* offline (or the server is down) — fall back to whatever we have */
      const cached = await cache.match(req);
      if (cached) return cached;

      /* A navigation with nothing cached would otherwise show the browser's
         dinosaur. Hand back the cached shell so the game still opens. */
      if (req.mode === 'navigate') {
        const shell = await cache.match('index.html') || await cache.match('./');
        if (shell) return shell;
      }
      return Response.error();
    }
  })());
});
