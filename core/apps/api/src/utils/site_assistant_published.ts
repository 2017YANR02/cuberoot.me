import { personDataPaths } from '@cuberoot/shared/site-assistant';
const personPaths = new Set<string>(Object.values(personDataPaths).filter(p=>!p.includes(':')));
// Canonical URLs remain in citations. Only registered public GETs can use the
// local application transport. Other first- and third-party URLs are untouched.
const publicDataPath = /^\/v1\/(?:wiki\/terms|wca\/(?:person-page|all-results|rank-for|historical-ranks(?:\/(?:countries|meta))?)|alg\/sets\/[\w-]+\/[\w-]+)$/;
export function assistantPublicReadUrl(input: string, localWeb: boolean, apiPort: string): string {
  const url = new URL(input);
  if (url.origin === 'https://next.cuberoot.me' && localWeb) {
    if (url.pathname === '/assistant/pages.json') return 'http://127.0.0.1:3000/api/assistant-development-index';
    return 'http://127.0.0.1:3000' + url.pathname + url.search;
  }
  if (url.origin === 'https://api.cuberoot.me' && (publicDataPath.test(url.pathname) || personPaths.has(url.pathname)
    || /^\/v1\/group-awards\/persons\/\d{4}[A-Z]{4}\d{2}$/.test(url.pathname))) {
    if (!/^\d{1,5}$/.test(apiPort) || Number(apiPort) < 1 || Number(apiPort) > 65535)
      throw new Error('Invalid local public API port');
    return 'http://127.0.0.1:' + apiPort + url.pathname + url.search;
  }
  return input;
}

/** Revalidate once per caller batch. A failed or deleted publication never
 * causes the previously cached body to be returned as current evidence. */
export function publishedPageReader<T>() {
  let cached: {etag: string; data: T} | undefined;
  let pending: Promise<T> | undefined;
  let generation=0, refreshing=false;
  return (request: (etag?: string) => Promise<Response>, decode: (response: Response) => Promise<T>, refresh=false): Promise<T> => {
    // An explicit refresh must not subscribe to a validation that began
    // before publication. Older callers can finish but cannot republish.
    if (pending && (!refresh || refreshing)) return pending;
    const id=++generation;
    refreshing=refresh;
    const previous = refresh ? undefined : cached;
    pending = (async () => {
      const response = await request(previous?.etag);
      if (response.status === 304 && previous) {
        const tag=response.headers.get('etag');
        if(tag && tag.replace(/^W\//,'')!==previous.etag.replace(/^W\//,''))throw new Error('Mismatched knowledge revision');
        return previous.data;
      }
      if (!response.ok) throw new Error('Published knowledge unavailable: ' + response.status);
      const data = await decode(response);
      const etag = response.headers.get('etag');
      if(id===generation)cached = etag ? {etag, data} : undefined;
      return data;
    })().catch(error => {
      if(id===generation)cached = undefined;
      throw error;
    }).finally(() => { if(id===generation)pending = undefined; });
    return pending;
  };
}
