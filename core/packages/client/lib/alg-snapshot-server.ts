import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { unstable_cache } from 'next/cache';
import { apiUrl } from '@/lib/api-base';
import { fetchPublicApi } from '@/lib/public-api-fetch-server';

// 1LLL exceeds Next's 2 MB fetch-cache item limit uncompressed. Store the
// compressed public snapshot, not an uncached multi-megabyte JSON response.
const compress = promisify(gzip);
const snapshot = unstable_cache(async (url: string) => {
  try {
    const response = await fetchPublicApi(url, 60000);
    return (await compress(Buffer.from(await response.text()))).toString('base64');
  } catch (cause) {
    // Next annotates errors during rendering; DOMException.message is read-only.
    throw new Error(`Alg snapshot: ${cause instanceof Error ? cause.message : String(cause)}`, { cause });
  }
}, ['alg-library-gzip-v1'], { revalidate: 60, tags: ['alg-library'] });

export function loadCompressedAlgSnapshot(puzzle: string, set: string) {
  return snapshot(apiUrl(`/v1/alg/sets/${encodeURIComponent(puzzle)}/${encodeURIComponent(set)}`));
}
