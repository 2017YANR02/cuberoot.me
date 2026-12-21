'use client';

import { useEffect, useRef, useState } from 'react';
import { Timer } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { inputTime } from '../inputTime';
import c from '../controls.module.css';
import s from './Compare.module.css';

// Only the focused button handles keys. Typing a time or using other site
// controls must never start the clock or silently commit a result.
export default function Measure({ hasValue, onChange, onBusy }: {
  hasValue: boolean;
  onChange: (ms: number) => void;
  onBusy: (value: boolean) => void;
}) {
  const t = useT();
  const [phase, setPhase] = useState<'idle' | 'held' | 'running' | 'cancelled'>('idle');
  const start = useRef<number | null>(null);
  const held = useRef<number | string | null>(null);
  const busy = phase === 'held' || phase === 'running';

  function cancel() {
    held.current = null;
    start.current = null;
    setPhase('cancelled');
    onBusy(false);
  }
  useEffect(() => {
    if (!busy) return;
    const interrupt = () => {
      start.current = null;
      held.current = null;
      setPhase('cancelled');
      onBusy(false);
    };
    const hide = () => { if (document.hidden) interrupt(); };
    window.addEventListener('blur', interrupt);
    window.addEventListener('pagehide', interrupt);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('blur', interrupt);
      window.removeEventListener('pagehide', interrupt);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [busy, onBusy]);

  function press(id: number | string, timeStamp: number) {
    if (document.hidden || held.current !== null) return;
    if (start.current !== null) {
      const ms = Math.max(1, Math.round(inputTime(timeStamp) - start.current));
      start.current = null;
      setPhase('idle');
      onBusy(false);
      onChange(ms);
      return;
    }
    held.current = id;
    setPhase('held');
    onBusy(true);
  }
  function release(id: number | string, timeStamp: number) {
    if (held.current !== id || document.hidden) return;
    held.current = null;
    start.current = inputTime(timeStamp);
    setPhase('running');
  }

  return <div className={s.measure}>
    <button className={s.pad} type="button" data-phase={phase}
      onBlur={() => { if (start.current !== null || held.current !== null) cancel(); }}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary) return;
        // WebKit's compatibility mousedown otherwise blurs the button just
        // after we focus it, cancelling the hold before pointerup.
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        press(event.pointerId, event.timeStamp);
      }}
      onPointerUp={event => release(event.pointerId, event.timeStamp)}
      onPointerCancel={cancel}
      onContextMenu={event => event.preventDefault()}
      onKeyDown={event => {
        if (event.key === 'Escape') { if (busy) cancel(); return; }
        if (event.code !== 'Space' && event.key !== 'Enter') return;
        event.preventDefault();
        if (!event.repeat) press(event.code || event.key, event.timeStamp);
      }}
      onKeyUp={event => {
        if (event.code !== 'Space' && event.key !== 'Enter') return;
        event.preventDefault();
        release(event.code || event.key, event.timeStamp);
      }}
      onClick={event => { if (event.detail === 0) { press('key', event.timeStamp); release('key', event.timeStamp); } }}>
      <Timer size={20} aria-hidden />
      {phase === 'running' ? t('计时中，按下停止', 'Timing, press to stop')
        : phase === 'held' ? t('松开开始', 'Release to start')
        : hasValue ? t('按住重新计时', 'Hold to retime')
        : t('按住准备，松开计时', 'Hold to prepare, release to start')}
    </button>
    {busy && <button type="button" className={c.plain} onClick={cancel}>{t('取消计时', 'Cancel timing')}</button>}
    {phase === 'cancelled' && <span role="status" className={c.hint}>{t('计时已取消，未录入。', 'Cancelled. No time recorded.')}</span>}
  </div>;
}
