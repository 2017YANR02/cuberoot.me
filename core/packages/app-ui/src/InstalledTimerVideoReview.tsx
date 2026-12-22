import type { NativeReviewProcessing, ReviewResult } from '@cuberoot/timer-ui/video/review';
import { LocalVideoReview } from './LocalVideoReview';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppearancePreferences } from '@cuberoot/shared/appearance';
import { TimerRoomDialog, useTimerConfirm } from '@cuberoot/timer-ui';

import { ReviewCubeResult, type RecordingWindow, type ReviewCubeComparison } from '@cuberoot/timer-ui/video/review-cube';

type ReviewProps = {
  shareTransport?: import('@cuberoot/timer-ui/video/share').VideoShareTransport;
  cubeComparison?: ReviewCubeComparison;
  language: 'en' | 'zh'; origin: string; scramble: string; appearance: AppearancePreferences | null; onClose(): void;
  onSave?(review: ReviewResult, id: string, start: number): Promise<void>;
  onDismissChange(dismiss: (() => boolean) | null): void;
  onDialogVisibilityChange?(visible: boolean): void;
};
export function InstalledTimerVideoReview({processing, ...props}: ReviewProps & { processing?: NativeReviewProcessing }) {
  if (processing) return <LocalVideoReview {...props} processing={processing} />;
  return <EmbeddedReview {...props} />;
}
function EmbeddedReview({cubeComparison, language, origin, scramble, appearance, onClose, onDismissChange}: ReviewProps) {
  const title = { zh: '视频复盘', en: 'Video review' }[language];
  const [src] = useState(() => {
    const url = new URL(`/${language}/timer?video=review`, origin);
    const context = new URLSearchParams({ scramble });
    if (cubeComparison) context.set('cubeComparison', '1');
    if (appearance) context.set('appearance', JSON.stringify(appearance));
    url.hash = context.toString();
    return url.href;
  });
  const frame = useRef<HTMLIFrameElement>(null);
  const busy = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [captureWindow, setCaptureWindow] = useState<RecordingWindow>();
  const [height, setHeight] = useState(96);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [formatOpen, setFormatOpen] = useState(false);
  const [viewfinder, setViewfinder] = useState(false);
  const confirmDialog = useTimerConfirm();
  const closingConfirmRef = useRef(false);
  const canClose = useCallback(() => {
    if (!busy.current) return true;
    if (closingConfirmRef.current) return false;
    closingConfirmRef.current = true;
    void confirmDialog({
      message: { zh: '结束当前录制或分析并关闭？', en: 'End the current recording or analysis and close?' }[language],
      destructive: true,
      confirmLabel: { zh: '结束并关闭', en: 'End & close' }[language],
    }).then(accepted => {
      closingConfirmRef.current = false;
      if (accepted) {
        busy.current = false;
        onClose();
      }
    });
    return false;
  }, [confirmDialog, language, onClose]);
  const dismiss = useCallback(() => {
    if (viewfinder && formatOpen) frame.current?.contentWindow?.postMessage({ type: 'cuberoot:video-review:close-format' }, origin);
    else if (canClose()) onClose();
    return true;
  }, [canClose, formatOpen, onClose, origin, viewfinder]);
  useEffect(() => {
    onDismissChange(dismiss);
    return () => onDismissChange(null);
  }, [dismiss, onDismissChange]);
  useEffect(() => {
    const timeout = window.setTimeout(() => setStatus('failed'), 30000);
    const iframe = frame.current;
    const dialog = iframe?.parentElement;
    const overlay = dialog?.parentElement;
    const sendViewport = () => {
      if (!iframe || !dialog || !overlay) return;
      const height = window.visualViewport?.height ?? window.innerHeight;
      const overlayStyle = getComputedStyle(overlay);
      const contentHeight = Math.min(height, overlay.clientHeight)
        - Number.parseFloat(overlayStyle.paddingTop) - Number.parseFloat(overlayStyle.paddingBottom);
      const maxHeight = getComputedStyle(dialog).maxHeight;
      const dialogLimit = maxHeight.endsWith('px') ? Math.min(contentHeight, Number.parseFloat(maxHeight)) : contentHeight;
      const chromeHeight = dialog.offsetHeight - iframe.offsetHeight;
      iframe.contentWindow?.postMessage({
        type: 'cuberoot:video-review:viewport', height, available: Math.max(0, dialogLimit - chromeHeight),
      }, origin);
    };
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== origin) return;
      if (event.data?.type === 'cuberoot:video-review:comparison-window') {
        const range = event.data.windowRange;
        setCaptureWindow(range && Number.isFinite(range.start) && Number.isFinite(range.end) && range.end >= range.start
          ? { start: range.start, end: range.end, inferredScramble: typeof range.inferredScramble === 'string' ? range.inferredScramble : undefined } : undefined);
        return;
      }
      if (event.data?.type === 'cuberoot:video-review:format' && typeof event.data.open === 'boolean') {
        setFormatOpen(event.data.open);
        return;
      }
      if (event.data?.type === 'cuberoot:video-review:viewfinder' && typeof event.data.active === 'boolean') {
        setViewfinder(event.data.active);
        return;
      }
      if (event.data?.type === 'cuberoot:video-review:workspace') {
        setWorkspaceOpen(true);
        return;
      }
      if (event.data?.type === 'cuberoot:video-review:resize' && Number.isFinite(event.data.height)) {
        setHeight(Math.max(48, Math.min(1600, event.data.height)));
        return;
      }
      if (event.data?.type !== 'cuberoot:video-review:ready' || typeof event.data.busy !== 'boolean') return;
      sendViewport();
      window.clearTimeout(timeout);
      busy.current = event.data.busy;
      setStatus('ready');
    };
    window.addEventListener('message', receive);
    const observer = new ResizeObserver(sendViewport);
    if (dialog) observer.observe(dialog);
    if (overlay) observer.observe(overlay);
    window.addEventListener('resize', sendViewport);
    window.visualViewport?.addEventListener('resize', sendViewport);
    return () => {
      window.clearTimeout(timeout);
      observer.disconnect();
      window.removeEventListener('message', receive);
      window.removeEventListener('resize', sendViewport);
      window.visualViewport?.removeEventListener('resize', sendViewport);
    };
  }, [attempt, origin]);
  return <TimerRoomDialog overlayClassName={workspaceOpen && !viewfinder ? 'review-workspace-overlay' : undefined} glassOptics="frosted" hideHeader={viewfinder && formatOpen} title={title} language={language} className={`installed-video-review timer-video-glass af-glass-surface${workspaceOpen ? ' is-workspace' : ''}${viewfinder ? ' is-viewfinder' : ''}`} canClose={canClose} onClose={onClose}>
    {status === 'loading' && <p role="status">{{ zh: '正在加载视频复盘…', en: 'Loading video review…' }[language]}</p>}
    {status === 'failed' && <div role="status">
      <p>{{ zh: '视频复盘加载失败，请检查网络连接。', en: 'Could not load video review. Check your connection.' }[language]}</p>
      <button type="button" onClick={() => { setStatus('loading'); setAttempt(value => value + 1); }}>
        {{ zh: '重试', en: 'Retry' }[language]}
      </button>
    </div>}
    <iframe name="cuberoot-timer-video-review" ref={frame} key={attempt} src={src} title={title} style={{ height, visibility: status === 'ready' ? 'visible' : 'hidden' }} allow="camera; fullscreen"
      onError={() => { setCaptureWindow(undefined); setStatus('failed'); }} />
    {cubeComparison && captureWindow && <ReviewCubeResult comparison={cubeComparison} {...captureWindow} scramble={scramble}
      t={(zh, en) => ({ zh, en })[language]} />}
  </TimerRoomDialog>;
}
