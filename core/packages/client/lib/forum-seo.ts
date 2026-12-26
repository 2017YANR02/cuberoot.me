// Server-safe SEO helpers for /forum/t/[id] (runs in the metadata/RSC pass, so
// NO client singletons / browser APIs). Mirrors lib/recon-seo.ts: fetch the
// thread server-side with ISR caching so a shared link carries a per-thread
// social card (title + first-post excerpt) instead of the generic site card.

import { forumAiLabel } from './forum-ai';
import { apiUrl, SITE_READER_HEADERS } from './api-base';
import { excerptFromMarkdown } from '@cuberoot/shared/forum';

export { excerptFromMarkdown } from '@cuberoot/shared/forum';

const REVALIDATE = 3600; // 1h — a thread's title/first post rarely change; replies don't affect the card
export const FORUM_CACHE_TAG = 'forum-threads';

export interface ThreadSeo {
  title: string;
  excerpt: string;   // first-post plain-text snippet (may be '')
  forumName: string; // subforum display name for the caller's locale
}

interface ThreadApiResp {
  thread?: { title?: string };
  forum?: { nameEn?: string; nameZh?: string };
  posts?: { content?: string; postNo?: number; aiGenerated?: boolean; aiDetected?: boolean }[];
}

/** Cache tag for a thread's SEO fetch — committed thread mutations revalidate this on each deployment. */
export function forumThreadCacheTag(id: string | number): string {
  return `forum-thread-${id}`;
}

/** Server-side fetch of a thread's card data. The SSR fetch is UNAUTHENTICATED,
 *  so the API returns 404 for non-approved (待审 / 驳回) threads — a moderated or
 *  hidden thread yields null and the page falls back to the generic site card,
 *  never leaking its title. null on 404 / network failure. */
export async function fetchThreadForSeo(id: string, isZh: boolean): Promise<ThreadSeo | null> {
  try {
    const res = await fetch(apiUrl(`/v1/forum/t/${encodeURIComponent(id)}?page=1&size=1`), {
      headers: SITE_READER_HEADERS,
      next: { revalidate: REVALIDATE, tags: [forumThreadCacheTag(id), FORUM_CACHE_TAG] },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as ThreadApiResp;
    const title = data.thread?.title?.trim();
    if (!title) return null;
    const first = data.posts?.find((p) => (p.postNo ?? 1) === 1) ?? data.posts?.[0];
    const label = forumAiLabel(first?.aiGenerated, first?.aiDetected)?.[isZh ? 'zh' : 'en'];
    return {
      title,
      excerpt: [label, excerptFromMarkdown(first?.content ?? '')].filter(Boolean).join(' '),
      forumName: (isZh ? data.forum?.nameZh : data.forum?.nameEn) ?? '',
    };
  } catch {
    return null;
  }
}
