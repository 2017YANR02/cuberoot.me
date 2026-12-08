'use client';

import type { ReactNode } from 'react';
import { ArrowRight } from '@app-foundation/icons/lucide';
import { T, type Msg } from '@/i18n/tr';

export default function CourseOverview({ heading, introduction, items, select, actions }: {
  heading: Msg;
  introduction?: Msg;
  items: readonly { id: string; title: Msg; note: Msg; diagram: ReactNode }[];
  select: (id: string) => void;
  actions?: ReactNode;
}) {
  return <div className="four-reduction-reading four-reduction-overview">
    <div className="four-reduction-intro">
      <h2><T {...heading} /></h2>
      {introduction && <p><T {...introduction} /></p>}
    </div>
    <ol className="four-reduction-overview-grid" role="list">
      {items.map(({ id, diagram, note, title }) => <li key={id}>
        <button className="four-reduction-button" type="button" data-site-surface="panel" onClick={() => select(id)}>
          <div className="four-reduction-overview-cube">{diagram}</div>
          <span className="four-reduction-overview-copy">
            <strong><T {...title} /><ArrowRight size={16} aria-hidden="true" /></strong>
            <span><T {...note} /></span>
          </span>
        </button>
      </li>)}
    </ol>
    {actions && <div className="four-reduction-overview-actions">{actions}</div>}
  </div>;
}
