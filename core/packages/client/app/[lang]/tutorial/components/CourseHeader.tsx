'use client';

import type { ReactNode } from 'react';
import { ArrowLeft } from '@app-foundation/icons/lucide';
import PageBackLink from '@/components/PageBackLink';
import { Tooltip } from '@/components/Tooltip';
import { tr } from '@/i18n/tr';
import './course-header.css';

export default function CourseHeader({ title, catalogHref, backAction, action }: {
  title: ReactNode;
  catalogHref?: string;
  backAction?: { label: string; onClick: () => void };
  action?: ReactNode;
}) {
  const label = backAction?.label ?? tr({ zh: '返回教程选择', en: 'Back to tutorial selection' });
  return <header className="course-header" data-course-header>
    {backAction ? <Tooltip content={label}>{trigger =>
      <button {...trigger} type="button" className="back-home course-back-link" aria-label={label} onClick={backAction.onClick}>
        <ArrowLeft size={16} aria-hidden="true" />
      </button>
    }</Tooltip> : catalogHref && <Tooltip content={label}>{trigger =>
      <PageBackLink {...trigger} className="course-back-link" fallback={catalogHref} label={label}
        acceptEntry={entry => entry.replace(/^\/(?:en|zh)(?=\/)/, '') === catalogHref} />
    }</Tooltip>}
    <h1>{title}</h1>
    {action && <div className="course-header-action">{action}</div>}
  </header>;
}
