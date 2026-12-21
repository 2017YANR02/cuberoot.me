import { unstable_cache } from 'next/cache';
import { apiUrl } from '@/lib/api-base';
import { fetchPublicApi } from '@/lib/public-api-fetch-server';
import type { Site } from './data/types';

export interface InitialNavDirectory {
  sites: Site[];
  topics: string[];
}

const fetchNavDirectoryCached = unstable_cache(
  async (): Promise<InitialNavDirectory> => {
    const [sitesRes, topicsRes] = await Promise.all([
      fetchPublicApi(apiUrl('/v1/nav/sites?v=3'), 5000),
      fetchPublicApi(apiUrl('/v1/nav/topics'), 5000),
    ]);
    const [sites, topics] = await Promise.all([
      sitesRes.json() as Promise<unknown>,
      topicsRes.json() as Promise<unknown>,
    ]);
    if (!Array.isArray(sites)) throw new Error('Invalid /v1/nav/sites payload');
    return {
      sites: sites as Site[],
      topics: Array.isArray(topics) ? topics.filter((t): t is string => typeof t === 'string') : [],
    };
  },
  ['nav-directory-v1'],
  { revalidate: 60 },
);

/**
 * Fetches initial directory sites & topics on the server for instant first paint.
 * Returns null if the upstream API is unreachable so the page falls back cleanly
 * to client-side loading instead of failing SSR or offline builds.
 */
export async function fetchInitialNavDirectory(): Promise<InitialNavDirectory | null> {
  try {
    return await fetchNavDirectoryCached();
  } catch {
    return null;
  }
}
