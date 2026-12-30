import type { NativeReviewProcessing, ReviewResult } from '@cuberoot/timer-ui/video/review';
import { reviewForStorage } from './review-for-storage';
import { LocalVideoReview } from './LocalVideoReview';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { AppearancePreferences } from '@cuberoot/shared/appearance';
import { isVideoReviewSnapshot, VIDEO_SHARE_MAX_BYTES, videoShareId } from '@cuberoot/shared/timer/video-share';
import { TimerRoomDialog, useTimerConfirm } from '@cuberoot/timer-ui';
import { browserClipboardTransport } from '@cuberoot/timer-ui/clipboard-feedback';

import { ReviewCubeResult, type RecordingWindow, type ReviewCubeComparison } from '@cuberoot/timer-ui/video/review-cube';

type ReviewProps = {
  initialSource?: 'record' | 'file';
  retryInitialLoad?: boolean;
  shareTransport?: import('@cuberoot/timer-ui/video/share').VideoShareTransport;
  cubeComparison?: ReviewCubeComparison;
  language: 'en' | 'zh'; origin: string; scramble: string; appearance: AppearancePreferences | null; onClose(): void;
  onSave?(review: ReviewResult, id: string, start: number): Promise<void>;
  onDismissChange(dismiss: (() => boolean) | null): void;
  onDialogVisibilityChange?(visible: boolean): void;
};

function isValidReviewResult(value: unknown): value is ReviewResult {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<ReviewResult>;
  if (typeof v.text !== 'string' || !v.text.trim() || v.text.length > 64000) return false;
  if (typeof v.scramble !== 'string' || v.scramble.length > 16000) return false;
  if (typeof v.openingMs !== 'number' || !Number.isFinite(v.openingMs)) return false;
  if (!Array.isArray(v.timeline) || v.timeline.length > 10000 || !v.timeline.every(row =>
    row && typeof row === 'object' && Number.isSafeInteger(row.offset) && row.offset >= 0 && row.offset <= v.text!.length
    && typeof row.timestampMs === 'number' && Number.isFinite(row.timestampMs))) return false;
  if (v.rawScramble !== undefined && (typeof v.rawScramble !== 'string' || v.rawScramble.length > 16000)) return false;
  if (v.rawMoves !== undefined && (!Array.isArray(v.rawMoves) || v.rawMoves.length > 10000 || !v.rawMoves.every(move =>
    move && typeof move === 'object' && typeof move.m === 'string' && move.m.length <= 20
    && typeof move.ts === 'number' && Number.isFinite(move.ts)))) return false;
  if (v.notation !== undefined) {
    const notation = v.notation;
    if (!notation || typeof notation !== 'object') return false;
    if (!notation.analysis || typeof notation.analysis !== 'object' || typeof notation.analysis.solved !== 'boolean') return false;
    if (!notation.observation || typeof notation.observation !== 'object'
      || typeof notation.observation.timeMs !== 'number' || !Number.isFinite(notation.observation.timeMs)) return false;
  }
  return true;
}

function isTrustedShareUrl(text: string, expectedOrigin: string) {
  try {
    const parsed = new URL(text);
    const allowedOrigin = new URL(expectedOrigin).origin;
    if (parsed.origin !== allowedOrigin) return false;
    if (!/^\/(?:zh\/|en\/)?timer$/.test(parsed.pathname)) return false;
    const id = parsed.searchParams.get('video');
    return typeof id === 'string' && videoShareId(id);
  } catch {
    return false;
  }
}

