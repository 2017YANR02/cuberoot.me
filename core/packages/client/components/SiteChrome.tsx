'use client';

import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { isConfirmedMiniProgramWebView, miniProgramTab } from '@/lib/miniprogram-bridge';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';

import { useDevDashboardFrame, useEmployeeWorkspaceDesktop } from '@/lib/dev-dashboard-frame';
import { isContractReaderPath } from '@/lib/contract-reader-route';

const subscribe = () => () => {};

/** Suppress global overlays on dedicated reading and embedded player surfaces. */
export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const videoFrame = useSyncExternalStore(subscribe,
    () => window.parent !== window && window.name === 'cuberoot-timer-video-review', () => false);
  const devDashboard = useDevDashboardFrame();
  const employeeDesktop = useEmployeeWorkspaceDesktop();
  const devCommunication = useSyncExternalStore(subscribe, () => {
    if (window.name === 'cuberoot-dev-window') return true;
    if (!/^\/(?:en\/|zh\/)?admin\/team\/?$/.test(window.location.pathname)) return false;
    const query = new URLSearchParams(window.location.search);
    return query.get('section') === 'communication' && query.get('devApp') === '1';
  }, () => false);
  return employeeDesktop || devDashboard || devCommunication || videoFrame || isContractReaderPath(pathname) || /^\/(?:en\/|zh\/)?sim\/embed\/?$/.test(pathname ?? '') ? null : children;
}

const MiniProgramSearch = dynamic(() => import('./MiniProgramSearch'));

export function MiniProgramTabSearch() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const tab = miniProgramTab();
    if (window.parent !== window || (tab !== 'timer' && tab !== 'tools')) return;
    let active = true;
    void isConfirmedMiniProgramWebView().then(confirmed => {
      if (active) setVisible(confirmed);
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  return visible ? <MiniProgramSearch key={pathname} /> : null;
}
