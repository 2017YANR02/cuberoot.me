'use client';

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '@app-foundation/icons/lucide';
import { SearchInput } from '@/components/SearchInput';
import { VariantSelect } from '@/components/VariantSelect';
import { tr } from '@/i18n/tr';

type MetricFilter = {
  label: string;
  options: number[];
  value: number | 'all';
  onChange: (value: number | 'all') => void;
};

export function EssentialCaseFilters({ isZh, query, onQuery, filters, count, onResetPage }: {
  isZh: boolean;
  query: string;
  onQuery: (query: string) => void;
  filters: MetricFilter[];
  count: number;
  onResetPage: () => void;
}) {
  return (
    <div className="ess-cases-controls">
      <SearchInput className="ess-search" value={query}
        onChange={value => { onQuery(value); onResetPage(); }}
        placeholder={tr({ zh: '搜公式 / 序号', en: 'Search alg / index' })}
        spellCheck={false} autoCapitalize="off" />
      {filters.map(filter => (
        <label className="ess-filter" key={filter.label}>
          <span>{filter.label}</span>
          <VariantSelect className="native-select" isZh={isZh} value={String(filter.value)}
            options={['all', ...filter.options.map(String)]}
            label={value => value === 'all' ? tr({ zh: '全部', en: 'All' }) : value}
            onChange={value => {
              filter.onChange(value === 'all' ? 'all' : Number(value));
              onResetPage();
            }} />
        </label>
      ))}
      <span className="ess-cases-count">
        {tr({ zh: '{n} 个状态', en: '{n} states' }).replace('{n}', count.toLocaleString())}
      </span>
    </div>
  );
}

export function EssentialCasePager({ page, pageCount, onChange }: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  const last = pageCount - 1;
  return (
    <div className="ess-pager">
      <button type="button" className="btn-secondary solve-action" disabled={page === 0}
        aria-label={tr({ zh: '首页', en: 'First page' })} onClick={() => onChange(0)}><ChevronsLeft size={16} /></button>
      <button type="button" className="btn-secondary solve-action" disabled={page === 0}
        aria-label={tr({ zh: '上一页', en: 'Previous page' })} onClick={() => onChange(page - 1)}><ChevronLeft size={16} /></button>
      <span className="ess-pager-info">
        {tr({ zh: '第 {a} / {b} 页', en: 'Page {a} / {b}' }).replace('{a}', String(page + 1)).replace('{b}', String(pageCount))}
      </span>
      <button type="button" className="btn-secondary solve-action" disabled={page === last}
        aria-label={tr({ zh: '下一页', en: 'Next page' })} onClick={() => onChange(page + 1)}><ChevronRight size={16} /></button>
      <button type="button" className="btn-secondary solve-action" disabled={page === last}
        aria-label={tr({ zh: '末页', en: 'Last page' })} onClick={() => onChange(last)}><ChevronsRight size={16} /></button>
    </div>
  );
}
