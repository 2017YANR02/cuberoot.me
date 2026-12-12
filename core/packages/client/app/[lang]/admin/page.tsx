'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import { parseAsInteger, parseAsStringEnum, useQueryState } from 'nuqs';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { getRolePreview, loginHref, useIsAdmin, useAuthUser } from '@/lib/auth-store';
import { useLang } from '@/i18n/tr';
import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import { authHeaders } from '@/lib/admin-api';
import { apiUrl } from '@/lib/api-base';
import { sessionFetch, getWebAccessTokenBeforeAbort } from '@/lib/session-fetch';
import { getWebSessionMarker } from '@/lib/web-session';
import AdminSectionNavigation from './AdminSectionNavigation';
import { reportDevDashboardHeight, useDevDashboardFrame } from '@/lib/dev-dashboard-frame';
import ContentBusinessHub from './ContentBusinessHub';
import Dashboard from './Dashboard';
import { loadTeamWorkHours } from './load-team-work-hours';
import UsersManagement from './users/UsersManagement';
import DiskManagement from './disk/DiskManagement';
import WorkResources from './WorkResources';
import AssistantMonitoring from './AssistantMonitoring';
import { ADMIN_SECTIONS, ADMIN_SECTION_LABELS, SYSTEM_VIEWS, SYSTEM_VIEW_LABELS } from './sections';
import './admin.css';

type WorkbenchHoursBridge = {
  postMessage: (result: {
    request: string; state: string; rows?: Awaited<ReturnType<typeof loadTeamWorkHours>>; cacheSession?: string;
  }) => void;
};

function workbenchHoursBridge() {
  if (typeof window === 'undefined' || window.top !== window) return undefined;
  return (window as Window & { webkit?: { messageHandlers?: { workbenchHours?: WorkbenchHoursBridge } } })
    .webkit?.messageHandlers?.workbenchHours;
}

const subscribeBridge = () => () => {};
function WorkbenchHours({ days, request, access, account }: {
  days: number; request: string; access: 'guest' | 'denied' | 'admin'; account?: number | string;
}) {
  useEffect(() => {
    const bridge = workbenchHoursBridge();
    if (!bridge) return;
    const marker = getWebSessionMarker();
    const controller = new AbortController();
    const { signal } = controller;
    if (access === 'guest' && marker && !getRolePreview()) {
      void getWebAccessTokenBeforeAbort(marker, AbortSignal.any([signal, AbortSignal.timeout(12000)])).catch(() => {
        if (!signal.aborted) bridge.postMessage({ request, state: getWebSessionMarker() ? 'unavailable' : 'guest' });
      });
      return () => controller.abort();
    }
    if (access !== 'admin') {
      bridge.postMessage({ request, state: access });
      return;
    }
    void loadTeamWorkHours(days, signal).then(rows => {
      if (!signal.aborted) bridge.postMessage({
        request, state: 'ready', rows,
        ...(marker && marker === getWebSessionMarker() && !getRolePreview() ? { cacheSession: marker } : {}),
      });
    }).catch(() => {
      if (!signal.aborted) bridge.postMessage({ request, state: 'unavailable' });
    });
    return () => controller.abort();
  }, [days, request, access, account]);
  return null;
}

