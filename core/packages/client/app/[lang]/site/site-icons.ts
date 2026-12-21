import { SITE_ICON_ATLAS } from './data/site-icon-atlas';
import { siteIconLookupKeys } from './site-icon-key';

export { SITE_ICON_ATLAS } from './data/site-icon-atlas';
export { primarySiteIconKey, siteIconLookupKeys } from './site-icon-key';

export const SITE_ICON_CACHE_STORAGE_PREFIX = 'cuberoot.site-icon.v3:';

const MISSING_ICON_KEYS = new Set<string>(SITE_ICON_ATLAS.missing);

export type ResolvedSiteIcon =
  | {
      readonly kind: 'sprite';
      readonly spriteUrl: string;
      readonly slot: number;
      readonly col: number;
      readonly row: number;
      readonly cols: number;
      readonly rows: number;
    }
  | { readonly kind: 'letter' }
  | { readonly kind: 'probe'; readonly sources: readonly string[] };

/**
 * Resolves a site URL against the pre-built self-hosted icon sprite atlas.
 *
 * - Known sites with verified favicons resolve synchronously to sprite coordinates
 *   (zero per-site network requests, zero third-party latency).
 * - Known sites confirmed to have no real favicon resolve synchronously to `letter`
 *   so they render LetterAvatar immediately with zero network traffic.
 * - Newly added unindexed domains fall back to a safe direct `/favicon.ico` probe
 *   only (never Google S2 or DuckDuckGo, which return default placeholder globes
 *   and are slow/blocked for users in China).
 */
export function resolveSiteIcon(url: string): ResolvedSiteIcon {
  const keys = siteIconLookupKeys(url);
  if (keys.length === 0) return { kind: 'letter' };

  for (const key of keys) {
    const slot = SITE_ICON_ATLAS.icons[key];
    if (slot !== undefined) {
      const { cols, rows, spriteUrl } = SITE_ICON_ATLAS;
      return {
        kind: 'sprite',
        spriteUrl,
        slot,
        col: slot % cols,
        row: Math.floor(slot / cols),
        cols,
        rows,
      };
    }
  }

  for (const key of keys) {
    if (MISSING_ICON_KEYS.has(key)) return { kind: 'letter' };
  }

  try {
    const parsed = new URL(url);
    return {
      kind: 'probe',
      sources: [new URL('/favicon.ico', parsed).href],
    };
  } catch {
    return { kind: 'letter' };
  }
}

export function siteIconSources(url: string): string[] {
  const resolved = resolveSiteIcon(url);
  return resolved.kind === 'probe' ? [...resolved.sources] : [];
}
