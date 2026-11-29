'use client';

// Ported from packages/client-vite/src/pages/wca_stats/Paginator.tsx.
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';

type Props = {
  page: number;
  totalPages: number;
  isZh?: boolean;
  className?: string;
  onPageChange: (p: number) => void;
} & (
  | { size: number; pageSizeOptions: number[]; onSizeChange: (s: number) => void }
  | { size?: never; pageSizeOptions?: never; onSizeChange?: never }
);

export default function Paginator({
  page, totalPages, size, pageSizeOptions,
  className = 'wse-pagination', onPageChange, onSizeChange,
}: Props) {
  const [draft, setDraft] = useState(String(page));
  useEffect(() => { setDraft(String(page)); }, [page]);

  const commit = () => {
    const n = parseInt(draft, 10);
    if (!Number.isFinite(n)) { setDraft(String(page)); return; }
    const clamped = Math.max(1, Math.min(totalPages, n));
    if (clamped !== page) onPageChange(clamped);
    else setDraft(String(page));
  };

  return (
    <nav className={className} aria-label={tr({ zh: '分页', en: 'Pagination' })}>
      <button type="button" className="wse-page-btn" aria-label={tr({ zh: '上一页', en: 'Previous page' })} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        <ChevronLeft size={14} />
      </button>
      <span className="paginator-text">
        {tr({ zh: '第', en: 'Page' })}{' '}
        <input
          type="number"
          className="paginator-input"
          value={draft}
          min={1}
          max={totalPages}
          onChange={e => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={e => { if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur(); }}
          aria-label={tr({ zh: '页码', en: 'Page number'
        })}
        />
        {' / ' + totalPages}
      </span>
      <button type="button" className="wse-page-btn" aria-label={tr({ zh: '下一页', en: 'Next page' })} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        <ChevronRight size={14} />
      </button>
      {pageSizeOptions && <select aria-label={tr({ zh: '每页条数', en: 'Entries per page' })} className="wse-page-select" value={size} onChange={e => onSizeChange(parseInt(e.target.value, 10))}>
        {pageSizeOptions.map(s => <option key={s} value={s}>{s}/{tr({ zh: '页', en: 'pg'
        })}</option>)}
      </select>}
    </nav>
  );
}
