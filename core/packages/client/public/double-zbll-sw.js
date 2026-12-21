/* Automatically cached, narrowly scoped offline support for the public ZBLL trainer. */
const APP_CACHE = 'cuberoot-double-zbll-app-v4';
const DATA_CACHE = 'cuberoot-double-zbll-data-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/data/double-zbll/')) {
    event.respondWith(caches.open(DATA_CACHE).then(async cache => (await cache.match(request)) || fetch(request)));
    return;
  }
  const scopePath = new URL(self.registration.scope).pathname;
  const timerScope = /^\/(?:zh\/)?timer$/.test(scopePath);
  const zbllPractice = url.searchParams.get('content') === 'zbll'
    && url.searchParams.get('source') === 'cases'
    && !url.searchParams.has('method')
    && (!url.searchParams.has('view') || url.searchParams.get('view') === 'select');
  // Only fall back to the anonymous HTML installed by the timer.
  const ordinary = timerScope && url.pathname === scopePath && (!url.search || /^\?(?:event=[a-z0-9_-]+|source=(?:manual|random))(?:&(?:event=[a-z0-9_-]+|source=(?:manual|random)))*$/i.test(url.search)) && request.mode === 'navigate';
  const page = request.mode === 'navigate' && (timerScope
    ? url.pathname === scopePath && (zbllPractice || /^\/alg\/(?:3x3|333)\/zbll\/(?:run|select)\/?$/.test(url.searchParams.get('training') || ''))
    : url.href.startsWith(self.registration.scope) && /\/(run|select)\/?$/.test(url.pathname));
  const asset = url.pathname === '/scramble_module.js' || /^\/(?:_next\/static\/|fonts\/|cubing-chunks\/)/.test(url.pathname);
  if (!ordinary && !page && !asset) return;
  event.respondWith((async () => {
    const cache = await caches.open(APP_CACHE);
    const key = ordinary || page ? url.origin + url.pathname.replace(/\/$/, '') : request;
    try {
      const response = await fetch(request);
      if (asset && response.ok && !response.redirected) await cache.put(key, response.clone()).catch(() => {});
      return response;
    } catch (error) {
      const saved = await cache.match(key);
      if (saved) return saved;
      throw error;
    }
  })());
});
