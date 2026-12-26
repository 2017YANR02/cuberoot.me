import { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import type { SupportedLanguage } from './copy';

const PUBLIC_COMP_VIEWS = new Set(['result', 'podium', 'info', 'schedule', 'psych']);
const PUBLIC_WCA_EVENTS = new Set<string>(WCA_EVENT_ORDER);
const PUBLIC_COMP_DETAIL_PATH = /^\/(?:en|zh)\/wca\/comp\/[A-Za-z0-9_-]+\/?$/;
const PUBLIC_ROOT_PATH = /^\/(?:en|zh)(?:\/wca\/comp)?\/?$/;

/**
 * Enter the existing website locale tree explicitly inside an embedded surface.
 * A bare English URL negotiates against cookies/Accept-Language; cross-site
 * WebViews cannot rely on accepting the website's SameSite=Lax language cookie.
 * This only chooses the initial product-page entry, never rewrites navigation
 * reported by the website (which can also point into non-localized tool assets).
 * Public/share URLs keep the website's canonical bare-English shape.
 */
export function installedWebEntryUrl(href: string, language: SupportedLanguage): string {
  const url = new URL(href);
  const rest = url.pathname.replace(/^\/(en|zh)(?=\/|$)/, '');
  url.pathname = `/${language}${rest === '/' ? '' : rest}`;
  url.searchParams.delete('lang');
  return url.href;
}

function hasSafeCompetitionDetailQuery(params: URLSearchParams): boolean {
  const seen = new Set<string>();
  for (const [key, value] of params.entries()) {
    if (seen.has(key)) return false;
    seen.add(key);
    if (key === 'view') {
      if (!PUBLIC_COMP_VIEWS.has(value)) return false;
    } else if (key === 'event') {
      if (!PUBLIC_WCA_EVENTS.has(value)) return false;
    } else if (key === 'round') {
      if (!/^[1-9]\d?$/.test(value)) return false;
    } else {
      return false;
    }
  }
  return true;
}

/** Only the external browser may use the other production line. Never send
 * app credentials, preview links or private navigation state to another origin. */
export function publicRecoveryUrl(href: string): string {
  const url = new URL(href);
  if (url.origin !== 'https://cuberoot.me' || url.hash || url.username || url.password) return href;
  if (PUBLIC_ROOT_PATH.test(url.pathname)) {
    if (url.search) return href;
    return new URL(url.pathname, 'https://next.cuberoot.me').href;
  }
  if (PUBLIC_COMP_DETAIL_PATH.test(url.pathname) && hasSafeCompetitionDetailQuery(url.searchParams)) {
    const recovered = new URL(url.pathname, 'https://next.cuberoot.me');
    recovered.search = url.search;
    return recovered.href;
  }
  return href;
}
