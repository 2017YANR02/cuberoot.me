import { gzip, gunzip } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { unstable_cache } from 'next/cache';
import { apiUrl } from '@/lib/api-base';
import { fetchPublicApi } from '@/lib/public-api-fetch-server';

// 1LLL exceeds Next's 2 MB fetch-cache item limit uncompressed. Store the
// compressed public snapshot, not an uncached multi-megabyte JSON response.
const compress = promisify(gzip);
const decompress = promisify(gunzip);
const snapshot = unstable_cache(async (url: string) => {
  try {
    const response = await fetchPublicApi(url, 60000);
    return (await compress(Buffer.from(await response.text()))).toString('base64');
  } catch (cause) {
    // Next annotates errors during rendering; DOMException.message is read-only.
    throw new Error(`Alg snapshot: ${cause instanceof Error ? cause.message : String(cause)}`, { cause });
  }
}, ['alg-library-gzip-v1'], { revalidate: 60, tags: ['alg-library'] });

// Keep gzip internal to the cache. The HTTP layer handles transport compression.
export async function loadAlgSnapshotJson(puzzle: string, set: string) {
  if (process.env.NODE_ENV === 'development' && process.env.CUBEROOT_FTO_PREVIEW
      && puzzle === 'fto' && /^[a-z0-9+-]+$/.test(set)) {
    return readFile(join(process.env.CUBEROOT_FTO_PREVIEW, set + '.json'), 'utf8');
  }
  const data = await snapshot(apiUrl(`/v1/alg/sets/${encodeURIComponent(puzzle)}/${encodeURIComponent(set)}`));
  return (await decompress(Buffer.from(data, 'base64'))).toString('utf8');
}
