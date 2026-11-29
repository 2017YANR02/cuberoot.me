import type { ReactNode } from 'react';
import Image from 'next/image';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import AppLink from '@/components/AppLink';
import DevTopbar from './DevTopbar';
import './dev-directory.css';

export interface DevBrand {
  src: string;
  lightSurface?: boolean;
}

export function DevBrandMark({ brand, size = 36 }: { brand: DevBrand; size?: number }) {
  return <Image className="dev-directory-logo" data-light-surface={brand.lightSurface || undefined}
    src={brand.src} alt="" width={size} height={size} unoptimized />;
}

export function DevDirectory({ title, description, className, visual, children }: {
  title: string;
  description: string;
  className: string;
  visual?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className={`dev-directory dev-width ${className}`}>
      <DevTopbar />
      <header className="dev-directory-hero">
        <div>
          <h1 className="dev-page-title">{title}</h1>
          <p>{description}</p>
        </div>
        {visual && <div className="dev-directory-visual">{visual}</div>}
      </header>
      {children}
    </main>
  );
}

export function DevDirectoryGroup({ id, title, children }: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="dev-directory-group" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <ul className="dev-directory-grid">{children}</ul>
    </section>
  );
}

export function DevDirectoryEntry({ href, title, description, brand, icon: Icon, detail }: {
  href: string;
  title: string;
  description: string;
  brand?: DevBrand;
  icon?: LucideIcon;
  detail?: ReactNode;
}) {
  return (
    <li>
      <AppLink href={href} prefetch={false} className="dev-directory-entry" data-icon={Boolean(brand || Icon)}>
        {brand ? <DevBrandMark brand={brand} /> : Icon && <span className="dev-directory-symbol"><Icon size={21} aria-hidden="true" /></span>}
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
          {detail && <div className="dev-directory-detail">{detail}</div>}
        </div>
        <ArrowRight className="dev-directory-arrow" size={17} aria-hidden="true" />
      </AppLink>
    </li>
  );
}
