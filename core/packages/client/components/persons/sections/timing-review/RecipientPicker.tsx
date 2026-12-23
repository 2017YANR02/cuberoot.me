'use client';

import { useEffect, useRef, useState } from 'react';
import type { ShareRecipient } from '@cuberoot/shared/timing-review';
import { ClearButton } from '@/components/ClearButton';
import SearchInput from '@/components/SearchInput';
import { UserIdLabel } from '@/components/UserIdLabel';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { displayCuberName } from '@/lib/cuber-name-display';
import { searchRecipients } from './review';

function Identity({ user }: { user: ShareRecipient }) {
  const zh = useLang() === 'zh';
  const name = displayCuberName(user.name, zh);
  const wcaName = displayCuberName(user.wcaName ?? '', zh);
  return <span className="trv-identity">
    {(name || wcaName) && <b>{name || wcaName}</b>}
    {name && wcaName && name !== wcaName && <span>{wcaName}</span>}
    <UserIdLabel userId={user.uid} full />
    {user.wcaId && <span>{user.wcaId}</span>}
  </span>;
}

export default function RecipientPicker({ value, onChange, disabled }: {
  value: ShareRecipient | null; onChange: (user: ShareRecipient | null) => void; disabled: boolean;
}) {
  const t = useT();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<ShareRecipient[] | 'error' | null>(null);
  const picker = useRef<HTMLDivElement>(null);
  const query = text.trim();
  useEffect(() => {
    if (!query || !open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchRecipients(query, controller.signal).then(users => {
        if (!controller.signal.aborted) setResults(users);
      }).catch(() => { if (!controller.signal.aborted) setResults('error'); });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, open]);

  function choose(user: ShareRecipient | null) {
    setOpen(false);
    setText('');
    setResults(null);
    onChange(user);
    if (!user) requestAnimationFrame(() => picker.current?.querySelector('input')?.focus());
  }
  function move(direction: number) {
    const items = Array.from(picker.current?.querySelectorAll<HTMLButtonElement>('.trv-recipient-option') ?? []);
    if (!items.length) return;
    const index = items.findIndex(item => item === document.activeElement);
    const next = index < 0 ? direction > 0 ? 0 : items.length - 1 : index + direction;
    if (next < 0) picker.current?.querySelector('input')?.focus();
    else items[next % items.length].focus();
  }

  return <div className="trv-recipient" ref={picker}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => {
      if (event.nativeEvent.isComposing || event.keyCode === 229 || value) return;
      if (event.key === 'Escape' && open && query) {
        event.preventDefault();
        event.stopPropagation();
        picker.current?.querySelector('input')?.focus();
        setOpen(false);
      }
      if (query && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault();
        setOpen(true);
        move(event.key === 'ArrowDown' ? 1 : -1);
      }
    }}>
    {value ? <div className="trv-recipient-picked">
      <Identity user={value} />
      <ClearButton variant="standalone" disabled={disabled} ariaLabel={t('重新选择', 'Choose another account')} onClick={() => choose(null)} />
    </div> : <>
      {/* allow-manual-search: Enter selects the sole live search result. */}
      <SearchInput value={text} disabled={disabled} withSearchIcon maxLength={80}
        placeholder={t('搜索昵称、姓名、CubeRoot ID 或 WCA ID', 'Search nickname, name, CubeRoot ID or WCA ID')}
        onFocus={() => setOpen(true)}
        onChange={next => {
          if (next.trim() !== query) setResults(null);
          setText(next);
          setOpen(true);
        }}
        onKeyDown={event => {
          if (event.key === 'Enter' && open && Array.isArray(results) && results.length === 1) {
            event.preventDefault();
            choose(results[0]);
          }
        }} />
    </>}
    {open && query && <div className="trv-recipient-options" role="group" aria-label={t('搜索结果', 'Search results')}>
      {results === null ? <small role="status">{t('搜索中…', 'Searching…')}</small>
        : results === 'error' ? <small role="alert">{t('搜索失败，请重试', 'Search failed. Try again.')}</small>
        : !results.length ? <small role="status">{t('未找到匹配的账号', 'No matching accounts')}</small>
        : results.map(user => <button type="button" className="trv-recipient-option" key={user.uid} onMouseDown={e => e.preventDefault()}
            onClick={() => choose(user)}><Identity user={user} /></button>)}
    </div>}
  </div>;
}
