import { decodeWindows, readVideoTimeline } from '../../video-tools/video-timeline';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { ALL_FORMATS, BlobSource, CanvasSink, Input } from 'mediabunny';
import type { HandCommand, HandFrame, HandPacket, HandRequest } from './hand-skeleton';

const send = (message: HandPacket) => self.postMessage(message);

const FPS = 24;

function* timestamps(start: number, end: number) {
  for (let i = 0; start + i / FPS < end; i++) yield start + i / FPS;
}

let active: Input | undefined;
let model: Promise<HandLandmarker> | undefined;
let detectorMs = -1;

async function track({ id, file, start, end }: HandRequest) {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  active = input;
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !await track.canDecode()) throw Error('Unsupported video');
    const timeline = await readVideoTimeline(file, track.number);
    const duration = timeline?.duration ?? await track.computeDuration();
    end = Math.min(duration, end);
    if (!(Number.isFinite(end) && end > start)) throw Error('Empty video interval');
    const base = new URL('../', self.location.href);
    if (active !== input) return;
    model ??= FilesetResolver.forVisionTasks(new URL('runtime/hands', base).href)
      .then(files => HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: new URL('models/hand_landmarker.fbc2a300.task', base).href },
        runningMode: 'VIDEO', numHands: 2,
      }));
    const detector = await model;
    if (active !== input) return;
    const width = await track.getDisplayWidth(), height = await track.getDisplayHeight();
    const scale = Math.min(1, 960 / Math.max(width, height));
    const sink = new CanvasSink(track, { poolSize: 1, width: Math.round(width * scale), height: Math.round(height * scale), fit: 'fill' });
    let frames: HandFrame[] = [];
    let last = -Infinity;
    // MediaPipe VIDEO requires an increasing clock, even after a backward seek.
    // Keep packet timestamps on the original movie clock.
    const offset = Math.max(0, detectorMs + 1 - Math.round(start * 1000));
    // Seek each visible edit in decoder time. Convert only sampled frames to canvases.
    for (const window of decodeWindows(timeline?.videoWindows, start, end)) {
      const requests = timestamps(window.start, window.end);
      for await (const sample of sink.canvasesAtTimestamps(requests)) {
        if (active !== input) return;
        if (!sample) continue;
        const pts = timeline ? timeline.movieTime(sample.timestamp) : sample.timestamp;
        if (pts === null || !Number.isFinite(pts) || pts + sample.duration <= window.start - window.shift) continue;
        const time = Math.max(window.start - window.shift, pts);
        const stop = Math.min(window.end - window.shift, pts + sample.duration + 1 / FPS);
        if (time <= last || stop <= time) continue;
        detectorMs = Math.max(detectorMs + 1, offset + Math.round(time * 1000));
        const { landmarks } = detector.detectForVideo(sample.canvas, detectorMs);
        // Hold each sampled detection until the next one, but never across edits or a long gap.
        frames.push({ time, duration: stop - time, hands: landmarks.map(hand =>
          Float32Array.from(hand.flatMap(({ x, y }) => [x, y]))) });
        if (last === -Infinity || frames.length >= 8) {
          send({ id, frames, progress: Math.min(99, Math.floor(100 * (time - start) / (end - start))) });
          frames = [];
        }
        last = time;
      }
    }
    if (last === -Infinity) throw Error('No video frames');
    send({ id, frames, progress: 100 });
  } catch (error) {
    if (active === input) throw error;
  } finally {
    if (active === input) {
      active = undefined;
      input.dispose();
    }
  }
}

self.onmessage = ({ data }: MessageEvent<HandCommand>) => {
  const previous = active;
  active = undefined;
  previous?.dispose();
  if ('reset' in data) return;
  void track(data).catch(error => {
    console.error('Hand tracking failed', error);
    send({ id: data.id, error: true });
  });
};
