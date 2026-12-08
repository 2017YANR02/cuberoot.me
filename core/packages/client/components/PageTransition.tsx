'use client';

import type {} from 'react/canary';
import { useLayoutEffect, useRef, useSyncExternalStore, ViewTransition, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { installedWebsiteSurface } from '@/lib/installed-content';
import { isToolsHomePath, leaveRestoredToolsHome, restoredToolsHomePage } from '@/lib/installed-tools-home';
import './page-transition.css';

const subscribe = () => () => {};
const toolsFrame = () => installedWebsiteSurface() === 'tools';

export function pageTransitionSection(pathname: string | null): string {
  const path = (pathname ?? '/').replace(/^\/(?:zh|en)(?=\/|$)/, '');
  // Forum reading transitions include entering/leaving a thread and changing threads.
  // Query-only changes (filter, sorting, reply pagination) keep the same identity.
  if (/^\/forum\/t\/\d+\/?$/.test(path)) return path.replace(/\/$/, '');
  return path.split('/')[1] || 'home';
}

/** Product sections and forum threads share the site's single exit/enter animation.
 * Other same-section detail transitions keep their existing owners. */
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const section = pageTransitionSection(pathname);
  // The App owns the navigation animation. A constant key keeps the website's
  // shared layouts mounted during a return and avoids an outgoing page snapshot.
  const firstSection = useRef(section);
  const installedTools = useSyncExternalStore(subscribe, toolsFrame, () => false);
  useLayoutEffect(() => {
    if (installedTools && pathname && !isToolsHomePath(pathname)) leaveRestoredToolsHome();
  }, [installedTools, pathname]);
  const home = installedTools ? restoredToolsHomePage(pathname) : null;
  return <ViewTransition
    key={installedTools ? firstSection.current : section}
    default="none"
    enter={installedTools ? 'none' : 'site-page-enter'}
    exit={installedTools ? 'none' : 'site-page-exit'}
  >
    {home ?? children}
  </ViewTransition>;
}
