// Keeps the app on the phone so it opens with no signal.
// Opens from the saved copy, and fetches any newer version in the background for next time.
const CACHE = 'yardage-book';
const FILES = ['./', 'icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request.url;
  const fresh = fetch(key, { cache: 'no-cache' }).then(async r => {
    if (!r.ok) return r;
    const cache = await caches.open(CACHE), old = key === './' && await cache.match(key);
    const changed = old && await old.text() !== await r.clone().text();
    await cache.put(key, r.clone());
    for (let i = 0; changed && i < 40; i++) {          // tell the page that just opened, once it is ready; it offers a tap to update
      const c = await self.clients.get(e.resultingClientId);
      if (c) { c.postMessage('new-version'); break; }
      await new Promise(r => setTimeout(r, 250));
    }
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(key).then(hit => hit || fresh));
});
