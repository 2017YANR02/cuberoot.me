import { gzip, gunzip } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { ALG_CATALOG, type AlgCatalogSnapshot } from '@cuberoot/shared/alg';
import { unstable_cache } from 'next/cache';
import { apiUrl } from '@/lib/api-base';
import { fetchPublicApi } from '@/lib/public-api-fetch-server';

// 1LLL exceeds Next's 2 MB fetch-cache item limit uncompressed. Store the
// compressed public snapshot, not an uncached multi-megabyte JSON response.
const compress = promisify(gzip);
const decompress = promisify(gunzip);
// Snapshot and search-index regeneration share the same hourly fallback.
// The authenticated write webhook marks alg-library stale between refreshes.
const snapshot = unstable_cache(async (url: string) => {
  try {
    const response = await fetchPublicApi(url, 60000);
    return (await compress(Buffer.from(await response.text()))).toString('base64');
  } catch (cause) {
    // Next annotates errors during rendering; DOMException.message is read-only.
    throw new Error(`Alg snapshot: ${cause instanceof Error ? cause.message : String(cause)}`, { cause });
  }
}, ['alg-library-gzip-v1'], { revalidate: 3600, tags: ['alg-library'] });

// A web build can start before the API deploy applies the FTO migration.
// Defer missing sets and their combined index to ISR so neither caches partial data.
export async function pendingFtoSets() {
  if (process.env.NODE_ENV !== 'production') return new Set<string>();
  const response = await fetchPublicApi(apiUrl('/v1/alg/sets/fto/catalog?v=1'), 15000);
  const catalog: AlgCatalogSnapshot = await response.json();
  const available = new Set(catalog.sets.map(row => row.slug));
  return new Set(ALG_CATALOG.fto.map(row => row.slug).filter(slug => !available.has(slug)));
}

// Keep gzip internal to the cache. The HTTP layer handles transport compression.
export async function loadAlgSnapshotJson(puzzle: string, set: string) {
  if (process.env.NODE_ENV === 'development' && process.env.CUBEROOT_FTO_PREVIEW
      && puzzle === 'fto' && /^[a-z0-9+-]+$/.test(set)) {
    return readFile(join(process.env.CUBEROOT_FTO_PREVIEW, set + '.json'), 'utf8');
  }
  const data = await snapshot(apiUrl(`/v1/alg/sets/${encodeURIComponent(puzzle)}/${encodeURIComponent(set)}`));
  return (await decompress(Buffer.from(data, 'base64'))).toString('utf8');
}
