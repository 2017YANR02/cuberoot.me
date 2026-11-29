import type { ReactNode } from 'react';
import BackHome from '@/components/BackHome';
import HeaderToggles from '@/components/HeaderToggles';
import PageBackLink from '@/components/PageBackLink';

export default function DevTopbar({ fallback = '/dev', home = false, standalone = false, children }: {
  fallback?: string;
  home?: boolean;
  standalone?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={standalone ? "dev-topbar dev-topbar-standalone" : "dev-topbar"}>
      {home ? <BackHome /> : <PageBackLink fallback={fallback} />}
      {children}
      <HeaderToggles />
    </div>
  );
}
