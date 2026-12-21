import type { ReactNode } from 'react';
import AppLink from '@/components/AppLink';

export function PlatformCatalogCard({ href, title, heading: Heading = 'h3', cover, labels, byline, footer, badge, instructor }: {
  href: string;
  title: string;
  heading?: 'h2' | 'h3';
  cover: ReactNode;
  labels?: ReactNode;
  byline?: ReactNode;
  footer?: ReactNode;
  badge?: ReactNode;
  instructor?: 'directory' | 'featured';
}) {
  return <article className={`platform-course-card${instructor ? ' platform-catalog-instructor' : ''}`} data-site-surface={instructor === 'directory' ? 'panel' : undefined}>
    {cover}
    <div className="platform-course-card-body">
      <div className="platform-course-card-title">
        <Heading><AppLink className="platform-course-card-link" href={href} prefetch={false}>{title}</AppLink></Heading>
        {badge}
      </div>
      <div className="platform-catalog-card-labels">{labels}</div>
      {!instructor && <div className="platform-catalog-card-byline">{byline}</div>}
      <div className="platform-catalog-card-footer">{footer}</div>
    </div>
  </article>;
}
