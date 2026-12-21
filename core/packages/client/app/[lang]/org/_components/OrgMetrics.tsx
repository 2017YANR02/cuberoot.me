'use client';

import type { ReactNode } from 'react';
import { CalendarCheck, ChartNoAxesColumn, Clock3, Package } from '@app-foundation/icons/lucide';
import type { TeachingOperationsOverview } from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import './OrgDashboard.css';

export function OrgMetrics({ items }: { items: Array<{
  href: string; icon: typeof Package; label: string; value?: ReactNode; hint?: string;
}> }) {
  return <div className="org-home-metrics">
    {items.map(({ label, icon: Symbol, value, href, hint }) => (
      <AppLink key={label} href={href} title={hint}>
        <span><Symbol size={18} aria-hidden />{label}</span>
        <strong>{value ?? '—'}</strong>
      </AppLink>
    ))}
  </div>;
}

export function OperationsMetrics({ root, overview }: { root: string; overview: TeachingOperationsOverview }) {
  const t = useT();
  return <OrgMetrics items={[
    { href: `${root}/packages`, icon: Package, label: t('有效课包', 'Active packages'), value: overview.packages.active },
    { href: `${root}/operations#package-status`, icon: Clock3, label: t('即将到期', 'Expiring soon'), value: overview.packages.expiringSoon },
    { href: `${root}/operations#package-status`, icon: ChartNoAxesColumn, label: t('余量较低', 'Low balance'), value: overview.packages.lowBalance },
    { href: `${root}/operations#session-status`, icon: CalendarCheck, label: t('近 30 天完课', 'Completed in 30 days'), value: overview.sessions.completed },
  ]} />;
}
