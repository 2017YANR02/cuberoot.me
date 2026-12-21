import {
  recentScramblesHome,
  type DistributionJson,
  type RecentScramblesHome,
  type RecentScramblesJson,
} from '@cuberoot/shared/recent-scrambles';
import { TIMER_COLOR_LETTERS } from '@cuberoot/shared/timer/color-subsets';
import { statsUrl } from './stats-base';

export async function loadRecentScrambles(): Promise<RecentScramblesJson | null> {
  const response = await fetch(statsUrl('/stats/scramble/recent_scrambles.json'), { cache: 'no-cache' });
  return response.ok ? response.json() : null;
}

export async function loadScrambleDistribution(): Promise<DistributionJson | null> {
  const response = await fetch(statsUrl('/stats/scramble/distribution.json') + '?v=20260614opt');
  return response.ok ? response.json() : null;
}

function validHighlights(data: RecentScramblesHome): boolean {
  return data?.version === 1 && typeof data.export_date === 'string'
    && Array.isArray(data.items) && data.items.length <= 2
    && data.items.every(item =>
      typeof item?.id === 'string' && typeof item.scramble === 'string' && item.scramble.trim()
      && typeof item.optimal === 'boolean' && typeof item.subsetKey === 'string'
      && (item.color === '' || TIMER_COLOR_LETTERS.includes(item.color))
      && typeof item.metric === 'string' && typeof item.uiVariant === 'string'
      && Number.isInteger(item.step) && item.step >= 0 && Number.isFinite(item.p) && item.p > 0 && item.p <= 1
      && typeof item.meta?.ci === 'string' && typeof item.meta.cn === 'string'
      && typeof item.meta.cd === 'string' && typeof item.meta.r === 'string'
      && typeof item.meta.e === 'string' && typeof item.meta.g === 'string' && Number.isInteger(item.meta.n)
      && (item.meta.countryIso2 === undefined || (
        typeof item.meta.countryIso2 === 'string' && /^[a-z]{2}$/i.test(item.meta.countryIso2)
      )));
}

async function loadHighlights(): Promise<RecentScramblesHome | null> {
  try {
    const response = await fetch(statsUrl('/stats/scramble/recent_scrambles_home.json'), {
      cache: 'no-cache', signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      const data: RecentScramblesHome = await response.json();
      if (validHighlights(data)) return data;
    }
  } catch { /* Older snapshots can still serve the full browser. */ }
  const [data, dist] = await Promise.all([loadRecentScrambles(), loadScrambleDistribution()]);
  return data && dist ? recentScramblesHome(data, dist) : null;
}

// Pinned content can move the widget just after its first response. Reuse that
// public snapshot across remounts, and let failures retry on the next visit.
const HIGHLIGHT_TTL_MS = 60_000;
let latest: { data: RecentScramblesHome; expires: number } | undefined;
let pending: Promise<RecentScramblesHome | null> | undefined;
export function loadRecentScrambleHighlights() {
  if (latest && latest.expires > Date.now()) return Promise.resolve(latest.data);
  return pending ??= loadHighlights().then(data => {
    if (data) latest = { data, expires: Date.now() + HIGHLIGHT_TTL_MS };
    return data;
  }).catch(() => null).finally(() => { pending = undefined; });
}
