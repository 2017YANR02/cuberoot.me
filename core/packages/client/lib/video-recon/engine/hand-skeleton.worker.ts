import { readVideoTimeline } from '../../video-tools/video-timeline';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { ALL_FORMATS, BlobSource, CanvasSink, Input } from 'mediabunny';
import type { HandFrame, HandPacket } from './hand-skeleton';

const send = (message: HandPacket) => self.postMessage(message);

// Keep the current decoder and landmark history when the overlay is temporarily hidden.
let pause: Promise<void> | undefined;
let resume: (() => void) | undefined;

async function track(file: File) {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  let detector: HandLandmarker | undefined;
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !await track.canDecode()) throw Error('Unsupported video');
    const timeline = await readVideoTimeline(file, track.number);
    const duration = timeline?.duration ?? await track.computeDuration();
    const base = new URL('../', self.location.href);
    detector = await HandLandmarker.createFromOptions(
      await FilesetResolver.forVisionTasks(new URL('runtime/hands', base).href), {
        baseOptions: { modelAssetPath: new URL('models/hand_landmarker.fbc2a300.task', base).href },
        runningMode: 'VIDEO', numHands: 2,
      });
    const width = await track.getDisplayWidth(), height = await track.getDisplayHeight();
    const scale = Math.min(1, 960 / Math.max(width, height));
    const sink = new CanvasSink(track, { poolSize: 1, width: Math.round(width * scale), height: Math.round(height * scale), fit: 'fill' });
    let frames: HandFrame[] = [];
    let last = -Infinity, detectorMs = -1;
    // Decode the actual source samples, including empty detections and variable frame intervals.
    for await (const sample of sink.canvases()) {
      if (pause) await pause;
      const time = timeline ? timeline.movieTime(sample.timestamp) : sample.timestamp;
      if (time === null || !Number.isFinite(time) || time < 0 || time <= last) continue;
      // MediaPipe requires increasing milliseconds. Preserve the actual PTS for painting.
      detectorMs = Math.max(detectorMs + 1, Math.round(time * 1000));
      const { landmarks } = detector.detectForVideo(sample.canvas, detectorMs);
      frames.push({ time, duration: sample.duration, hands: landmarks.map(hand =>
        Float32Array.from(hand.flatMap(({ x, y }) => [x, y]))) });
      if (last === -Infinity || frames.length >= 8) {
        send({ frames, progress: Math.min(99, Math.floor(100 * time / duration)) });
        frames = [];
      }
      last = time;
    }
    if (last === -Infinity) throw Error('No video frames');
    send({ frames, progress: 100 });
  } finally {
    detector?.close();
    input.dispose();
  }
}

self.onmessage = ({ data }: MessageEvent<File | 'pause' | 'resume'>) => {
  if (data === 'pause') {
    pause ??= new Promise<void>(resolve => { resume = resolve; });
    return;
  }
  if (data === 'resume') {
    resume?.();
    pause = undefined;
    resume = undefined;
    return;
  }
  void track(data).catch(error => {
    console.error('Hand tracking failed', error);
    send({ error: true });
  });
};
