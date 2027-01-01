import { createHash, timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { reconCacheTag, RECON_SAME_SCRAMBLE_TAG } from '@/lib/recon-seo';
import { forumThreadCacheTag, FORUM_CACHE_TAG } from '@/lib/forum-seo';
import { HOME_LAYOUT_CACHE_TAG } from '@/lib/home-layout';

export const runtime = 'nodejs';

/** API-to-Next webhook. Each production deployment owns its own tag cache. */
export async function POST(request: Request): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store' };
  const secret = process.env.RECON_REVALIDATE_SECRET;
  if (!secret) return Response.json({ error: 'Not configured' }, { status: 503, headers });
  const digest = (value: string) => createHash('sha256').update(value).digest();
  if (!timingSafeEqual(digest(request.headers.get('authorization') ?? ''), digest(`Bearer ${secret}`))) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers });
  }
  const body = await request.json().catch(() => null);
  const kind = body?.kind ?? 'recon';
  const id = String(body?.id ?? '');
  if (!['recon', 'forum', 'alg', 'home'].includes(kind) ||
    (kind === 'alg' || kind === 'home' ? body?.id !== undefined :
      (!(kind === 'forum' && body?.id === undefined) && (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))))) {
    return Response.json({ error: 'Invalid content reference' }, { status: 400, headers });
  }
  if (kind === 'home') {
    // Navigation visibility is presentation, not authorization. Keep the last
    // verified homepage usable while regenerating, including during API outages.
    revalidateTag(HOME_LAYOUT_CACHE_TAG, 'max');
  } else if (kind === 'alg') {
    // Public covers stay visible while refreshing; the browser separately
    // checks the current revision. A brief API outage must not blank the page.
    revalidateTag('alg-catalog', 'max');
    revalidateTag('alg-library', 'max');
  } else if (kind === 'forum') {
    // Moderation/privacy changes must also refresh the first visitor.
    revalidateTag(id ? forumThreadCacheTag(id) : FORUM_CACHE_TAG, { expire: 0 });
  } else {
    revalidateTag(reconCacheTag(id), { expire: 0 });
    // Old senders, changes of visibility/scramble, and incomplete inventories
    // must still remove every potentially stale public link immediately.
    const peers = body.relatedIds;
    if (Array.isArray(peers) && peers.length <= 64 && peers.every(peer => Number.isSafeInteger(peer) && peer > 0)) {
      for (const peer of new Set(peers)) revalidateTag(reconCacheTag(peer), { expire: 0 });
    } else {
      revalidateTag(RECON_SAME_SCRAMBLE_TAG, { expire: 0 });
    }
  }
  return Response.json({ revalidated: true }, { headers });
}
