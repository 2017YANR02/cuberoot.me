'use client';

import { useContext, useState, useSyncExternalStore } from 'react';
import { BookOpen, Building2, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, GraduationCap, RefreshCw, ShieldCheck } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import SettingsDialog from '@/components/SettingsDialog';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useT } from '@/hooks/useT';
import { readEntryNavigationAncestor, subscribeEntryNavigation } from '@/lib/entry-navigation';
import { platformNavigationState } from '@/lib/platform-navigation';
import { PlatformEntryRolesContext } from '@/lib/platform-navigation-context';

type Space = 'learning' | 'instructor' | 'organization' | 'admin';

// Return only to learning and discovery destinations in this tab's sanitized trail.
// Never re-open checkout, an application, a shared code, or an editing workspace.
const learningPages = new Set([
  'home', 'courses', 'course-detail', 'teachers', 'teacher-detail', 'events', 'event-detail',
  'account-courses', 'progress', 'account-badges', 'skills', 'account-notes', 'account-favorites',
  'paths', 'path-detail', 'news', 'news-detail', 'leaderboard',
]);
function learningSource() {
  return readEntryNavigationAncestor(href => {
    try {
      const { definition } = platformNavigationState(href);
      return !!definition && learningPages.has(definition.id);
    } catch { return false; } // Ignore malformed legacy history entries.
  });
}
const noSource = () => null;

function focusCurrentSpace(panel: HTMLDivElement | null) {
  if (!panel) return;
  const frame = requestAnimationFrame(() => {
    const active = panel.querySelector<HTMLElement>('[aria-current]') ?? panel.querySelector('a');
    active?.focus({ preventScroll: true });
  });
  return () => cancelAnimationFrame(frame);
}

export function PlatformRoleSwitch({ current, admin }: { current: Space; admin: boolean }) {
  const t = useT();
  const { instructor, organization, checking, retry } = useContext(PlatformEntryRolesContext);
  const learningHref = useSyncExternalStore(subscribeEntryNavigation, current === 'learning' ? noSource : learningSource, noSource);
  const mobile = useIsMobile(760);
  const [open, setOpen] = useState(false);
  const destinations = [
    { id: 'learning', label: t('学习中心', 'Learning center'), href: learningHref ?? '/platform', icon: BookOpen, allowed: true },
    { id: 'instructor', label: t('讲师工作台', 'Instructor studio'), href: '/platform/instructor', icon: GraduationCap, allowed: instructor === 'active' },
    { id: 'organization', label: t('机构工作台', 'Organization workspace'), href: '/platform/org', icon: Building2, allowed: organization },
    { id: 'admin', label: t('平台管理', 'Platform admin'), href: '/platform/admin', icon: ShieldCheck, allowed: admin },
  ];
  const label = destinations.find(item => item.id === current)!.label;
  const spaces = destinations.filter(item => item.allowed);
  const failed = instructor === 'failed' || (organization === undefined && !checking);
  const menuLabel = t('切换工作台', 'Switch workspace');
  const retryLabel = t('重新查询可用工作台', 'Retry checking workspaces');
  if (spaces.length === 1) {
    const verifying = (current === 'instructor' && instructor === 'checking')
      || (current === 'organization' && checking && organization === undefined);
    return <span className="platform-space-name">
      {current === 'learning' || verifying ? label :
        <AppLink href={spaces[0].href} prefetch={false} navigation={learningHref ? 'return' : 'push'}>
          <ChevronLeft size={16} aria-hidden />{spaces[0].label}
        </AppLink>}
      {failed && <button type="button" className="platform-space-retry" aria-label={retryLabel} onClick={retry}>
        <RefreshCw size={15} aria-hidden />
      </button>}
    </span>;
  }
  const MenuChevron = open ? ChevronUp : ChevronDown;
  const trigger = <><span>{label}</span><MenuChevron size={15} aria-hidden /></>;
  const panel = (close: () => void) => <div className="platform-account-content platform-workspace-links platform-space-list" ref={focusCurrentSpace}>
    {spaces.map(({ id, label: name, href, icon: Icon }) => {
      const selected = id === current;
      return <AppLink key={id} aria-current={selected ? 'true' : undefined} href={href}
        navigation={id === 'learning' && learningHref ? 'return' : 'push'} prefetch={false}
        onNavigate={event => {
          if (selected) event.preventDefault();
          close();
        }}>
        <Icon size={18} aria-hidden /><span>{name}</span>
        {selected ? <Check size={16} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
      </AppLink>;
    })}
    {failed && <button className="platform-workspace-retry" type="button" onClick={retry}><RefreshCw size={16} aria-hidden />{retryLabel}</button>}
  </div>;
  if (mobile) return <>
    <button type="button" className="platform-role-trigger" aria-label={menuLabel + ' (' + label + ')'}
      aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>{trigger}</button>
    {open && <SettingsDialog label={menuLabel} heading panelClassName="platform-space-dialog" onClose={() => setOpen(false)}>
      {panel}
    </SettingsDialog>}
  </>;
  return <CompactSelect className="platform-role-switch" label={trigger} ariaLabel={menuLabel}
    valueText={label} unstyledTrigger align="start" open={open} onOpenChange={setOpen}
    triggerClassName="platform-role-trigger" popupClassName="platform-account-menu"
    items={[]} onChange={() => {}} panelContent={close => <>
      <strong className="platform-space-title">{menuLabel}</strong>
      {panel(close)}
    </>} />;
}
