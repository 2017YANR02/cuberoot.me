'use client';
import { useEffect, useRef, useState } from 'react';
import { REVIEW_ISSUES, REVIEW_STATES, type ReviewAttempt } from '@cuberoot/shared/timing-review';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { AttemptHeading, type AttemptCompetition } from '@/components/persons/sections/timing-review/AttemptHeading';
import PenaltySelect from '@/components/persons/sections/timing-review/PenaltySelect';
import type { ReviewSelection } from '@/components/persons/sections/timing-review/judging';
import type { VideoImageTransform } from '@/components/VideoImageTools';
import type { SourceCrop } from '@/lib/video-recon/engine/source-crop';
import { compressImage } from '@/lib/image-compression';
import { useT } from '@/hooks/useT';
import type { Solve, StartFrameMethod } from './splits-file';
import './review-capture.css';

const MAX_EDGE = 2048;
export function encodeReviewImage(canvas: HTMLCanvasElement, quality = 0.9) {
  return compressImage(canvas, { maxEdge: MAX_EDGE, quality });
}

export function useReviewTarget() {
  const [target, setTarget] = useState<{ label: string; time: string } | null>(null);
  useEffect(() => {
    const frame = window.frameElement;
    const label = frame?.getAttribute('data-review-label');
    if (!label) return;
    setTarget({ label, time: frame?.getAttribute('data-review-time') || '' });
    // Keep keyboard and pointer navigation inside this attempt until the parent closes it.
    const header = document.querySelector<HTMLElement>('.frame-count-page .fc-header');
    if (!header) return;
    const wasInert = header.inert;
    header.inert = true;
    return () => { header.inert = wasInert; };
  }, []);
  return target;
}

const paint = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

// A browser decoder or canvas encoder can leave its promise pending. Bound each
// await separately so a late result cannot advance to the next frame or upload.
async function captureStage<T>(work: Promise<T>): Promise<T> {
  let timer: number | undefined;
  try {
    return await Promise.race([work, new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(new DOMException('Capture timed out', 'TimeoutError')), 20_000);
    })]);
  } finally {
    window.clearTimeout(timer);
  }
}

type SaveStep =
  | { kind: 'preparing' | 'saving' }
  | { kind: 'capture'; caption: string; index: 1 | 2 }
  | { kind: 'upload'; percent: number };

// The video box includes zoom, pan and CSS transforms but excludes clip-path.
// Intersect both clipping containers, then map the visible corners back to the source.
export function visibleFrameCrop(video: HTMLVideoElement | null, crop: SourceCrop | undefined,
  { rotation, flipH, flipV }: VideoImageTransform): SourceCrop {
  const wrapper = video?.closest('.fc-video-wrapper');
  const surface = wrapper?.closest('.fc-video-surface');
  if (!video || !wrapper || !surface) throw new Error('Missing video viewport');
  const frame = video.getBoundingClientRect();
  const outer = surface.getBoundingClientRect();
  const inner = wrapper.getBoundingClientRect();
  const left = Math.max(outer.left, inner.left, frame.left);
  const top = Math.max(outer.top, inner.top, frame.top);
  const right = Math.min(outer.right, inner.right, frame.right);
  const bottom = Math.min(outer.bottom, inner.bottom, frame.bottom);
  if (right <= left || bottom <= top) throw new Error('Video outside viewport');

  function sourcePoint(px: number, py: number) {
    const u = (px - frame.left) / frame.width;
    const v = (py - frame.top) / frame.height;
    const [x, y] = rotation === 90 ? [v, 1 - u] : rotation === 180 ? [1 - u, 1 - v]
      : rotation === 270 ? [1 - v, u] : [u, v];
    return { x: flipH ? 1 - x : x, y: flipV ? 1 - y : y };
  }
  const a = sourcePoint(left, top);
  const b = sourcePoint(right, bottom);
  const x = Math.max(crop?.x ?? 0, Math.min(a.x, b.x));
  const y = Math.max(crop?.y ?? 0, Math.min(a.y, b.y));
  const width = Math.min(crop ? crop.x + crop.width : 1, Math.max(a.x, b.x)) - x;
  const height = Math.min(crop ? crop.y + crop.height : 1, Math.max(a.y, b.y)) - y;
  // cropPixels expands tiny selections to 1%. Never include off-screen content.
  if (!(width >= 0.01 && height >= 0.01)) throw new Error('Insufficient visible area');
  return { x, y, width, height };
}

