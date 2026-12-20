// 断网也能打开：有网时总是取最新文件并存一份，没网或太慢时用存下来的那份
const CACHE = 'digital-garden';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// 页面打开后把用到的文件列表发过来，第一次打开就全部存好
self.addEventListener('message', e => { if (Array.isArray(e.data?.files)) e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(e.data.files.filter(u => new URL(u).origin === location.origin).map(u => c.add(u))))); });
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = () => cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    const online = fetch(request, { cache: 'no-cache' }).then(res => { if (res.ok) e.waitUntil(cache.put(request, res.clone())); return res; });
    online.catch(() => {});
    const slow = new Promise(r => setTimeout(r, 4000)).then(saved);
    try { return await Promise.race([online, slow.then(hit => hit || online)]); } catch { return (await saved()) || Response.error(); }
  })());
});
