import { defaultRecordingFormat, recordingRates, recordingHeights } from '@cuberoot/timer-ui/video/recording-formats';
import { persistItem } from "@/lib/safe-storage";
import { createVideoWorker } from "./worker-assets";
import type { SourceFrame } from "./frame-stream";
import type {CameraCaptureMetrics} from './camera-metrics';
import type { SimulatedVideoCamera } from './simulated-camera';
import { createCameraOrientation } from './camera-orientation';

export type VideoCameraInput = MediaStream | SimulatedVideoCamera;
export function closeVideoCamera(input: VideoCameraInput) {
  if ('stream' in input) input.close();
  else input.getTracks().forEach(track => track.stop());
}

interface Processor {
  readable: ReadableStream<VideoFrame>;
  discardedFrames?: number;
}
type ProcessorConstructor = new (options: {
  track: MediaStreamTrack;
  maxBufferSize: number;
}) => Processor;
export type CameraStopReason='ended'|'error';

const qualityKey = 'video-recon-recording-height';



export function rememberRecordingFormat(height: number, fps: number) {
  if (recordingHeights.includes(height)) persistItem(qualityKey, String(height));
  persistItem(qualityKey + '-fps', String(fps));
}

function preferredRecordingHeight() {
  try {
    const saved = Number(localStorage.getItem(qualityKey));
    if (recordingHeights.includes(saved)) return saved;
  } catch {}
  return defaultRecordingFormat.height;
}

function preferredRecordingRate() {
  try {
    const saved = Number(localStorage.getItem(qualityKey + '-fps'));
    return recordingRates.find(rate => rate === saved) ?? defaultRecordingFormat.rate;
  } catch { return defaultRecordingFormat.rate; }
}

/** Request permission from the caller's click, before loading the detector. */
export async function requestVideoCamera(deviceId?: string, recording = false): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access requires HTTPS or localhost.");
  const height = recording ? preferredRecordingHeight() : 480;
  return navigator.mediaDevices.getUserMedia({
    video: {
      ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "environment" }),
      width: { ideal: recording ? height * 16 / 9 : 640 },
      height: { ideal: height },
      frameRate: recording ? { ideal: preferredRecordingRate() } : { ideal: 30, max: 30 },
    },
    audio: false,
  });
}

export async function startCameraCapture(
  original: MediaStreamTrack,
  onFrame: (frame: SourceFrame & { clockOriginMs: number }) => void,
  onStopped: (message: string,reason:CameraStopReason) => void,
  onMetrics?: (metrics:CameraCaptureMetrics)=>void,
  analysisMaxEdge?: number,
) {
  const worker = createVideoWorker("capture");
  let track: MediaStreamTrack | undefined;
  let transferred = false;
  let orientation: ReturnType<typeof createCameraOrientation>;
  let killTimer: ReturnType<typeof setTimeout> | undefined;
  let monitor: ReturnType<typeof setInterval> | undefined;
  let ended = false;
  let browserSkippedFrames=0;
  let metrics:CameraCaptureMetrics={captureFps:0,skippedFrames:0,browserSkippedFrames:0};
  const updateMetrics=(value:Partial<CameraCaptureMetrics>)=>{
    metrics={...metrics,...value,browserSkippedFrames:Math.max(value.browserSkippedFrames??0,browserSkippedFrames)};
    onMetrics?.(metrics);return metrics;
  };
  const terminate = () => {
    clearTimeout(killTimer);
    worker.terminate();
  };
  const stop = (released = false) => {
    if (ended) return;
    ended = true;
    clearInterval(monitor);
    orientation?.close();
    if (!transferred || released) {
      if (!transferred) track?.stop();
      terminate();
      return;
    }
    // WebKit transfers ownership of the clone to the processor worker.
    // Let it stop its local track before termination, even during a pending read.
    killTimer = setTimeout(terminate, 1000);
    try { worker.postMessage({ type: 'stop' }); }
    catch { terminate(); }
  };
  const ready = new Promise<void>((resolve, reject) => {
    let started = false;
    let notified=false;
    worker.onmessage = ({ data }) => {
      if (ended) {
        if (data.type === "ended") terminate();
        data.bitmap?.close();
        return;
      }
      if (data.type === "started") {
        started = true;
        resolve();
      }
      if (data.type === "frame")
        onFrame({ bitmap: orientation?.orient(data.bitmap) ?? data.bitmap, timestamp: data.timestamp, clockOriginMs: data.clockOriginMs,captureMetrics:updateMetrics({...data.metrics,
          deliveryMs:Math.max(0,performance.timeOrigin+performance.now()-data.sentAtEpochMs)}) });
      if(data.type==='stats')updateMetrics(data.metrics);
      if (data.type === "stopped") {
        notified=true;
        if (!started) reject(new Error(data.message));
        else onStopped(data.message,data.reason??'error');
      }
      if (data.type === "ended") {
        stop(true);
        if(!notified)onStopped('Camera stream ended.','ended');
      }
    };
    worker.onerror = () => {
      if (ended) return;
      stop();
      if (!started) reject(new Error("Camera frame capture could not start."));
      else
        onStopped(
          "Camera frame capture failed. Buffered frames will finish processing.",
          'error',
        );
    };
  });
  try {
    track = original.clone();
    orientation = createCameraOrientation(original);
    // Browsers expose TrackProcessor in different realms. Support both without
    // falling back to presentation callbacks, which may skip frames under load.
    const Constructor = (
      window as unknown as { MediaStreamTrackProcessor?: ProcessorConstructor }
    ).MediaStreamTrackProcessor;
    const sourceFps = original.getSettings().frameRate || 30;
    if (Constructor) {
      const processor = new Constructor({ track, maxBufferSize: 8 });
      const readable = processor.readable;
      worker.postMessage({ type: "start", readable, sourceFps, analysisMaxEdge }, [readable]);
      monitor = setInterval(() => {
        if ((processor.discardedFrames??0)>browserSkippedFrames) {
          browserSkippedFrames=processor.discardedFrames!;
          updateMetrics({});
        }
      }, 50);
    } else {
      worker.postMessage({ type: "start", track, sourceFps, analysisMaxEdge }, [
        track as unknown as Transferable,
      ]);
      transferred = true;
    }
    await ready;
    return {
      idle() {
        worker.postMessage({type:'idle'});
      },
      pause() {
        worker.postMessage({ type: "pause" });
      },
      resume(captureStart?: number) {
        worker.postMessage({ type: "resume", captureStart });
      },
      acknowledge() {
        if (!ended) worker.postMessage({ type: "ack" });
      },
      stop: () => stop(),
    };
  } catch (error) {
    stop();
    throw error;
  }
}
export type CameraCapture = Awaited<ReturnType<typeof startCameraCapture>>;