export default function ReviewCapture({ label, solve, fps, method, total, getCrop, seek, busy, setBusy, ready }: {
  label: string; solve: Solve; fps: number; method: StartFrameMethod; total: number;
  getCrop: () => SourceCrop;
  seek: (frame: number, index: number, crop: SourceCrop) => Promise<Blob | null>; busy: boolean; setBusy: (v: boolean) => void; ready: boolean;
}) {
  const t = useT();
  const bar = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<SaveStep>();
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [pendingMark, setPendingMark] = useState<'review-clear' | 'review-unknown'>('review-clear');
  const [attemptMeta, setAttemptMeta] = useState<{ row: ReviewAttempt; competition?: AttemptCompetition } | null>(null);
  const [selection, setSelection] = useState<ReviewSelection>({ date: '', state: 'clear', issues: [], a6cPenalty: undefined });
  const [initialSelection, setInitialSelection] = useState<ReviewSelection>({ date: '', state: 'clear', issues: [], a6cPenalty: undefined });
  useEffect(() => {
    const rawAttempt = window.frameElement?.getAttribute('data-review-attempt');
    if (rawAttempt) {
      try {
        const parsed = JSON.parse(rawAttempt) as { row?: ReviewAttempt; competition?: AttemptCompetition };
        if (parsed?.row && typeof parsed.row.compId === 'string') {
          setAttemptMeta({ row: parsed.row, competition: parsed.competition });
        }
      } catch {
        // Ignore malformed attribute and fall back to plain label text.
      }
    }
    const raw = window.frameElement?.getAttribute('data-review-selection');
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as Partial<ReviewSelection>;
      const validIssues = Array.isArray(parsed.issues)
        ? REVIEW_ISSUES.filter(issue => parsed.issues!.includes(issue))
        : [];
      const validState = parsed.state && REVIEW_STATES.includes(parsed.state) ? parsed.state : 'clear';
      const validA6c = parsed.a6cPenalty === '+2' || parsed.a6cPenalty === 'DNF' ? parsed.a6cPenalty : undefined;
      const normalizedState = !validIssues.length && validState === 'pending' ? 'clear' : validState;
      const loaded = {
        date: typeof parsed.date === 'string' ? parsed.date : '',
        state: normalizedState,
        issues: validIssues,
        a6cPenalty: validA6c,
      };
      setSelection(loaded);
      setInitialSelection(loaded);
    } catch {
      // Ignore malformed attribute and fall back to default pending selection.
    }
  }, []);
  const start = solve.marks[0]?.frame;
  const end = solve.marks.at(-1)?.frame;
  const valid = ready && start != null && end != null && start < end && end < total;
  const isClear = selection.state === 'clear' && !selection.issues.length;
  const isUnknown = selection.state === 'inconclusive' && !selection.issues.length;
  const hasIssues = selection.issues.length > 0;
  const selectionChanged = selection.state !== initialSelection.state
    || selection.a6cPenalty !== initialSelection.a6cPenalty
    || selection.issues.length !== initialSelection.issues.length
    || selection.issues.some((issue, i) => issue !== initialSelection.issues[i]);
  const canSaveClear = valid || solve.marks.length === 0;
  const shouldSave = isClear ? canSaveClear : (valid || (selectionChanged && (isUnknown || hasIssues)));
  useEffect(() => {
    function onSaveMessage(e: MessageEvent) {
      if (e.source !== window.parent || e.origin !== location.origin) return;
      if (e.data?.type === 'review-progress') {
        setStep(e.data.percent === 100 ? { kind: 'saving' } : { kind: 'upload', percent: e.data.percent });
      } else if (e.data?.type === 'review-retry') {
        setBusy(false);
        setStep(undefined);
        setWarning(e.data.warning || '');
      }
    }
    window.addEventListener('message', onSaveMessage);
    return () => window.removeEventListener('message', onSaveMessage);
  }, [setBusy, t]);

  function mark(type: typeof pendingMark) {
    if (busy || (type === 'review-clear' && !canSaveClear)) return;
    setPendingMark(type);
    setError('');
    setBusy(true);
    setStep({ kind: 'saving' });
    window.parent.postMessage({ type, start: valid ? start : null, end: valid ? end : null, fps: valid ? fps : null, method,
      seconds: valid ? (Number(solve.time) || null) : null, confirmed: !!warning }, location.origin);
    setWarning('');
  }

  function saveNotesOnly() {
    if (busy || !hasIssues) return;
    setError('');
    setBusy(true);
    setStep({ kind: 'saving' });
    window.parent.postMessage({
      type: 'review-notes',
      issues: selection.issues,
      a6cPenalty: selection.a6cPenalty,
    }, location.origin);
  }

  async function capture() {
    const page = bar.current?.closest<HTMLElement>('.frame-count-page');
    if (!page || !valid || busy) return;
    setError('');
    setBusy(true);
    setStep({ kind: 'preparing' });
    try {
      const crop = getCrop();
      const [{ toCanvas }] = await captureStage(Promise.all([import('html-to-image'), document.fonts.ready]));
      const snapshot = async (frame: number, index: number, name: string) => {
        setStep({ kind: 'capture', caption: name + ' #' + frame, index: index === 0 ? 1 : 2 });
        const video = await captureStage(seek(frame, index, crop));
        if (!video?.size) throw new Error('No video frame');
        await captureStage(paint().then(paint));
        if (!page.isConnected || document.hidden) throw new Error('Not visible');
        // Rasterize the entire tool page, including the header, transforms, marks and timeline.
        const image = await captureStage(toCanvas(page, {
          backgroundColor: getComputedStyle(document.body).backgroundColor,
          pixelRatio: Math.min(2, devicePixelRatio, MAX_EDGE / Math.max(page.clientWidth, page.clientHeight)), skipFonts: true,
          filter: el => !el.hidden && !el.classList?.contains('fc-toast') && !el.classList?.contains('fc-save-progress') &&
            !(el instanceof HTMLVideoElement && getComputedStyle(el).visibility === 'hidden') &&
            !(el instanceof HTMLCanvasElement && getComputedStyle(el).display === 'none'),
        }).then(canvas => encodeReviewImage(canvas, 0.86)));
        if (!image?.size || !page.isConnected) throw new Error('No image');
        return { page: image, video };
      };
      const first = await snapshot(start, 0, t('起表帧', 'Start frame'));
      const last = await snapshot(end, solve.marks.length - 1, t('拍表帧', 'Stop frame'));
      setStep({ kind: 'upload', percent: 0 });
      window.parent.postMessage({
        type: 'review-frames',
        start,
        end,
        first,
        last,
        fps,
        method,
        seconds: Number(solve.time) || null,
        issues: selection.issues,
        a6cPenalty: selection.a6cPenalty,
      }, location.origin);
    } catch (cause) {
      setError(cause instanceof DOMException && cause.name === 'TimeoutError'
        ? t('截图超时，帧号已保留，请重试', 'Capture timed out. Your marks are intact. Try again.')
        : t('截图失败，请暂停并确认画面后重试', 'Capture failed. Pause and check both frames.'));
      setBusy(false);
      setStep(undefined);
    }
  }
  return <div className="fc-private-review" ref={bar}>
    {attemptMeta ? <AttemptHeading row={attemptMeta.row} competition={attemptMeta.competition} /> : <strong>{label}</strong>}
    <span role={error ? 'alert' : 'status'}>{warning || error || (step?.kind === 'capture' ? step.caption
      : valid ? t('起表 #', 'Start #') + start + t(' 至拍表 #', ' to stop #') + end
        : isClear && !canSaveClear ? t('请检查起表和拍表帧', 'Check the start and stop frames')
        : hasIssues && selectionChanged ? t('未标帧，保存后仅记录判罚', 'No frame marks. Saving records the penalties only')
        : isUnknown && selectionChanged ? t('未标帧，保存后记录为未知', 'No frame marks. Saving records unknown')
        : null)}</span>
    {busy && <div className="fc-save-progress">
      <LoadingIndicator>{step?.kind === 'capture' ? t('正在截图 ', 'Capturing ') + step.index + '/2'
        : step?.kind === 'upload' ? t('正在上传 ', 'Uploading ') + step.percent + '%'
        : step?.kind === 'saving' ? t('正在保存记录…', 'Saving record…')
        : t('正在准备截图…', 'Preparing captures…')}</LoadingIndicator>
      {step?.kind === 'upload' && <progress value={step.percent} max={100} aria-label={t('上传进度', 'Upload progress')} />}
    </div>}
    {!busy && (warning ? <>
      <button type="button" className="btn-secondary" onClick={() => setWarning('')}>{t('取消', 'Cancel')}</button>
      <button type="button" className="fc-confirm-clear" disabled={pendingMark === 'review-clear' && !canSaveClear} onClick={() => mark(pendingMark)}>
        {pendingMark === 'review-unknown' ? t('确认未知', 'Confirm unknown') : t('确认正常', 'Confirm normal')}</button>
    </> : <>
      <PenaltySelect value={selection} onChange={setSelection} disabled={busy} />
      {isClear && canSaveClear && !valid && <button type="button" className="btn-secondary"
        onClick={() => window.parent.postMessage({ type: 'review-close' }, location.origin)}>{t('返回', 'Back')}</button>}
      <button type="button" className="btn-primary" disabled={busy}
        onClick={() => {
          if (!shouldSave) {
            window.parent.postMessage({ type: 'review-close' }, location.origin);
            return;
          }
          if (isClear) mark('review-clear');
          else if (isUnknown) mark('review-unknown');
          else if (valid) void capture();
          else saveNotesOnly();
        }}>
        {error ? t('重试', 'Retry') : shouldSave ? t('保存', 'Save') : t('返回', 'Back')}</button>
    </>)}
  </div>;
}
