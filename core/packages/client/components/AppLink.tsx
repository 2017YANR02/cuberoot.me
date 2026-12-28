'use client';
import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import { useDouyinToolSurface } from '@/lib/douyin-content';
import { douyinContentAvailable } from '@cuberoot/shared/douyin-content';
import NextLink from 'next/link';
import { isToolsHomePath, restoreInstalledToolsHome } from '@/lib/installed-tools-home';
import { useParams } from 'next/navigation';
import { useContext, useRef, useSyncExternalStore, type ComponentProps } from 'react';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import { platformNavigationHref, platformPathname } from '@/lib/platform-navigation';
import { useTrainingHref } from '@/lib/training-host';
import { currentEntryHref, entryNavigationHref, navigateIsolatedToolDocument, type EntryNavigationMode } from '@/lib/entry-navigation';
import { LinkPendingIndicator } from '@/components/StartupStatus';
import { isInstalledCommunityHref, installedWebsiteSurface, isInstalledWebsiteSurface, useInstalledCommunityDisabled } from '@/lib/installed-content';

type Props = ComponentProps<typeof NextLink> & { navigation?: EntryNavigationMode; loadingOverlay?: boolean };

// Internal absolute paths that must NOT get a /zh prefix: route handlers, API,
// auth/OAuth, static asset trees, SEO files. Match prefix + boundary.
const NO_PREFIX = /^\/(v1|api|auth|callback\.html|stats|tools|cubing-chunks|cubeopt|analyze-worker|_next|sitemap\.xml|robots\.txt|sw\.js)(\/|$|\?|#)/;

// A browsing context's installed frame identity is fixed for its lifetime.
// Keep the canonical server/first hydration render identical, then read it.
const subscribeInstalledSurface = () => () => undefined;
const serverInstalledSurface = () => false;
function isInstalledProductHref(href: string): boolean {
  if (!href.startsWith('/') || href.startsWith('//') || href.startsWith('/\\')) return false;
  const pathname = href.split(/[?#]/, 1)[0].replace(/^\/(en|zh)(?=\/|$)/, '') || '/';
  return !NO_PREFIX.test(pathname)
    && !/^\/(assets|icons|images|fonts)(\/|$)/.test(pathname)
    && !/\.[^/]+$/.test(pathname);
}

// Pattern B: English lives at the BARE path; Chinese is prefixed (/zh). On a
// bare (English) page useParams().lang is 'en' (the page renders via the /en
// tree behind a proxy rewrite), so English links stay bare; on Chinese pages we
// re-prefix with /zh. Any stray /en or /zh already in the href is normalized
// away first.
export default function AppLink({ href, navigation = 'push', prefetch = false, loadingOverlay, ...props }: Props) {
  const explicitEnglish = useExplicitEnglishPath();
  const params = useParams();
  const platform = useContext(PlatformNavigationContext);
  const clickedHref = useRef('');
  const trainingHref = useTrainingHref();
  const douyin = useDouyinToolSurface();
  const installed = useSyncExternalStore(subscribeInstalledSurface, isInstalledWebsiteSurface, serverInstalledSurface);
  const lang = params?.lang;
  const prefix = lang === 'zh' || !lang && typeof href === 'string' && /^\/zh(?:\/|$)/.test(href) ? '/zh' : '';
  let h = href;
  if (
    typeof href === 'string' &&
    href.startsWith('/') && // internal absolute
    !href.startsWith('//') && // not protocol-relative external
    !NO_PREFIX.test(href) &&
    (!installed || isInstalledProductHref(href))
  ) {
    const bare = href.replace(/^\/(en|zh)(?=\/|$)/, '') || '/';
    h = prefix ? `${prefix}${bare === '/' ? '' : bare}` : bare;
  }
  if (typeof h === 'string') h = entryNavigationHref(trainingHref(platform && navigation === 'push' ? platformNavigationHref(h) : h), '');
  // Explicit website URLs and embedded pages must retain their language across requests.
  // Apply after navigation cleanup, which can canonicalize an old /en URL.
  if ((installed || explicitEnglish) && (lang === 'en' || lang === 'zh') && typeof h === 'string' && isInstalledProductHref(h)) {
    const pathname = h.split(/[?#]/, 1)[0];
    const bare = pathname.replace(/^\/(en|zh)(?=\/|$)/, '') || '/';
    h = `/${lang}${bare === '/' ? '' : bare}${h.slice(pathname.length)}`;
  }
  const contentHref = typeof h === 'string' ? h : String(h.pathname ?? '/');
  const communityDisabled = useInstalledCommunityDisabled(isInstalledCommunityHref(contentHref));
  if (communityDisabled || (douyin && !douyinContentAvailable(contentHref))) return null;
  // The Platform layout owns its local loading state. Internal links should
  // not replace the persistent workspace chrome with the site-wide overlay.
  const targetPath = typeof h === 'string' ? platformPathname(h) : '';
  const showLoadingOverlay = loadingOverlay ?? !(platform && (targetPath === '/platform' || targetPath.startsWith('/platform/')));
  const toolsHome = installed && typeof h === 'string' && isToolsHomePath(h) && installedWebsiteSurface() === 'tools';
  return <NextLink href={h} prefetch={toolsHome || prefetch} data-entry-navigation={navigation} {...props}
    replace={props.replace ?? (toolsHome && navigation === 'return')}
    onClick={(event) => {
      props.onClick?.(event);
      clickedHref.current = event.currentTarget.getAttribute('href') ?? '';
    }}
    onNavigate={(event) => {
      let cancelled = false;
      props.onNavigate?.({ preventDefault: () => { cancelled = true; event.preventDefault(); } });
      if (cancelled) return;
      if (restoreInstalledToolsHome(clickedHref.current)) { event.preventDefault(); return; }
      const target = currentEntryHref(clickedHref.current, props.replace && navigation === 'push' ? 'replace' : navigation);
      if (navigateIsolatedToolDocument(target, props.replace)) event.preventDefault();
    }}>
    {props.children}
    {/* allow-nested-link: LinkPendingIndicator only subscribes to pending state and returns null, never an anchor. */}
    {showLoadingOverlay && <LinkPendingIndicator />}
  </NextLink>;
}
