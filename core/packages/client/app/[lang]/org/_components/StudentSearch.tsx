'use client';

import SearchInput from '@/components/SearchInput';
import { useT } from '@/hooks/useT';

export function StudentSearch({ value, onChange }: { value: string; onChange: (query: string) => void }) {
  const t = useT();
  return (
    // allow-manual-search: onChange runs a live search. Enter only prevents accidental form submission.
    <SearchInput className="org-field-wide" type="search" withSearchIcon maxLength={120}
      ariaLabel={t('搜索学员', 'Search students')} placeholder={t('搜索姓名或外部编号', 'Name or external reference')}
      value={value} debounceMs={300} onChange={onChange}
      onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
  );
}
