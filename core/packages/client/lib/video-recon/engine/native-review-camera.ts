import { recordingWindows } from './camera-recording';
import { recordingHeights, recordingRates } from '@cuberoot/timer-ui/video/recording-formats';

export interface NativeRecordingFormat {
  height: number;
  rate: number;
  front: boolean;
  trackId: string;
}

interface CameraBridge {
  postMessage(message: Record<string, unknown>): Promise<unknown>;
}

function cameraBridge(): CameraBridge | undefined {
  return (window as Window & { webkit?: { messageHandlers?: { cuberootReviewCamera?: CameraBridge } } })
    .webkit?.messageHandlers?.cuberootReviewCamera;
}

// The native viewfinder sits above the web view. Expose just the draggable tile beneath it.
export function setNativePreviewWindow(rect: DOMRect | null) {
  const bounds = rect && { x: rect.x / innerWidth, y: rect.y / innerHeight, width: rect.width / innerWidth, height: rect.height / innerHeight };
  void cameraBridge()?.postMessage({ action: 'previewWindow', bounds }).catch(() => {});
}

export async function nativeRecordingFormats(front: boolean): Promise<string[]> {
  const result = await cameraBridge()?.postMessage({ action: 'formats', front, heights: recordingHeights, rates: recordingRates });
  return Array.isArray(result) ? result.filter((value): value is string => typeof value === 'string') : [];
}

interface NativeFrames {
  accepts(): boolean;
  frame(bitmap: ImageBitmap, timestamp: number, movieClock: boolean): void;
}

export async function recordNativeMovie({ front, height, rate }: NativeRecordingFormat, frames: NativeFrames) {
  const bridge = cameraBridge();
  if (!bridge) throw new Error('Native camera unavailable');
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'video/*';
  input.hidden = true;
  input.dataset.nativeReviewFile = '';
  document.body.append(input);
  const frameWindow = window as Window & { cubeRootReviewFrame?: (jpeg: string, timestamp: number, movieClock?: boolean) => Promise<void> };
  const receiveFrame = async (jpeg: string, timestamp: number, movieClock = false) => {
    if (!frames.accepts() || !Number.isFinite(timestamp) || timestamp < 0) return;
    const bytes = typeof Uint8Array.fromBase64 === 'function'
      ? Uint8Array.fromBase64(jpeg) : Uint8Array.from(atob(jpeg), c => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }));
    frames.frame(bitmap, timestamp, movieClock);
  };
  frameWindow.cubeRootReviewFrame = receiveFrame;
  try {
    const selected = new Promise<File>((resolve, reject) => {
      input.onchange = () => input.files?.[0] ? resolve(input.files[0]) : reject(new Error('Missing movie'));
      input.oncancel = () => reject(new Error('Capture cancelled'));
    });
    const [file, result] = await Promise.all([selected, bridge.postMessage({ action: 'record', front, height, rate, splitReview: true, recordingWindow: true })]);
    const timing = result as { duration?: number; recordingStartedAt?: number } | null;
    const duration = typeof result === 'number' ? result : timing?.duration;
    if (typeof timing?.recordingStartedAt === 'number' && Number.isFinite(timing.recordingStartedAt) && duration && duration > 0) {
      recordingWindows.set(file, { start: timing.recordingStartedAt, end: timing.recordingStartedAt + duration * 1000 });
    }
    return { file, duration: typeof duration === 'number' && Number.isFinite(duration) ? duration : 0 };
  } finally {
    if (frameWindow.cubeRootReviewFrame === receiveFrame) delete frameWindow.cubeRootReviewFrame;
    input.remove();
  }
}
