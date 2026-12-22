'use client';
import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import type { TimingReview } from '@cuberoot/shared/timing-review';
import { label, ReviewError, save } from './review';

export default function FrameSession({ person, row, close, details, saved }: {
  person: string; row: TimingReview; close: () => void; details: () => void; saved: (r: TimingReview) => void;
}) {
  const t = useT();
  const lang = useLang();
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const callbacks = useRef({ saved, details, close });
  useEffect(() => { callbacks.current = { saved, details, close }; });
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const controller = new AbortController();
    let saving = false;
    async function receive(event: MessageEvent) {
      const source = frame.current?.contentWindow;
      if (!source || event.source !== source || event.origin !== location.origin || saving) return;
      const data = event.data;
      if (data?.type === 'review-details') return callbacks.current.details();
      if (data?.type !== 'review-frames' || !(data.first instanceof Blob) || !(data.last instanceof Blob)
        || data.first.type !== 'image/png' || data.last.type !== 'image/png') return;
      saving = true;
      setBusy(true);
      setError('');
      try {
        const { start, end, fps, seconds, method } = data;
        const next = await save(person, { ...row, start, end, fps, seconds, method }, [
          new File([data.first], 'start-' + start + '.png', { type: 'image/png' }),
          new File([data.last], 'stop-' + end + '.png', { type: 'image/png' }),
        ], controller.signal);
        if (!controller.signal.aborted) callbacks.current.saved(next);
      } catch (e) {
        if (controller.signal.aborted) return;
        saving = false;
        setBusy(false);
        setError(e instanceof ReviewError && e.status === 409 ? t('记录已变更，请重新打开', 'Review changed. Reopen it.')
          : e instanceof ReviewError && e.status === 413 ? t('请先为两张截图留出附件位置', 'Make room for two screenshots first')
          : t('保存失败，标记仍在，可以重试', 'Save failed. Your marks are intact. Try again.'));
        source.postMessage({ type: 'review-retry' }, location.origin);
      }
    }
    window.addEventListener('message', receive);
    return () => {
      controller.abort();
      window.removeEventListener('message', receive);
      el.close();
    };
  }, [person, row, t]);
  return <dialog className="trv-session" ref={dialog} onCancel={e => { e.preventDefault(); if (!busy) close(); }}
    aria-label={t('私密数帧', 'Private frame review')}>
    <iframe title={t('数帧', 'Framecount')} ref={frame} src={'/' + lang + '/frame-count'} referrerPolicy="no-referrer"
      data-web-session="site" data-review-label={person + '  ' + label(row)}
      data-review-time={row.seconds ?? (row.value > 0 && !['333fm', '333mbf', '333mbo'].includes(row.eventId) ? (row.value / 100).toFixed(2) : '')} />
    {error && <button type="button" role="alert" className="trv-session-error" onClick={() => setError('')}>{error} ×</button>}
    <button type="button" className="btn-secondary trv-return" onClick={close} disabled={busy}>
      {t('返回成绩', 'Back to results')}</button>
  </dialog>;
}
