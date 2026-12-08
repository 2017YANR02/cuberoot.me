import type { ReactElement } from 'react';
import { restoreFrameHistoryEntry } from './entry-navigation';
import { getAuthUser } from './auth-store';
import { installedWebsiteSurface } from './installed-content';

type FrameNavigation = {
  currentEntry: { index: number; key: string } | null;
  entries(): { key: string; url: string | null; sameDocument: boolean; index: number }[];
  traverseTo(key: string): { committed: Promise<unknown>; finished: Promise<unknown> };
};

function homeLocale(url: URL): 'en' | 'zh' | null {
  if (url.search || url.hash) return null;
  if (/^\/zh\/?$/.test(url.pathname)) return 'zh';
  return /^\/(?:en\/?)?$/.test(url.pathname) ? 'en' : null;
}

interface ToolsHomeVisit {
  href: string;
  state: object;
  owner: string;
  page: ReactElement;
}
let lastHome: ToolsHomeVisit | null = null;
let returningHome: ToolsHomeVisit | null = null;

function owner(): string {
  const user = getAuthUser();
  return user ? JSON.stringify([user.uid, user.wcaId, user.isAdmin]) : 'guest';
}

export function rememberInstalledToolsHome(page: ReactElement): void {
  if (installedWebsiteSurface() !== 'tools' || !homeLocale(new URL(location.href))) return;
  const state: unknown = window.history.state;
  if (state && typeof state === 'object') lastHome = { href: location.href, state, owner: owner(), page };
}

// Render the real landing component from the last visit while Next restores its
// route. The App never owns a copy of the cards or a screenshot of the page.
export function restoredToolsHomePage(pathname: string | null): ReactElement | null {
  if (!returningHome || !pathname || !isToolsHomePath(pathname)
    || location.href !== returningHome.href || returningHome.owner !== owner()) return null;
  return returningHome.page;
}

export function leaveRestoredToolsHome() {
  returningHome = null;
}

/** Only restore an actual visit in this tools document and locale. */
export function restoreInstalledToolsHome(href: string): boolean {
  if (installedWebsiteSurface() !== 'tools') return false;
  const target = new URL(href, location.href);
  const locale = homeLocale(target);
  if (!locale || target.origin !== location.origin || homeLocale(new URL(location.href)) === locale) return false;
  if (window.CSS?.supports('-webkit-touch-callout', 'none')) {
    if (!lastHome || lastHome.owner !== owner() || homeLocale(new URL(lastHome.href)) !== locale) return false;
    try {
      returningHome = lastHome;
      restoreFrameHistoryEntry(new URL(lastHome.href).pathname, lastHome.state);
      return true;
    } catch { returningHome = null; return false; }
  }
  const navigation = (window as Window & { navigation?: FrameNavigation }).navigation;
  const current = navigation?.currentEntry;
  if (!navigation || !current) return false;
  const previous = navigation.entries().slice(0, current.index).reverse().find(entry => {
    if (!entry.sameDocument || !entry.url) return false;
    const url = new URL(entry.url);
    return url.origin === target.origin && homeLocale(url) === locale;
  });
  if (!previous) return false;
  try {
    returningHome = lastHome?.href === previous.url && lastHome.owner === owner() ? lastHome : null;
    const traversal = navigation.traverseTo(previous.key);
    void traversal.finished?.catch(() => {});
    if (!traversal.committed) { returningHome = null; return false; }
    void traversal.committed.catch(error => {
      // A newer navigation wins. If the entry was evicted, follow the original link.
      if (error?.name !== 'AbortError' && navigation.currentEntry?.key === current.key) location.assign(target.href);
    });
    return true;
  } catch { returningHome = null; return false; }
}

export function isToolsHomePath(href: string): boolean {
  return /^\/(?:en\/?|zh\/?)?$/.test(href);
}