export function InstalledTimerVideoReview({processing, ...props}: ReviewProps & { processing?: NativeReviewProcessing }) {
  // An edit intentionally reuses the recording ID. Only suppress a retransmission
  // of the latest revision, allowing A -> B -> A to restore the original grip.
  const latest = useRef(new Map<string, { revision: string }>());
  const save = props.onSave;
  const onSave = save && (async (review: ReviewResult, id: string, start: number) => {
    const analysis = review.notation?.analysis;
    const revision = JSON.stringify([review.text, review.scramble, review.timeline, analysis?.cameraOpeningRotation,
      analysis?.result?.openingRotation, analysis?.method]);
    if (latest.current.get(id)?.revision === revision) return;
    const write = { revision };
    latest.current.set(id, write);
    try {
      await save(reviewForStorage(review), id, start);
    } catch (error) {
      if (latest.current.get(id) === write) latest.current.delete(id);
      throw error;
    }
  });
  if (processing) return <LocalVideoReview {...props} onSave={onSave} processing={processing} />;
  return <EmbeddedReview {...props} onSave={onSave} />;
}
function EmbeddedReview({initialSource, retryInitialLoad, cubeComparison, language, origin, scramble, appearance, shareTransport, onSave, onClose, onDismissChange, onDialogVisibilityChange}: ReviewProps) {
  useLayoutEffect(() => {
    onDialogVisibilityChange?.(true);
    return () => onDialogVisibilityChange?.(false);
  }, [onDialogVisibilityChange]);
  const title = { zh: '视频复盘', en: 'Video review' }[language];
  const expectedOrigin = useMemo(() => new URL(origin).origin, [origin]);
  const [src] = useState(() => {
    const url = new URL(`/${language}/timer?video=review`, origin);
    const context = new URLSearchParams({ scramble });
    if (initialSource === 'file') context.set('chooseVideo', '1');
    if (cubeComparison) context.set('cubeComparison', '1');
    if (shareTransport) context.set('shareHost', '1');
    if (appearance) context.set('appearance', JSON.stringify(appearance));
    url.hash = context.toString();
    return url.href;
  });
  const frame = useRef<HTMLIFrameElement>(null);
  const busy = useRef(false);
  const closeFilePicker = useRef(onClose);
  closeFilePicker.current = onClose;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const shareTransportRef = useRef(shareTransport);
  shareTransportRef.current = shareTransport;
  const [attempt, setAttempt] = useState(0);
  const retried = useRef(false);
  const ready = useRef(false);
  const fail = useCallback(() => {
    if (retryInitialLoad && !ready.current && !busy.current && !retried.current) {
      retried.current = true;
      setAttempt(value => value + 1);
    } else setStatus('failed');
  }, [retryInitialLoad]);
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
    if (viewfinder && formatOpen) frame.current?.contentWindow?.postMessage({ type: 'cuberoot:video-review:close-format' }, expectedOrigin);
    else if (canClose()) onClose();
    return true;
  }, [canClose, expectedOrigin, formatOpen, onClose, viewfinder]);
  useEffect(() => {
    onDismissChange(dismiss);
    return () => onDismissChange(null);
  }, [dismiss, onDismissChange]);
  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(fail, 30000);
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
      }, expectedOrigin);
    };
    const replyShare = (target: Window, payload: Record<string, unknown>) => {
      if (active && frame.current?.contentWindow === target) {
        target.postMessage({ type: 'cuberoot:video-review:share-response', ...payload }, expectedOrigin);
      }
    };
    const receive = (event: MessageEvent) => {
      const target = frame.current?.contentWindow;
      if (!target || event.source !== target || event.origin !== expectedOrigin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'cuberoot:video-review:file-cancel' && initialSource === 'file' && !busy.current) {
        closeFilePicker.current();
        return;
      }
      if (data.type === 'cuberoot:video-review:save') {
        const { id, start, review } = data as { id?: unknown; start?: unknown; review?: unknown };
        if (typeof id !== 'string' || !id || id.length > 256) return;
        if (typeof start !== 'number' || !Number.isFinite(start) || start < 0) return;
        if (!isValidReviewResult(review)) return;
        void onSaveRef.current?.(review, id, start)?.catch(() => undefined);
        return;
      }
      if (data.type === 'cuberoot:video-review:share-reserve') {
        const { requestId, snapshot } = data as { requestId?: unknown; snapshot?: unknown };
        if (typeof requestId !== 'string' || !requestId || requestId.length > 128) return;
        if (!isVideoReviewSnapshot(snapshot)) {
          replyShare(target, { requestId, status: 400 });
          return;
        }
        const transport = shareTransportRef.current;
        const token = transport?.token();
        if (!transport || !token) {
          replyShare(target, { requestId, status: 401 });
          return;
        }
        void transport.fetcher(transport.apiUrl('/v1/timer/video-shares'), {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
          body: JSON.stringify(snapshot),
        }).then(async response => {
          if (!response.ok) {
            replyShare(target, { requestId, status: response.status });
            return;
          }
          const body = await response.json().catch(() => null);
          const id = body && typeof body.id === 'string' && videoShareId(body.id) ? body.id : undefined;
          replyShare(target, { requestId, status: id ? response.status : 502, id });
        }).catch(() => {
          replyShare(target, { requestId, status: 0 });
        });
        return;
      }
      if (data.type === 'cuberoot:video-review:share-upload') {
        const { requestId, id, file } = data as { requestId?: unknown; id?: unknown; file?: unknown };
        if (typeof requestId !== 'string' || !requestId || requestId.length > 128) return;
        if (typeof id !== 'string' || !videoShareId(id) || !(file instanceof Blob) || file.size <= 0 || file.size > VIDEO_SHARE_MAX_BYTES) {
          replyShare(target, { requestId, status: 400 });
          return;
        }
        const transport = shareTransportRef.current;
        const token = transport?.token();
        if (!transport || !token) {
          replyShare(target, { requestId, status: 401 });
          return;
        }
        void transport.fetcher(transport.apiUrl('/v1/timer/video-shares/' + id + '/movie'), {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + token },
          body: file,
        }).then(response => {
          replyShare(target, { requestId, status: response.status });
        }).catch(() => {
          replyShare(target, { requestId, status: 0 });
        });
        return;
      }
      if (data.type === 'cuberoot:video-review:share-copy') {
        const { requestId, text } = data as { requestId?: unknown; text?: unknown };
        if (typeof requestId !== 'string' || !requestId || requestId.length > 128) return;
        const transport = shareTransportRef.current;
        if (typeof text !== 'string' || !isTrustedShareUrl(text, transport?.origin ?? expectedOrigin)) {
          replyShare(target, { requestId, ok: false });
          return;
        }
        const write = transport?.copy ? () => transport.copy!(text) : () => browserClipboardTransport(text);
        void write().then(
          () => replyShare(target, { requestId, ok: true }),
          () => replyShare(target, { requestId, ok: false }),
        );
        return;
      }
      if (data.type === 'cuberoot:video-review:comparison-window') {
        const range = data.windowRange;
        setCaptureWindow(range && Number.isFinite(range.start) && Number.isFinite(range.end) && range.end >= range.start
          ? { start: range.start, end: range.end, inferredScramble: typeof range.inferredScramble === 'string' ? range.inferredScramble : undefined } : undefined);
        return;
      }
      if (data.type === 'cuberoot:video-review:format' && typeof data.open === 'boolean') {
        setFormatOpen(data.open);
        return;
      }
      if (data.type === 'cuberoot:video-review:viewfinder' && typeof data.active === 'boolean') {
        setViewfinder(data.active);
        return;
      }
      if (data.type === 'cuberoot:video-review:workspace') {
        setWorkspaceOpen(true);
        return;
      }
      if (data.type === 'cuberoot:video-review:resize' && Number.isFinite(data.height)) {
        setHeight(Math.max(48, Math.min(1600, data.height)));
        return;
      }
      if (data.type !== 'cuberoot:video-review:ready' || typeof data.busy !== 'boolean') return;
      sendViewport();
      window.clearTimeout(timeout);
      ready.current = true;
      busy.current = data.busy;
      setStatus('ready');
    };
    window.addEventListener('message', receive);
    const observer = new ResizeObserver(sendViewport);
    if (dialog) observer.observe(dialog);
    if (overlay) observer.observe(overlay);
    window.addEventListener('resize', sendViewport);
    window.visualViewport?.addEventListener('resize', sendViewport);
    return () => {
      active = false;
      window.clearTimeout(timeout);
      observer.disconnect();
      window.removeEventListener('message', receive);
      window.removeEventListener('resize', sendViewport);
      window.visualViewport?.removeEventListener('resize', sendViewport);
    };
  }, [attempt, expectedOrigin, fail, initialSource]);
  // WebView2 may suspend the website's render callbacks under visibility:hidden.
  const warming = retryInitialLoad && status === 'loading';
  return <TimerRoomDialog overlayClassName={workspaceOpen && !viewfinder ? 'review-workspace-overlay' : undefined} glassOptics="frosted" hideHeader={viewfinder && formatOpen} title={title} language={language} className={`installed-video-review timer-video-glass af-glass-surface${workspaceOpen ? ' is-workspace' : ''}${viewfinder ? ' is-viewfinder' : ''}`} canClose={canClose} onClose={onClose}>
    {status === 'loading' && <p role="status">{{ zh: '正在加载视频复盘…', en: 'Loading video review…' }[language]}</p>}
    {status === 'failed' && <div role="status">
      <p>{{ zh: '视频复盘加载失败，请检查网络连接。', en: 'Could not load video review. Check your connection.' }[language]}</p>
      <button type="button" onClick={() => { retried.current = ready.current = false; setStatus('loading'); setAttempt(value => value + 1); }}>
        {{ zh: '重试', en: 'Retry' }[language]}
      </button>
    </div>}
    <iframe name="cuberoot-timer-video-review" ref={frame} key={attempt} src={src} title={title} inert={warming} aria-hidden={warming}
      style={{ height, visibility: status === 'ready' || warming ? 'visible' : 'hidden', opacity: warming ? 0 : undefined }} allow={initialSource === 'file' ? "camera 'none'; fullscreen; clipboard-write" : 'camera; fullscreen; clipboard-write'}
      onError={() => { setCaptureWindow(undefined); fail(); }} />
    {cubeComparison && captureWindow && <ReviewCubeResult comparison={cubeComparison} {...captureWindow} scramble={scramble}
      t={(zh, en) => ({ zh, en })[language]} />}
  </TimerRoomDialog>;
}
