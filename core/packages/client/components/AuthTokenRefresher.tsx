'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Megaphone, Sparkles, UserCog, Laptop, Globe, Drama, Wrench, X } from '@app-foundation/icons/lucide';
import { ensureFreshToken, canTestRoles, getRolePreview, startRolePreview, endRolePreview, useAuthUser, hasAdminAccess, type TestRole } from '@/lib/auth-store';
import AppLink from './AppLink';
import { openPageNoticeEditor, pageKeyFromPathname } from '@/lib/page-notices-api';
import { useLiveUrlSuffix } from '@/hooks/useLiveUrlSuffix';
import { CompactSelect } from './CompactSelect';
import { useT } from '@/hooks/useT';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import { adminEnvironment } from '@/lib/admin-environment';
import LocalEnvironmentSwitch, { probeLocalReady, type LocalSwitchInitialPhase } from './LocalEnvironmentSwitch';
import AppearanceToggle from './AppearanceToggle';
import dynamic from 'next/dynamic';

const DevicePreviewDialog = dynamic(() => import('./DevicePreviewDialog'));
import './glass-material.css';

/**
 * Global session refresh and the superadmin's current-tab role-test controls.
 */
export default function AuthTokenRefresher() {
  // The restore already publishes the canonical user (including role changes).
  useEffect(() => { void ensureFreshToken(); }, []);
  return null;
}

