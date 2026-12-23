'use client';
import { useEffect, useRef, useState } from 'react';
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

export default function ReviewCapture({ label, solve, fps, method, total, seek, busy, setBusy, ready }: {
  label: string; solve: Solve; fps: number; method: StartFrameMethod; total: number;
  seek: (frame: number, index: number) => Promise<Blob | null>; busy: boolean; setBusy: (v: boolean) => void; ready: boolean;
}) {
  const t = useT();
  const bar = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState('');
  const [failed, setFailed] = useState(false);
  const start = solve.marks[0]?.frame;
  const end = solve.marks.at(-1)?.frame;
  const valid = ready && start != null && end != null && start < end && end < total;
  useEffect(() => {
    function retry(e: MessageEvent) {
      if (e.source === window.parent && e.origin === location.origin && e.data?.type === 'review-retry') {
        setBusy(false);
        setStep('');
      }
    }
    window.addEventListener('message', retry);
    return () => window.removeEventListener('message', retry);
  }, [setBusy]);

  async function capture() {
    const page = bar.current?.closest<HTMLElement>('.frame-count-page');
    if (!page || !valid || busy) return;
    setFailed(false);
    setBusy(true);
    try {
      const { toBlob } = await import('html-to-image');
      await document.fonts.ready;
      const snapshot = async (frame: number, index: number, name: string) => {
        setStep(name + ' #' + frame);
        const video = await seek(frame, index);
        if (!video?.size) throw new Error('No video frame');
        await paint();
        await paint();
        if (!page.isConnected || document.hidden) throw new Error('Not visible');
        // Rasterize the entire tool page, including the header, transforms, marks and timeline.
        const image = await toBlob(page, {
          backgroundColor: getComputedStyle(document.body).backgroundColor,
          pixelRatio: Math.min(2, devicePixelRatio), skipFonts: true,
          filter: el => !el.hidden && !el.classList?.contains('fc-toast') &&
            !(el instanceof HTMLVideoElement && getComputedStyle(el).visibility === 'hidden') &&
            !(el instanceof HTMLCanvasElement && getComputedStyle(el).display === 'none'),
        });
        if (!image?.size) throw new Error('No image');
        return { page: image, video };
      };
      const first = await snapshot(start, 0, t('起表帧', 'Start frame'));
      const last = await snapshot(end, solve.marks.length - 1, t('拍表帧', 'Stop frame'));
      setStep(t('正在保存…', 'Saving…'));
      window.parent.postMessage({ type: 'review-frames', start, end, first, last, fps, method,
        seconds: Number(solve.time) || null }, location.origin);
    } catch {
      setFailed(true);
      setBusy(false);
      setStep('');
    }
  }
  return <div className="fc-private-review" ref={bar}>
    <strong>{label}</strong>
    <span role="status">{step || (failed ? t('截图失败，请暂停并确认画面后重试', 'Capture failed. Pause and check both frames.')
      : valid ? t('起表 #', 'Start #') + start + t(' 至拍表 #', ' to stop #') + end
        : t('导入视频，在拍表帧按 M，检查首尾标记', 'Load a video, press M at the stop, then check both marks'))}</span>
    {!busy && <>
      {!solve.marks.length && <button type="button" className="btn-secondary" onClick={() => window.parent.postMessage({ type: 'review-details' }, location.origin)}>
        {t('仅填记录', 'Notes only')}</button>}
      <button type="button" className="btn-primary" disabled={!valid} onClick={capture}>
        {t('保存 4 张图片', 'Save 4 images')}</button>
    </>}
  </div>;
}