export default function AdminPage() {
  const t = useT();
  const router = useRouter();
  const user = useAuthUser();
  const isAdmin = useIsAdmin();
  const lang = useLang();
  const explicitEnglish = useExplicitEnglishPath();
  const framed = useDevDashboardFrame();
  const [mounted, setMounted] = useState(false);
  const [workbenchDays] = useQueryState('workbenchHours', parseAsInteger);
  const [workbenchRequest] = useQueryState('workbenchRequest');
  const nativeBridge = useSyncExternalStore(subscribeBridge, () => !!workbenchHoursBridge(), () => false);
  const workbenchMode = nativeBridge && workbenchDays !== null && [7, 30, 90].includes(workbenchDays) && workbenchRequest;
  const [section] = useQueryState('section', parseAsStringEnum([...ADMIN_SECTIONS]).withDefault('overview'));
  const [view] = useQueryState('view', parseAsStringEnum([...SYSTEM_VIEWS]).withDefault('tools'));
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (mounted && !user && !framed && !workbenchMode) router.replace(loginHref());
  }, [mounted, user, router, framed, workbenchMode]);

  useEffect(() => {
    if (!mounted || !user || isAdmin || framed || workbenchMode || section !== 'overview') return;
    const controller = new AbortController();
    void sessionFetch(apiUrl('/v1/workspace/member-request'), {
      headers: authHeaders(false), cache: 'no-store', signal: controller.signal,
    }).then(async response => {
      if (!response.ok) return;
      const membership = await response.json();
      if (membership.status === 'enabled' && !controller.signal.aborted) {
        const prefix = lang === 'zh' ? '/zh' : explicitEnglish ? '/en' : '';
        router.replace(prefix + '/admin/team?section=hub');
      }
    }).catch(() => { /* The employee workspace link remains available for retry. */ });
    return () => controller.abort();
  }, [mounted, user, isAdmin, framed, workbenchMode, section, lang, explicitEnglish, router]);

  useEffect(() => {
    if (!framed || !mounted) return;
    const panel = document.querySelector('main.admin-hub');
    if (!panel) return;
    const announceSize = () => reportDevDashboardHeight(Math.ceil(panel.getBoundingClientRect().height));
    const observer = new ResizeObserver(announceSize);
    observer.observe(panel); announceSize();
    return () => observer.disconnect();
  }, [framed, mounted, user, isAdmin, section]);
  if (workbenchMode && workbenchDays !== null) {
    return mounted ? <WorkbenchHours days={workbenchDays} request={workbenchMode} account={user?.uid ?? user?.wcaId}
      access={!user ? 'guest' : isAdmin ? 'admin' : 'denied'} /> : null;
  }
  if (framed && mounted && !user) return <main className="admin-hub dev-frame-guest">
    <p>{t('登录管理员账号即可查看运营总览。','Sign in as an administrator to view the operations overview.')}</p>
    <a href={loginHref()} onClick={() => reportDevDashboardHeight(650)}>{t('登录 CubeRoot','Sign in to CubeRoot')}</a>
  </main>;
  if (!mounted || !user) return <main className="admin-hub" />;
  if (!isAdmin) {
    return (
      <main className="admin-hub">
        <h1>{t('管理后台', 'Administration')}</h1>
        <p className="admin-hub__status">{t('只有管理员可以进入此页面。', 'Only administrators can access this page.')}</p>
        <AppLink className="admin-hub__account-link" href="/admin/team?section=hub" prefetch={false}>{t('进入控制台', 'Open console')}</AppLink>
        <AppLink className="admin-hub__account-link" href="/account" prefetch={false}>{t('前往账号页', 'Go to account')}</AppLink>
      </main>
    );
  }

  if (section === 'system' && view === 'workspace') return <WorkResources />;
  if (section === 'system' && view === 'tax') return <WorkResources initialTab="tax" />;
  if (section === 'system' && view === 'monitoring') {
    return <main className="admin-hub admin-hub--dashboard">
      <AdminSectionNavigation group="analytics" active="ai" />
      <div className="admin-section-body"><AssistantMonitoring /></div>
    </main>;
  }
  if (section === 'users') return <UsersManagement />;
  if (section === 'system' && view === 'tools') return <DiskManagement />;

  return (
    <main className={`admin-hub admin-hub--dashboard${framed ? ' dev-frame-home' : ''}`}>
      <header className="admin-hub__heading">
        <h1>{section === 'system' ? t(...SYSTEM_VIEW_LABELS[view]) : t(...ADMIN_SECTION_LABELS[section])}</h1>
      </header>
      {section === 'overview' && <>
        {!framed && <AppLink className="admin-hub__account-link" href="/admin/team?section=hub" prefetch={false}>{t('控制台', 'Console')}</AppLink>}
        <Dashboard />
      </>}
      {(section === 'content' || section === 'commerce') && <ContentBusinessHub />}
    </main>
  );
}
