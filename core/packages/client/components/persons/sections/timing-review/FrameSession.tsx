'use client';
import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import type { TimingReview } from '@cuberoot/shared/timing-review';
import { type CompetitionName, label, ReviewError, save } from './review';

function isPng(value: unknown): value is Blob {
  return value instanceof Blob && value.type === 'image/png' && value.size > 0;
}

export default function FrameSession({ person, row, close, details, saved, competitionName }: {
  competitionName: CompetitionName; person: string; row: TimingReview; close: () => void; details: () => void; saved: (r: TimingReview) => void;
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
      if (data?.type !== 'review-frames') return;
      const { first, last, start, end, fps, seconds, method } = data;
      if (![first?.page, last?.page, first?.video, last?.video].every(isPng)
        || !Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start) {
        setError(t('截图不完整，请重新保存', 'Incomplete captures. Please try again.'));
        source.postMessage({ type: 'review-retry' }, location.origin);
        return;
      }
      saving = true;
      setBusy(true);
      setError('');
      try {
        const next = await save(person, { ...row, start, end, fps, seconds, method }, [
          new File([first.page], 'start-' + start + '.png', { type: 'image/png' }),
          new File([last.page], 'stop-' + end + '.png', { type: 'image/png' }),
          new File([first.video], 'video-start-' + start + '.png', { type: 'image/png' }),
          new File([last.video], 'video-stop-' + end + '.png', { type: 'image/png' }),
        ], controller.signal, { captureId: crypto.randomUUID() });
        if (!controller.signal.aborted) callbacks.current.saved(next);
      } catch (e) {
        if (controller.signal.aborted) return;
        saving = false;
        setBusy(false);
        setError(e instanceof ReviewError && e.status === 409 ? t('记录已变更，请重新打开', 'Review changed. Reopen it.')
          : e instanceof ReviewError && e.status === 413 ? t('请先为 4 张图片留出附件位置', 'Make room for four images first')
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
    aria-label={t('数帧', 'Frame count')}>
    <iframe title={t('数帧', 'Framecount')} ref={frame} src={'/' + lang + '/frame-count'} referrerPolicy="no-referrer"
      data-web-session="site" data-review-label={[person, label(row, competitionName), row.date].filter(Boolean).join('  ')}
      data-review-time={row.seconds ?? (row.value > 0 && !['333fm', '333mbf', '333mbo'].includes(row.eventId) ? (row.value / 100).toFixed(2) : '')} />
    {error && <button type="button" role="alert" className="trv-session-error" onClick={() => setError('')}>{error} ×</button>}
    <button type="button" className="btn-secondary trv-return" onClick={close} disabled={busy}>
      {t('返回成绩', 'Back to results')}</button>
  </dialog>;
}
