// Per-item share card (og:title/description specific to this comp, like recon/forum
// have) was evaluated 2026-07-23 and SHELVED for ROI, not rejected — full plan + the
// beforeFiles/afterFiles rewrite trap it must navigate are written up, don't re-derive
// from scratch: see memory project_social_share_cards (or ask the user for that doc).
//
// Server wrapper for /wca/comp/[slug]. CompDetailPage is 'use client' and loads ALL
// data client-side (fetch + WebSocket), so the server render produces only the empty
// <Suspense fallback={<LoadingIndicator />}> shell — identical for every slug.
//
// The slug space is unbounded (~17k comps) and Vercel resets the ISR cache on every
// deploy, so the old dynamicParams=true model re-rendered a Function per first-seen
// slug on every crawler / post-deploy sweep (the Function Invocations spike). Instead
// prerender ONE static shell at the sentinel param "_" and route every real slug to it
// via a next.config rewrite (/:lang/wca/comp/:slug -> .../comp/_). The client
// (CompDetailPage) reads the real slug from window.location. Zero per-slug function
// invocations, survives the per-deployment ISR cache reset. Same trick as
// wca/persons/[wcaId], memo/colpi/[pair], recon/submit/[editId], forum/*.
import { Suspense } from 'react';
import { preload } from 'react-dom';
import { statsUrl, usesLocalStats } from '@cuberoot/shared/stats-base';
import { BROWSER_API_ORIGIN } from '@/lib/api-base';
import { competitionPreload } from '@/lib/competition-preload';
import CompDetailPage from './CompDetailPage';
import { LoadingIndicator } from '@/components/LoadingIndicator';

export const dynamicParams = false;
export function generateStaticParams(): { slug: string }[] {
  return [{ slug: '_' }];
}

export default function Page() {
  const asset = (path: string) => usesLocalStats() ? path : statsUrl(path);
  preload(asset('/stats/comp_countries.json'), { as: 'fetch', crossOrigin: 'anonymous' });
  preload(asset('/stats/comp_names_zh.json'), { as: 'fetch', crossOrigin: 'anonymous' });
  return (
    <>
      {/* Run only when the HTML parser receives a new document. Soft navigation uses the normal loaders. */}
      <div hidden data-api={BROWSER_API_ORIGIN} data-cities={asset('/stats/comp_city/')} dangerouslySetInnerHTML={{ __html: `<script>${competitionPreload}</script>` }} />
      <Suspense fallback={<LoadingIndicator />}>
        <CompDetailPage />
      </Suspense>
    </>
  );
}
