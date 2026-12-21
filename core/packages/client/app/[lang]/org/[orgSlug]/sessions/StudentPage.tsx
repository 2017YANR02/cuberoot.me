'use client';

import { useState } from 'react';
import SearchInput from '@/components/SearchInput';
import { useT } from '@/hooks/useT';

export const STUDENT_PAGE_SIZE = 20;

export function useStudentPage() {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  return {
    query,
    term: query.trim().toLowerCase(),
    search(text: string) { setQuery(text); setPage(1); },
    setPage,
    number: (count: number) => Math.min(page, Math.max(1, Math.ceil(count / STUDENT_PAGE_SIZE))),
  };
}

export function StudentPage({ state, total, placeholder }: {
  state: ReturnType<typeof useStudentPage>; total: number; placeholder: string;
}) {
  const t = useT();
  const page = state.number(total);
  const last = Math.ceil(total / STUDENT_PAGE_SIZE);
  return <div className="lesson-student-pages">
    {/* allow-manual-search: onChange filters locally while typing. Enter only prevents submitting the lesson form. */}
    <SearchInput type="search" withSearchIcon value={state.query} onChange={state.search} maxLength={160}
      onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} placeholder={placeholder} />
    {last > 1 ? <div className="org-row-action">
      <button type="button" className="btn-secondary" disabled={page === 1} onClick={() => state.setPage(page - 1)}>{t('上一页', 'Previous')}</button>
      <span aria-live="polite">{page} / {last}</span>
      <button type="button" className="btn-secondary" disabled={page === last} onClick={() => state.setPage(page + 1)}>{t('下一页', 'Next')}</button>
    </div> : <span className="org-help" role="status">{t(`共 ${total} 人`, `${total} student${total === 1 ? '' : 's'}`)}</span>}
  </div>;
}

export function StudentSelect({ items, label, value, onChange }: {
  items: { id: string; name: string }[]; label: string; value: string; onChange: (value: string) => void;
}) {
  const t = useT();
  const state = useStudentPage();
  const large = items.length > STUDENT_PAGE_SIZE;
  const matches = large ? items.filter(item => item.name.toLowerCase().includes(state.term)) : items;
  const offset = (state.number(matches.length) - 1) * STUDENT_PAGE_SIZE;
  const options = matches.slice(offset, offset + STUDENT_PAGE_SIZE);
  // Keep the current recipient visible until the user explicitly chooses another.
  const current = items.find(item => item.id === value);
  if (current && !options.includes(current)) options.unshift(current);
  return <>
    {large && <div className="org-field-wide">
      <StudentPage state={state} total={matches.length} placeholder={t('搜索学员姓名', 'Search students by name')} />
    </div>}
    <label>
      <span>{label}</span>
      <select className="org-form-control" value={value} onChange={event => onChange(event.target.value)}>
        {options.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
  </>;
}
