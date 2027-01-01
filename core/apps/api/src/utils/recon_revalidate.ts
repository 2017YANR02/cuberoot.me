import { SITE_READER_HEADERS } from './site_reader.js';

// Missing means the old set of related pages is unknown. An empty list means
// the write is known to affect only the detail page itself.
type RefreshOptions = { strict?: boolean; relatedIds?: number[] };

/** Invalidate every independently deployed Next cache after a committed write.
 * Destinations are operator configuration, never supplied by an HTTP caller. */
export async function revalidateReconPages(id: string | number, options?: RefreshOptions): Promise<void> {
  return revalidateContentPages('recon', id, options);
}

export async function revalidateContentPages(kind: 'recon' | 'forum' | 'alg' | 'home', id?: string | number, options?: RefreshOptions): Promise<void> {
  const secret = process.env.RECON_REVALIDATE_SECRET;
  const urls = (process.env.RECON_REVALIDATE_URLS ?? '').split(',').map(s => s.trim()).filter(Boolean);
  if (!secret || urls.length === 0) {
    if (options?.strict) throw new Error('Reconstruction cache invalidation is not configured');
    console.warn('[recon-cache] invalidation is not configured');
    return;
  }
  const body = JSON.stringify({
    kind, id: id === undefined ? undefined : String(id),
    relatedIds: kind === 'recon' ? options?.relatedIds : undefined,
  });
  await Promise.all(urls.map(async url => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { ...SITE_READER_HEADERS, Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
          body,
          signal: AbortSignal.timeout(3000),
          redirect: 'error',
        });
        if (response.ok && (await response.json()).revalidated === true) return;
      } catch {
        // A failed notification must not turn an already committed save into an error.
      }
    }
    console.error('[recon-cache] invalidation failed', { id: String(id), url });
    if (options?.strict) throw new Error(`Reconstruction cache invalidation failed for ${id}`);
  }));
}
