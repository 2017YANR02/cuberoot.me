'use client';

import { useId, useRef, useState } from 'react';
import { useT } from '@/hooks/useT';
import c from './controls.module.css';

// Lists are immutable. A storage event, a new solve or a revised decision
// replaces the list and invalidates a confirmation for the previous one.
export default function ClearPractice({ records, label, message, clear, confirmLabel, alternate }: {
  records: readonly unknown[]; label: string; message: string; clear: () => void;
  confirmLabel?: string;
  alternate?: { label: string; clear: () => void };
}) {
  const t = useT();
  const id = useId();
  const [requested, request] = useState<readonly unknown[] | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  function cancel() {
    request(null);
    requestAnimationFrame(() => button.current?.focus({ preventScroll: true }));
  }
  if (records !== requested) return <button className={c.danger} ref={button} type="button"
    onClick={() => request(records)}>{label}</button>;
  return <div className={c.actions} role="group" aria-labelledby={id} onKeyDown={e => {
    if (e.key === 'Escape') { e.stopPropagation(); cancel(); }
  }}>
    <span id={id} className={c.hint}>{message}</span>
    <button type="button" className={c.quiet} autoFocus onClick={cancel}>{t('取消', 'Cancel')}</button>
    {[{ label: confirmLabel ?? t('确认清空', 'Clear history'), clear }, alternate].map(action =>
      action && <button key={action.label} type="button" className={c.danger} onClick={e => {
        if (e.detail > 1) return;
        request(null);
        action.clear();
      }}>{action.label}</button>)}
  </div>;
}
