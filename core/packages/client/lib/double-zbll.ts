import './practice-services';
export * from '@cuberoot/timer-ui/practice/double-zbll';
import { loadDoubleZbll, cachedDoubleZbllCases, DOUBLE_ZBLL_APP_CACHE } from '@cuberoot/timer-ui/practice/double-zbll';
export function doubleZbllOfflinePages(pathname: string): { scope: string; pages: string[]; marker: string } {
  const prefix = pathname.startsWith('/zh/') ? '/zh' : '';
  if (pathname === `${prefix}/timer`) {
    const scope = `${prefix}/timer`;
    // The timer has one public shell; training state is read from the URL after hydration.
    return { scope, pages: [scope], marker: scope + '?double-zbll-offline-ready=1' };
  }
  const scope = `${prefix}/alg/3x3/zbll/`;
  return { scope, pages: [scope + 'run', scope + 'select'], marker: scope + '__offline_ready' };
}

export function doubleZbllScope(): string {
  return doubleZbllOfflinePages(location.pathname).scope;
}

const offlineInstalls = new Map<string, Promise<void>>();
/** One background check/install per scope, including concurrent React mounts. */
export function ensureDoubleZbllOffline(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || typeof caches === 'undefined' || navigator.onLine === false) return Promise.resolve();
  const scope = doubleZbllScope();
  const pending = offlineInstalls.get(scope);
  if (pending) return pending;
  const task = (async () => {
    if (!await doubleZbllOfflineReady()) await installDoubleZbllOffline(() => {});
  })().finally(() => { offlineInstalls.delete(scope); });
  offlineInstalls.set(scope, task);
  return task;
}

/** Cache the public trainer shell(s) and their assets; never cache account/API responses. */
export async function installDoubleZbllOffline(onProgress: (done: number, total: number) => void): Promise<void> {
  return cachePublicTimerShell(onProgress, true);
}

export async function cachePublicTimerShell(
  onProgress: (done: number, total: number) => void,
  trainer = false,
  warm?: () => Promise<unknown>,
): Promise<void> {
  const { scope, pages, marker } = doubleZbllOfflinePages(location.pathname);
  if (!trainer && pages.length !== 1) return;
  const queue = new Set<string>(pages);
  if (!trainer) queue.add('/scramble_module.js');
  const allowed = (url: URL) => url.origin === location.origin
    && /^\/(?:_next\/static\/|fonts\/|cubing-chunks\/)/.test(url.pathname)
    // Global styles reference hundreds of optional images, including every country flag.
    && (trainer || /\.(?:m?js|css|woff2?|ttf|otf|wasm)$/i.test(url.pathname));
  const collect = (entries: PerformanceEntry[]) => {
    for (const entry of entries) {
      const url = new URL(entry.name);
      if (allowed(url)) queue.add(url.href);
    }
  };
  collect(performance.getEntriesByType('resource'));
  // Capture lazy preloads even if the browser's resource timing buffer fills up.
  let observer: PerformanceObserver | undefined;
  try {
    observer = new PerformanceObserver(list => collect(list.getEntries()));
    observer.observe({ type: 'resource', buffered: true });
  } catch { observer?.disconnect(); observer = undefined; }
  for (const element of document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src], link[href]')) {
    const url = new URL(element instanceof HTMLScriptElement ? element.src : element.href, location.href);
    if (allowed(url)) queue.add(url.href);
  }
  try {
    if (trainer) await loadDoubleZbll();
    else await warm?.();
    if (!('serviceWorker' in navigator) || typeof caches === 'undefined') throw new Error('Offline storage unavailable');
    if (trainer && pages.length === 1) {
      // A direct timer/run entry may never have loaded the selector's lazy chunk.
      // Warm the existing modules without mounting them or starting another session.
      await Promise.all([
        import('@/app/[lang]/alg/[puzzle]/[set]/run/TrainerRunClient'),
        import('@/app/[lang]/alg/[puzzle]/[set]/select/TrainerSetClient'),
      ]);
    }
    const registration = await navigator.serviceWorker.register('/double-zbll-sw.js', { scope });
    const worker = registration.installing ?? registration.waiting;
    if (worker && worker.state !== 'activated') await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Offline worker activation timed out')), 30000);
      const check = () => {
        if (worker.state === 'activated' || worker.state === 'redundant') {
          clearTimeout(timeout); worker.removeEventListener('statechange', check);
          if (worker.state === 'activated') resolve(); else reject(new Error('Offline worker failed'));
        }
      };
      worker.addEventListener('statechange', check); check();
    });
    const cache = await caches.open(DOUBLE_ZBLL_APP_CACHE);
    collect(observer?.takeRecords() ?? []);
    let done = 0;
    const documents = new Map<string, Response>();
    // HTML exposes route chunks even when the selection page has not been visited yet.
    for (const path of queue) {
      if (!trainer && !pages.includes(path) && await cache.match(path)) continue;
      const response = await fetch(path, { cache: 'default', credentials: 'omit', signal: AbortSignal.timeout(30000) });
      if (!response.ok || response.redirected || (pages.includes(path) && !response.headers.get('content-type')?.includes('text/html'))) throw new Error('Could not download an offline resource');
      const type = response.headers.get('content-type') ?? '';
      if (type.includes('text/html') || type.includes('text/css')) {
        const content = await response.clone().text();
        const refs = type.includes('text/html')
          ? Array.from(content.matchAll(/(?:src|href)=["']([^"']+)["']/g), m => m[1])
          : Array.from(content.matchAll(/url\(["']?([^"')]+)["']?\)/g), m => m[1]);
        for (const ref of refs) { const url = new URL(ref, new URL(path, location.href)); if (allowed(url)) queue.add(url.href); }
      }
      // Keep the previous offline shell usable until its replacement has all its assets.
      if (pages.includes(path)) documents.set(path, response);
      else await cache.put(path, response);
      // Set iteration also visits entries added by HTML/CSS parsing or the observer.
      collect(observer?.takeRecords() ?? []);
      onProgress(++done, queue.size);
    }
    for (const [path, response] of documents) await cache.put(path, response);
    if (trainer) {
      await cache.put(marker, new Response(JSON.stringify({ savedAt: Date.now(), version: (await loadDoubleZbll()).manifest.version, resources: [...queue] })));
      void navigator.storage?.persist?.();
    }
  } finally {
    observer?.disconnect();
  }
}

export async function doubleZbllOfflineReady(): Promise<boolean> {
  if (typeof caches === 'undefined' || !('serviceWorker' in navigator)) return false;
  const { scope, pages, marker: markerPath } = doubleZbllOfflinePages(location.pathname);
  const [cache, registration] = await Promise.all([caches.open(DOUBLE_ZBLL_APP_CACHE), navigator.serviceWorker.getRegistration(scope)]);
  const marker = await cache.match(markerPath);
  if (!marker) return false;
  const saved = await marker.json() as { resources?: string[]; version?: string };
  try { if (saved.version !== (await loadDoubleZbll()).manifest.version) return false; } catch { return false; }
  if (!Array.isArray(saved.resources) || !saved.resources.length) return false;
  const resourcesPresent = (await Promise.all(saved.resources.map(path => cache.match(path)))).every(Boolean);
  return resourcesPresent && !!registration?.active && registration.scope === new URL(scope, location.href).href
    && registration.active.scriptURL === new URL('/double-zbll-sw.js', location.href).href
    && (await Promise.all(pages.map(path => cache.match(path)))).every(Boolean)
    && !!await cachedDoubleZbllCases();
}
