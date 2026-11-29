'use client';

import DevTopbar from '../../_shared/DevTopbar';
import Link from '@/components/AppLink';
import { usePathname } from 'next/navigation';
import { tr } from '@/i18n/tr';

const TABS = [
  { path: '/dev/architecture',           zh: '概览',    en: 'Overview' },
  { path: '/dev/architecture/flow',      zh: '请求',    en: 'Requests' },
  { path: '/dev/architecture/log',       zh: '日志',    en: 'Log' },
] as const;

export default function ArchNav() {
  const pathname = usePathname();
  // strip /zh or /en prefix
  const base = pathname.replace(/^\/(zh|en)(?=\/)/, '');

  const isActive = (tabPath: string) => {
    if (tabPath === '/dev/architecture') return base === '/dev/architecture';
    return base.startsWith(tabPath);
  };

  return (
    <div className="arch-nav">
      <DevTopbar fallback={base === "/dev/architecture" ? "/dev" : "/dev/architecture"}>
        <nav className="arch-nav-tabs" aria-label={tr({ zh: "架构页面", en: "Architecture pages" })}>
          {TABS.map((tab) => (
            <Link
              key={tab.path}
              href={tab.path}
              prefetch={false}
              aria-current={isActive(tab.path) ? "page" : undefined}
              className={`arch-nav-tab${isActive(tab.path) ? ' active' : ''}`}
            >
              {tr(tab)}
            </Link>
          ))}
        </nav>
      </DevTopbar>
    </div>
  );
}
