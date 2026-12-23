'use client';
import { useEffect, useRef, useState } from 'react';
import { Check } from '@app-foundation/icons/lucide';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import type { VideoImageTransform } from '@/components/VideoImageTools';
import type { SourceCrop } from '@/lib/video-recon/engine/source-crop';
import { useT } from '@/hooks/useT';
import type { Solve, StartFrameMethod } from './splits-file';
import './review-capture.css';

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
  const start = solve.marks[0]?.frame;
  const end = solve.marks.at(-1)?.frame;
  const valid = ready && start != null && end != null && start < end && end < total;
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
    if (busy || !ready || (type === 'review-clear' && !valid)) return;
    setPendingMark(type);
    setError('');
    setBusy(true);
    setStep({ kind: 'saving' });
    window.parent.postMessage({ type, start: valid ? start : null, end: valid ? end : null, fps, method,
      seconds: Number(solve.time) || null, confirmed: !!warning }, location.origin);
    setWarning('');
  }

  async function capture() {
    const page = bar.current?.closest<HTMLElement>('.frame-count-page');
    if (!page || !valid || busy) return;
    setError('');
    setBusy(true);
    setStep({ kind: 'preparing' });
    try {
      const crop = getCrop();
      const [{ toBlob }] = await captureStage(Promise.all([import('html-to-image'), document.fonts.ready]));
      const snapshot = async (frame: number, index: number, name: string) => {
        setStep({ kind: 'capture', caption: name + ' #' + frame, index: index === 0 ? 1 : 2 });
        const video = await captureStage(seek(frame, index, crop));
        if (!video?.size) throw new Error('No video frame');
        await captureStage(paint().then(paint));
        if (!page.isConnected || document.hidden) throw new Error('Not visible');
        // Rasterize the entire tool page, including the header, transforms, marks and timeline.
        const image = await captureStage(toBlob(page, {
          backgroundColor: getComputedStyle(document.body).backgroundColor,
          pixelRatio: Math.min(2, devicePixelRatio), skipFonts: true,
          filter: el => !el.hidden && !el.classList?.contains('fc-toast') && !el.classList?.contains('fc-save-progress') &&
            !(el instanceof HTMLVideoElement && getComputedStyle(el).visibility === 'hidden') &&
            !(el instanceof HTMLCanvasElement && getComputedStyle(el).display === 'none'),
        }));
        if (!image?.size || !page.isConnected) throw new Error('No image');
        return { page: image, video };
      };
      const first = await snapshot(start, 0, t('起表帧', 'Start frame'));
      const last = await snapshot(end, solve.marks.length - 1, t('拍表帧', 'Stop frame'));
      setStep({ kind: 'upload', percent: 0 });
      window.parent.postMessage({ type: 'review-frames', start, end, first, last, fps, method,
        seconds: Number(solve.time) || null }, location.origin);
    } catch (cause) {
      setError(cause instanceof DOMException && cause.name === 'TimeoutError'
        ? t('截图超时，帧号已保留，请重试', 'Capture timed out. Your marks are intact. Try again.')
        : t('截图失败，请暂停并确认画面后重试', 'Capture failed. Pause and check both frames.'));
      setBusy(false);
      setStep(undefined);
    }
  }
  return <div className="fc-private-review" ref={bar}>
    <strong>{label}</strong>
    <span role={error ? 'alert' : 'status'}>{warning || error || (step?.kind === 'capture' ? step.caption
      : valid ? t('起表 #', 'Start #') + start + t(' 至拍表 #', ' to stop #') + end
        : t('导入视频，在拍表帧按 M，检查首尾标记', 'Load a video, press M at the stop, then check both marks'))}</span>
    {busy && <div className="fc-save-progress">
      <LoadingIndicator>{step?.kind === 'capture' ? t('正在截图 ', 'Capturing ') + step.index + '/2'
        : step?.kind === 'upload' ? t('正在上传 ', 'Uploading ') + step.percent + '%'
        : step?.kind === 'saving' ? t('正在保存记录…', 'Saving record…')
        : t('正在准备截图…', 'Preparing captures…')}</LoadingIndicator>
      {step?.kind === 'upload' && <progress value={step.percent} max={100} aria-label={t('上传进度', 'Upload progress')} />}
    </div>}
    {!busy && (warning ? <>
      <button type="button" className="btn-secondary" onClick={() => setWarning('')}>{t('取消', 'Cancel')}</button>
      <button type="button" className="fc-confirm-clear" disabled={!ready || (pendingMark === 'review-clear' && !valid)} onClick={() => mark(pendingMark)}>
        {pendingMark === 'review-unknown' ? t('确认未知', 'Confirm unknown') : t('确认未见异常', 'Confirm clear')}</button>
    </> : <>
      {!solve.marks.length && <button type="button" className="btn-secondary" onClick={() => window.parent.postMessage({ type: 'review-details' }, location.origin)}>
        {t('仅填记录', 'Notes only')}</button>}
      <button type="button" className="btn-secondary fc-mark-clear" disabled={!valid} onClick={() => mark('review-clear')}
        title={t('保存帧号，不留截图', 'Save frame numbers without screenshots')}>
        <Check size={16} strokeWidth={2.5} aria-hidden />{t('未见异常', 'No issues')}</button>
      <button type="button" className="btn-secondary" disabled={!ready} onClick={() => mark('review-unknown')}
        title={t('画面遮挡，无法判断', 'Obstructed view, unable to judge')}>
        <span aria-hidden>?</span> {t('未知', 'Unknown')}</button>
      <button type="button" className="btn-primary" disabled={!valid} onClick={capture}>
        {error ? t('重试', 'Retry') : t('保存', 'Save')}</button>
    </>)}
  </div>;
}