export function AdminTools({ centerX = 0.5 }: { centerX?: number }) {
  const user = useAuthUser();
  const t = useT();
  const pathname = usePathname();
  const liveUrlSuffix = useLiveUrlSuffix();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [localDestination, setLocalDestination] = useState('');
  const [localSwitchInitialPhase, setLocalSwitchInitialPhase] = useState<LocalSwitchInitialPhase>('checking');
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [actionsWidth, setActionsWidth] = useState(0);
  const [toggleLeft, setToggleLeft] = useState(0);
  const actionsRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toolbarRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLAnchorElement>(null);
  const localReadyAtRef = useRef(0);
  const nativeNavTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelNativeNavFallback = useCallback(() => {
    if (nativeNavTimer.current) clearTimeout(nativeNavTimer.current);
    nativeNavTimer.current = null;
  }, []);
  useEffect(() => {
    window.addEventListener('pagehide', cancelNativeNavFallback);
    return () => {
      window.removeEventListener('pagehide', cancelNativeNavFallback);
      cancelNativeNavFallback();
    };
  }, [cancelNativeNavFallback]);
  const cancelCollapse = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);
  const collapse = () => { cancelCollapse(); setSettingsOpen(false); setExpanded(false); };
  // The settings window owns outside presses and Escape while it is open.
  usePopoverDismiss(expanded && !settingsOpen, reason => {
    // The role list is a body portal; let its own dismissal finish first.
    if (reason === 'outside' && document.querySelector('.admin-tools-role-popup')) return;
    collapse();
  }, toolbarRef, toggleRef);
  useEffect(() => {
    const actions = actionsRef.current;
    if (!actions) return;
    const measure = () => {
      setActionsWidth(actions.getBoundingClientRect().width);
      const toggle = toggleRef.current;
      if (toggle) {
        setToggleLeft(toggle.offsetLeft);
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(actions);
    measure();
    return () => observer.disconnect();
  }, [ready, user]);
  useEffect(() => {
    if (!expanded) return;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const target = event.target as Element;
      if (toolbarRef.current?.contains(target) || target.closest('.admin-tools-role-popup, .accent-color-menu')) {
        cancelCollapse();
        return;
      }
      if (closeTimer.current) return;
      closeTimer.current = setTimeout(() => {
        closeTimer.current = null;
        if (toolbarRef.current?.querySelector('[aria-haspopup="listbox"][aria-expanded="true"]')) return;
        // A mouse click leaves focus on the toggle; only keyboard focus keeps it open.
        if (toolbarRef.current?.querySelector(':focus-visible')) return;
        setExpanded(false);
      }, 200);
    };
    document.addEventListener('pointermove', onMove);
    return () => { document.removeEventListener('pointermove', onMove); cancelCollapse(); };
  }, [expanded, cancelCollapse]);
  // DeskPet owns both position axes, including intentional edge overflow.
  // Attached tools must not move its anchor when their bounds leave the viewport.
  useEffect(() => { setReady(true); }, []);
  const preview = ready ? getRolePreview() : null;
  const admin = ready && !!user && hasAdminAccess(user);
  const roleTesting = ready && (!!preview || (!!user && canTestRoles()));
  const environment = ready ? adminEnvironment(window.location.hostname, navigator) : null;
  const desktop = admin && environment?.localOrigin === 'http://localhost:3000';
  const canPreviewDevices = desktop && ready && /Mac|Win/i.test(navigator.platform);
  const local = environment?.current === 'local';
  const localOrigin = environment?.localOrigin ?? '';
  const canSwitchLocally = ready && !local && canPreviewDevices
    && ['cuberoot.me', 'www.cuberoot.me'].includes(window.location.hostname);
  // Pre-warm /api/local-ready on hover/expand so clicking "Switch to local" uses native <a href>
  // navigation directly when localhost:3000 is already up (instant, no modal or async redirect).
  useEffect(() => {
    if (!expanded || !canSwitchLocally || !localOrigin) return;
    const controller = new AbortController();
    void probeLocalReady(localOrigin, controller.signal).then(isReady => {
      if (controller.signal.aborted) return;
      localReadyAtRef.current = isReady ? Date.now() : 0;
    });
    return () => controller.abort();
  }, [expanded, canSwitchLocally, localOrigin]);
  if (!ready || !environment || (!admin && !roleTesting)) return null;
  const impersonatedName = preview?.role === 'impersonation'
    ? preview.user?.name || t('未命名用户', 'Unnamed user')
    : '';
  const testRole = preview?.role === 'impersonation' ? undefined
    : preview?.role === 'user-complete' ? 'user' : preview?.role;
  const deviceLabel = t('设备预览', 'Device preview');
  const environmentLabel = local ? t('切换到线上', 'Switch to live') : t('切换到本地', 'Switch to local');
  const environmentHref = (local ? 'https://cuberoot.me' : environment.localOrigin) + liveUrlSuffix;
  const surfaceWidth = Math.max(42, actionsWidth + 10);
  const items = [
    { value: 'superadmin' as const, label: t('超级管理员', 'Super administrator') },
    { value: 'admin' as const, label: t('管理员', 'Administrator') },
    { value: 'user' as const, label: t('普通用户', 'Regular user') },
    { value: 'member' as const, label: t('会员', 'Member') },
    { value: 'guest' as const, label: t('访客', 'Guest') },
  ];
  const run = async (role?: TestRole) => {
    setBusy(true); setError(false);
    try {
      if (role) {
        await startRolePreview(role);
      } else await endRolePreview();
    } catch { setError(true); }
    finally { setBusy(false); }
  };
  return <aside ref={toolbarRef} className="admin-tools" data-expanded={expanded} aria-label={t('管理工具', 'Admin tools')}
    onPointerEnter={event => {
      if (event.pointerType !== 'mouse') return;
      cancelCollapse();
      setExpanded(true);
    }}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)
        && !(event.relatedTarget as Element | null)?.closest?.('.admin-tools-role-popup, .accent-color-menu')) collapse();
    }}
    // Both glass shapes keep their layout size so the lens is not rebuilt on every animation frame.
    style={{ position: 'absolute', top: '100%', left: `${centerX * 100}%`, transform: 'translateX(-21px)', marginTop: 8, width: 42, pointerEvents: 'auto', color: 'var(--foreground)', display: 'flex', alignItems: 'center' }}>
    <style>{`
      .admin-tools{box-sizing:border-box;height:42px;}
      body:has(.admin-tools .appearance-menu) .accent-color-menu{z-index:100030;}
      .admin-tools-surface{position:absolute;top:0;height:42px;box-sizing:border-box;border-radius:24px;
        border:1px solid var(--glass-edge);background:var(--glass-popover-bg);
        backdrop-filter:var(--glass-filter);-webkit-backdrop-filter:var(--glass-filter);
        box-shadow:var(--glass-shadow);
        transform-origin:left center;
        transition:transform 300ms cubic-bezier(.22,1,.36,1),opacity 160ms ease;}
      .admin-tools-circle{left:0;width:42px;}
      .admin-tools[data-expanded="true"] .admin-tools-circle{opacity:0;pointer-events:none;}
      .admin-tools[data-expanded="false"] .admin-tools-capsule{opacity:0;pointer-events:none;}
      .admin-tools .compact-select-trigger{border:0;background:transparent;padding:6px;}
      .admin-tools .compact-select-trigger:hover{background:transparent;color:var(--accent);text-decoration:none;}
      .admin-tools .compact-select-arrow{display:none;}
      .admin-tool-action{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:29px;height:29px;flex-shrink:0;gap:6px;white-space:nowrap;
        border:0;background:transparent;color:inherit;font:inherit;text-decoration:none;padding:6px;cursor:pointer;}
      .admin-tool-action svg{width:17px;height:17px;}
      .admin-tool-action:hover{color:var(--accent);}
      .admin-tools-toggle{width:32px;height:32px;border-radius:50%;}

      .admin-tools-actions{position:absolute;display:flex;align-items:center;gap:8px;width:max-content;max-width:calc(100vw - 42px);min-width:0;}
      .admin-tools-group{display:contents;}
      .admin-tools-group > *{
        opacity:0;visibility:hidden;transform:translateX(8px);pointer-events:none;
        transition:opacity 140ms ease,transform 300ms cubic-bezier(.22,1,.36,1),visibility 0s 140ms;}
      .admin-tools[data-expanded="true"] .admin-tools-group > *{opacity:1;visibility:visible;transform:none;pointer-events:auto;
        transition:opacity 220ms ease 100ms,transform 420ms cubic-bezier(.22,1,.36,1),visibility 0s;}
      .admin-tools-actions .compact-select{min-width:0;width:fit-content;}
      .admin-tool-impersonation{display:inline-flex;align-items:center;gap:6px;max-width:min(240px,calc(100vw - 150px));
        color:var(--foreground);font-size:.78rem;white-space:nowrap;}
      .admin-tool-impersonation span{overflow:hidden;text-overflow:ellipsis;}
      @media(prefers-reduced-motion:reduce){.admin-tools-surface,.admin-tools-group > *{transition:none;}}
    `}</style>
    <span aria-hidden="true" className="admin-tools-surface admin-tools-circle" data-site-surface="popover" />
    <span aria-hidden="true" className="admin-tools-surface admin-tools-capsule" data-site-surface="popover"
      style={{ left: -toggleLeft, width: surfaceWidth,
        transform: expanded ? 'none' : `translateX(${toggleLeft}px) scaleX(${42 / surfaceWidth})` }} />
    <div ref={actionsRef} className="admin-tools-actions" style={{ left: 5 - toggleLeft }}>
    {admin && <div className="admin-tools-group" inert={!expanded}>
      {canPreviewDevices && <button type="button" className="admin-tool-action" aria-haspopup="dialog"
        title={deviceLabel} aria-label={deviceLabel} onClick={() => setDevicesOpen(true)}>
        <Wrench size={17} aria-hidden />
      </button>}
      <button type="button" className="admin-tool-action" onClick={() => openPageNoticeEditor('page_top')}
        title={t('添加本页通知', 'Add notice for this page')} aria-label={t('添加本页通知', 'Add notice for this page')}>
        <Megaphone size={17} aria-hidden />
      </button>
      {pageKeyFromPathname(pathname || '/') === '/' && <button type="button" className="admin-tool-action" onClick={() => openPageNoticeEditor('home_featured')}
        title={t('首页焦点', 'Homepage feature')} aria-label={t('首页焦点', 'Homepage feature')}>
        <Sparkles size={17} aria-hidden />
      </button>}
    </div>}
    <a ref={toggleRef} className="admin-tool-action admin-tools-toggle" href={environmentHref}
      aria-label={environmentLabel} title={environmentLabel} aria-expanded={expanded}
      onClick={event => {
        if (!expanded) { event.preventDefault(); cancelCollapse(); setExpanded(true); return; }
        if (canSwitchLocally && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          if (Date.now() - localReadyAtRef.current < 5_000) {
            const initialUrl = window.location.href;
            const targetHref = event.currentTarget.href;
            cancelNativeNavFallback();
            nativeNavTimer.current = setTimeout(() => {
              nativeNavTimer.current = null;
              if (window.location.href === initialUrl) {
                setLocalSwitchInitialPhase('opening');
                setLocalDestination(targetHref);
              }
            }, 400);
            return;
          }
          event.preventDefault();
          setLocalSwitchInitialPhase('checking');
          setLocalDestination(event.currentTarget.href);
        }
      }}>
      {local ? <Globe size={17} aria-hidden /> : <Laptop size={17} aria-hidden />}
    </a>
    <div className="admin-tools-group" inert={!expanded}>
      {admin && <AppearanceToggle triggerClassName="admin-tool-action" triggerLabel={t('设置', 'Settings')}
        open={expanded && settingsOpen} onOpenChange={setSettingsOpen} />}
      {admin && <AppLink href="/admin" className="admin-tool-action" prefetch={false}
        title={t('管理后台', 'Administration')} aria-label={t('管理后台', 'Administration')}>
        <UserCog size={13} aria-hidden />
      </AppLink>}
    {roleTesting && preview?.role === 'impersonation' ? <>
      <span className="admin-tool-impersonation" title={t('当前是只读查看会话', 'This is a read-only viewing session')}>
        <Drama size={17} aria-hidden />
        <span>{t(`正以 ${impersonatedName}（UID ${preview.user?.uid}）只读查看`, `Viewing as ${impersonatedName} (UID ${preview.user?.uid}), read-only`)}</span>
      </span>
      <button type="button" className="admin-tool-action" disabled={busy} onClick={() => void run()}
        title={t('结束查看', 'End viewing')} aria-label={t('结束查看', 'End viewing')}>
        <X size={17} aria-hidden />
      </button>
    </> : roleTesting &&
      <CompactSelect
        variant="plain"
        openOnHover
        dismissOnMouseLeave
        popupClassName="admin-tools-role-popup"
        label={testRole ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Drama size={17} aria-hidden />{items.find(item => item.value === testRole)?.label}</span> : <Drama size={17} aria-hidden />}
        ariaLabel={busy ? t('正在切换…', 'Switching…') : t('选择测试角色', 'Choose test role')}
        title={busy ? t('正在切换…', 'Switching…') : t('角色测试', 'Test role')}
        value={testRole ?? 'superadmin'}
        items={items.map(item => ({ ...item, disabled: busy }))}
        onChange={role => { if (role !== (testRole ?? 'superadmin')) void run(role === 'superadmin' ? undefined : role); }}
      />
    }
    {error && <span role="alert">{t('切换失败，请重试。', 'Switch failed. Please retry.')}</span>}
    </div>
    </div>
    {localDestination && <LocalEnvironmentSwitch
      href={localDestination}
      initialPhase={localSwitchInitialPhase}
      onClose={() => { setLocalDestination(''); setLocalSwitchInitialPhase('checking'); }}
    />}
    {canPreviewDevices && devicesOpen && <DevicePreviewDialog onClose={() => setDevicesOpen(false)} />}
  </aside>;
}
