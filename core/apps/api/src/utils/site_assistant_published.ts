// Canonical URLs remain in citations. Only registered public GETs can use the
// local application transport. Other first- and third-party URLs are untouched.
const publicDataPath = /^\/v1\/(?:wiki\/terms|wca\/(?:person-page|all-results|rank-for|historical-ranks(?:\/(?:countries|meta))?)|alg\/sets\/[\w-]+\/[\w-]+)$/;
export function assistantPublicReadUrl(input: string, localWeb: boolean, apiPort: string): string {
  const url = new URL(input);
  if (url.origin === 'https://next.cuberoot.me' && localWeb) {
    if (url.pathname === '/assistant/pages.json') return 'http://127.0.0.1:3000/api/assistant-development-index';
    return 'http://127.0.0.1:3000' + url.pathname + url.search;
  }
  if (url.origin === 'https://api.cuberoot.me' && publicDataPath.test(url.pathname)) {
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
  return (request: (etag?: string) => Promise<Response>, decode: (response: Response) => Promise<T>): Promise<T> => {
    if (pending) return pending;
    const previous = cached;
    pending = (async () => {
      const response = await request(previous?.etag);
      if (response.status === 304 && previous) return previous.data;
      if (!response.ok) throw new Error('Published knowledge unavailable: ' + response.status);
      const data = await decode(response);
      const etag = response.headers.get('etag');
      cached = etag ? {etag, data} : undefined;
      return data;
    })().catch(error => {
      cached = undefined;
      throw error;
    }).finally(() => { pending = undefined; });
    return pending;
  };
}
