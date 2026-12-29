'use client';

import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { isConfirmedMiniProgramWebView, miniProgramTab } from '@/lib/miniprogram-bridge';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';

import { useDevDashboardFrame, useEmployeeWorkspaceDesktop } from '@/lib/dev-dashboard-frame';
import { MOBILE_PRACTICE_SHEET } from '@cuberoot/shared/mobile-embed';
import { isInstalledWebsiteSurface } from '@/lib/installed-content';
import { isContractReaderPath } from '@/lib/contract-reader-route';

const subscribe = () => () => {};

/** Suppress global overlays on dedicated reading and embedded player surfaces. */
export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const videoFrame = useSyncExternalStore(subscribe,
    () => window.parent !== window && window.name === 'cuberoot-timer-video-review', () => false);
  const devDashboard = useDevDashboardFrame();
  const employeeDesktop = useEmployeeWorkspaceDesktop();
  const devWindow = useSyncExternalStore(subscribe, () => window.name === 'cuberoot-dev-window', () => false);
  const staffPage = /^\/(?:en\/|zh\/)?admin\/(?:team|team-room|share-pages)(?:\/|$)/.test(pathname ?? '');
  return staffPage || employeeDesktop || devDashboard || devWindow || videoFrame || isContractReaderPath(pathname) || /^\/(?:en\/|zh\/)?sim\/embed\/?$/.test(pathname ?? '') ? null : children;
}

const MobileEmbedBridge = dynamic(() => import('./MobileEmbedBridge'));

// Installed surfaces and the single-use PDF frame need native messaging.
// The bridge requests host initialization after registering its listeners.
export function InstalledFrameBridge() {
  const installed = useSyncExternalStore(subscribe,
    () => isInstalledWebsiteSurface() || (window.parent !== window && window.name === MOBILE_PRACTICE_SHEET),
    () => false);
  return installed ? <MobileEmbedBridge /> : null;
}

const MiniProgramSearch = dynamic(() => import('./MiniProgramSearch'));

export function MiniProgramTabSearch() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const tab = miniProgramTab();
    if (window.parent !== window || tab !== 'tools' || document.documentElement.hasAttribute('data-miniprogram-assistant-tab')) return;
    let active = true;
    void isConfirmedMiniProgramWebView().then(confirmed => {
      if (active) setVisible(confirmed);
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  return visible ? <MiniProgramSearch key={pathname} /> : null;
}
