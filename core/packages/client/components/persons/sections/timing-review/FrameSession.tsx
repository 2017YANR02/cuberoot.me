'use client';
import { useNativeDialogBackdrop } from '@/hooks/useModalDismiss';
import { CUBING_TERMS } from '@cuberoot/shared/site-directory';
import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { isReviewCapture, REVIEW_ISSUES, type A6cPenalty, type TimingReview } from '@cuberoot/shared/timing-review';
import type { AttemptCompetition } from './AttemptHeading';
import { summarizeIssues } from './judging';
import { type CompetitionName, type ReviewImages, label, ReviewError, save } from './review';

function isCompressedImage(value: unknown): value is Blob {
  return value instanceof Blob && (value.type === 'image/webp' || value.type === 'image/jpeg') && value.size > 0;
}

function screenshot(image: Blob, name: string) {
  return new File([image], name + (image.type === 'image/webp' ? '.webp' : '.jpg'), { type: image.type });
}

export default function FrameSession({ imageCache, person, competition, row, close, saved, competitionName }: {
  imageCache: ReviewImages; competition?: AttemptCompetition; competitionName: CompetitionName; person: string; row: TimingReview; close: () => void; saved: (r: TimingReview) => void;
}) {
  const t = useT();
  const lang = useLang();
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const backdrop = useNativeDialogBackdrop(close, busy);
  const callbacks = useRef({ saved, close });
  useEffect(() => { callbacks.current = { saved, close }; });
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const controller = new AbortController();
    let saving = false;
    async function receive(event: MessageEvent) {
      const source = frame.current?.contentWindow;
      if (!source || event.source !== source || event.origin !== location.origin || saving) return;
      const data = event.data;
      if (data?.type === 'review-close') return callbacks.current.close();
      const mark = data?.type === 'review-clear' ? 'clear' : data?.type === 'review-unknown' ? 'inconclusive' : null;
      const notesOnly = data?.type === 'review-notes';
      if (!mark && !notesOnly && data?.type !== 'review-frames') return;
      const { first, last, start, end, fps, seconds, method } = data;
      const noFrames = mark === 'inconclusive' && start === null && end === null;
      if ((!mark && !notesOnly && ![first?.page, last?.page, first?.video, last?.video].every(isCompressedImage))
        || (!notesOnly && !noFrames && (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start))) {
        setError(t('请检查起表和拍表帧后重新保存', 'Check the start and stop frames and retry.'));
        source.postMessage({ type: 'review-retry' }, location.origin);
        return;
      }
      if (notesOnly) {
        const nextIssues = Array.isArray(data.issues)
          ? REVIEW_ISSUES.filter(issue => data.issues.includes(issue))
          : [];
        if (!nextIssues.length) {
          source.postMessage({ type: 'review-retry' }, location.origin);
          return;
        }
        const incomingA6c: A6cPenalty | undefined = data.a6cPenalty === '+2' || data.a6cPenalty === 'DNF'
          ? data.a6cPenalty
          : undefined;
        const nextA6c = nextIssues.includes('earlyStop') ? incomingA6c : undefined;
        const nextSummary = summarizeIssues({ date: row.date, issues: nextIssues, a6cPenalty: nextA6c });
        saving = true;
        setBusy(true);
        setError('');
        const attempt = new AbortController();
        const cancel = () => attempt.abort();
        controller.signal.addEventListener('abort', cancel, { once: true });
        const timer = window.setTimeout(cancel, 45_000);
        try {
          const next = await save(person, {
            ...row,
            state: 'suspected',
            issues: nextIssues,
            a6cPenalty: nextA6c,
            rules: nextSummary.rules,
            recommendation: nextSummary.recommendation,
          }, [], attempt.signal);
          if (!controller.signal.aborted) callbacks.current.saved(next);
        } catch (e) {
          if (controller.signal.aborted) return;
          saving = false;
          setBusy(false);
          setError(attempt.signal.aborted
            ? t('保存确认超时，请重新打开记录核实', 'Save confirmation timed out. Reopen the record to check.')
            : e instanceof ReviewError && e.status === 409 ? t('记录已变更，请重新打开', 'Review changed. Reopen it.')
            : t('保存失败，请重试', 'Save failed. Try again.'));
          source.postMessage({ type: 'review-retry' }, location.origin);
        } finally {
          window.clearTimeout(timer);
          controller.signal.removeEventListener('abort', cancel);
        }
        return;
      }
      const uploads = row.files.filter(f => !isReviewCapture(f));
      if (mark && data.confirmed !== true) {
        const changes = [
          noFrames && row.start != null && t('清除原帧号', 'Clear previous marks'),
          mark === 'clear' && uploads.length !== row.files.length && t('删除数帧截图', 'Delete frame captures'),
          (row.issues.length || row.rules || row.recommendation) && t('清除判罚', 'Clear penalties'),
          row.publication && t('取消公开我的信息和截图', 'Hide my info and screenshots'),
        ].filter(Boolean);
        if (changes.length) {
          source.postMessage({ type: 'review-retry', warning: changes.join(t('、', ', ')) + t('？', '?') }, location.origin);
          return;
        }
      }
      saving = true;
      setBusy(true);
      setError('');
      // Reset the inactivity deadline after each acknowledged chunk. A long
      // upload that is still progressing should not be interrupted.
      const attempt = new AbortController();
      const cancel = () => attempt.abort();
      controller.signal.addEventListener('abort', cancel, { once: true });
      let timer = window.setTimeout(cancel, 45_000);
      let committing = !!mark;
      try {
        const timed = noFrames ? { ...row, start, end, fps: null, seconds: null, method: undefined }
          : { ...row, start, end, fps, seconds, method };
        if (mark) {
          const next = await save(person, { ...timed, files: mark === 'clear' ? uploads : row.files, state: mark, issues: [],
            rules: '', recommendation: '', a6cPenalty: undefined }, [], attempt.signal,
            { publicationAction: row.publication ? { action: 'withdraw' } : undefined });
          if (!controller.signal.aborted) callbacks.current.saved(next);
          return;
        }
        // Replace previous generated clean frames in the same save. Keep page captures and user uploads.
        const files = row.files.filter(f => !(f.captureId && isReviewCapture(f) && f.name.startsWith('video-')));
        const nextIssues = Array.isArray(data.issues)
          ? REVIEW_ISSUES.filter(issue => data.issues.includes(issue))
          : row.issues;
        const incomingA6c: A6cPenalty | undefined = data.a6cPenalty === '+2' || data.a6cPenalty === 'DNF'
          ? data.a6cPenalty
          : Array.isArray(data.issues) ? undefined : row.a6cPenalty;
        const nextA6c = nextIssues.includes('earlyStop') ? incomingA6c : undefined;
        const nextSummary = summarizeIssues({ date: row.date, issues: nextIssues, a6cPenalty: nextA6c });
        const nextState = nextIssues.length
          ? 'suspected'
          : row.state === 'clear' || row.state === 'inconclusive' ? 'pending' : row.state;
        const next = await save(person, {
          ...timed,
          files,
          state: nextState,
          issues: nextIssues,
          a6cPenalty: nextA6c,
          rules: nextSummary.rules,
          recommendation: nextSummary.recommendation,
        }, [
          screenshot(first.page, 'start-' + start),
          screenshot(last.page, 'stop-' + end),
          screenshot(first.video, 'video-start-' + start),
          screenshot(last.video, 'video-stop-' + end),
        ], attempt.signal, {
          images: imageCache, captureId: crypto.randomUUID(),
          progress: percent => {
            window.clearTimeout(timer);
            timer = window.setTimeout(cancel, 45_000);
            committing = percent === 100;
            source.postMessage({ type: 'review-progress', percent }, location.origin);
          },
        });
        if (!controller.signal.aborted) callbacks.current.saved(next);
      } catch (e) {
        if (controller.signal.aborted) return;
        saving = false;
        setBusy(false);
        setError(attempt.signal.aborted ? (committing
          ? t('保存确认超时，请重新打开记录核实', 'Save confirmation timed out. Reopen the record to check.')
          : t('上传超时，帧号已保留，请重试', 'Upload timed out. Your marks are intact. Try again.'))
          : e instanceof ReviewError && e.status === 409 ? t('记录已变更，请重新打开', 'Review changed. Reopen it.')
          : e instanceof ReviewError && e.status === 413 ? t('请先为 4 张图片留出附件位置', 'Make room for four images first')
          : t('保存失败，标记仍在，可以重试', 'Save failed. Your marks are intact. Try again.'));
        source.postMessage({ type: 'review-retry' }, location.origin);
      } finally {
        window.clearTimeout(timer);
        controller.signal.removeEventListener('abort', cancel);
      }
    }
    window.addEventListener('message', receive);
    return () => {
      controller.abort();
      window.removeEventListener('message', receive);
      el.close();
    };
  }, [imageCache, person, row, t]);
  return <dialog className="trv-session" {...backdrop} ref={dialog} onCancel={e => { e.preventDefault(); if (!busy) close(); }}
    aria-label={t('数帧', 'Frame count')}>
    <iframe title={t(CUBING_TERMS.frameCount.zh, CUBING_TERMS.frameCount.en)} ref={frame} src={'/' + lang + '/frame-count'} referrerPolicy="no-referrer"
      data-web-session="site" data-review-label={[person, label(row, competitionName), row.date].filter(Boolean).join('  ')}
      data-review-attempt={JSON.stringify({
        row: {
          compId: row.compId,
          eventId: row.eventId,
          round: row.round,
          attempt: row.attempt,
          date: row.date,
          value: row.value,
        },
        competition: competition ? {
          name: competition.name,
          country_iso2: competition.country_iso2,
          start_date: competition.start_date,
        } : undefined,
      })}
      data-review-selection={JSON.stringify({ date: row.date, state: row.state, issues: row.issues, a6cPenalty: row.a6cPenalty })}
      data-review-time={row.seconds ?? (row.value > 0 && !['333fm', '333mbf', '333mbo'].includes(row.eventId) ? (row.value / 100).toFixed(2) : '')} />
    {error && <button type="button" role="alert" className="trv-session-error" onClick={() => setError('')}>{error} ×</button>}
  </dialog>;
}
