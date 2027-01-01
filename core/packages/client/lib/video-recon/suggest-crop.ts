import { WCA_COLORS } from '@cuberoot/shared/cube-unfolded-svg';
import { simulateNxN } from '@cuberoot/shared/nnn-sim';
import { hz, reviewLeadSeconds } from '../video-tools/round/locate';
import { decodeCube, letterbox, rgbaToChw, type DetectorInput, type ModelManifest, type Transform } from './engine/detector';
import { loadModelBytes } from './engine/model-cache';
import { hasWebGpuAdapter } from './engine/runtime-config';
import { EXCLUSION_GRAY, type SourceCrop } from './engine/source-crop';
import { createVideoWorker, VIDEO_RECON_ASSETS } from './engine/worker-assets';
import { createColorModel } from './multi/color-model';

type Sample = { x: number; y: number; size: number; score: number; colors: number[]; index: number };
type Track = Sample[];
export type CropChoice = { crop: SourceCrop; centers: { x: number; y: number }[]; score: number; count: number };

const fractions = [0, .06, .19, .34, .49, .64, .79, .93, .99];
const trackRadius = 2.4;
const classify = createColorModel(WCA_COLORS);

function sampleTimes(start: number, end: number) {
  const times = fractions.map(f => start + (end - start) * f);
  // A cube on the mat can be missed in the first frame and already be
  // airborne at the next percentage sample. Check both ends in real time.
  const step = 1 / hz;
  for (const time of [start + reviewLeadSeconds, end - step]) {
    if (time > start && time < end && times.every(t => Math.abs(t - time) >= step)) times.push(time);
  }
  return times.sort((a, b) => a - b);
}

// Keep distinct detections, including a partly hidden cube behind the fingers.
// All comparisons use square pixels in the detector's unpadded image.
function candidates(raw: Float32Array, pixels: Uint8ClampedArray, t: Transform, index: number) {
  const { inputWidth: w, inputHeight: h, padX, padY } = t;
  const identity = letterbox(w, h, Math.max(w, h), false, 1);
  const count = raw.length / 5;
  const result: Sample[] = [];
  for (let n = 0; n < 6; n++) {
    const hit = decodeCube(raw, [1, 5, count], identity, .1);
    if (!hit) break;
    const [l, top, r, b] = hit.box;
    for (let i = 0; i < count; i++) {
      if (raw[i] >= l && raw[i] <= r && raw[i + count] >= top && raw[i + count] <= b) raw[i + 4 * count] = 0;
    }
    const size = Math.max(r - l, b - top);
    if ((l + r) / 2 < padX || (l + r) / 2 > padX + t.resizedWidth ||
        (top + b) / 2 < padY || (top + b) / 2 > padY + t.resizedHeight) continue;
    if (size < 10 || Math.min(r - l, b - top) < .4 * size) continue;
    const colors: number[] = [];
    for (let v = 1; v <= 10; v++) for (let u = 1; u <= 10; u++) {
      const offset = (Math.floor(top + (b - top) * v / 11) * w + Math.floor(l + (r - l) * u / 11)) * 4;
      colors.push(classify(pixels[offset], pixels[offset + 1], pixels[offset + 2]) & 255);
    }
    result.push({ x: (l + r) / 2 - padX, y: (top + b) / 2 - padY, size, score: hit.score, colors, index });
  }
  return result;
}

function append(tracks: Track[], hits: Sample[]) {
  for (const hit of hits) {
    let nearest: Track | undefined;
    let best = trackRadius;
    for (const track of tracks) {
      const last = track[track.length - 1];
      const ratio = hit.size / last.size;
      if (last.index === hit.index || ratio < .5 || ratio > 2) continue;
      const cost = Math.hypot(hit.x - last.x, hit.y - last.y) / Math.max(last.size, hit.size) + Math.abs(Math.log(ratio));
      if (cost < best) { nearest = track; best = cost; }
    }
    if (nearest) nearest.push(hit);
    else tracks.push([hit]);
  }
}

// Opening colour proportions are a weak tie-breaker, never a pose or solve verdict.
// Opposite pairs in the simulator are D/U, L/R and B/F.
function openingMatch(colors: number[], state: Uint8Array) {
  const counts = Array<number>(6).fill(0);
  const visible = colors.filter(c => c < 6);
  if (visible.length < 20) return 0;
  for (const c of visible) counts[c] += 1 / visible.length;
  const area = state.length / 6;
  let best = 0;
  for (let corner = 0; corner < 8; corner++) {
    const expected = Array<number>(6).fill(0);
    for (let i = 0; i < state.length; i++) {
      const face = Math.floor(i / area);
      if (((corner >> (face % 3)) & 1) === Number(face >= 3)) expected[state[i]] += 1 / (3 * area);
    }
    best = Math.max(best, counts.reduce((sum, value, i) => sum + Math.min(value, expected[i]), 0));
  }
  return best;
}

function rank(tracks: Track[], w: number, h: number, order: number, scramble: string, sampleCount: number): CropChoice[] {
  const state = scramble ? simulateNxN(order, scramble) : undefined;
  return tracks.map(track => {
    const sizes = track.map(p => p.size).sort((a, b) => a - b);
    const size = sizes[Math.floor(sizes.length / 2)];
    let activity = 0;
    for (let i = 1; i < track.length; i++) {
      const a = track[i - 1], b = track[i];
      const changes = b.colors.filter((c, j) => c < 6 && a.colors[j] < 6 && c !== a.colors[j]).length;
      // Ignore a few pixels of box jitter on stationary logos and spare cubes.
      const motion = Math.hypot(a.x - b.x, a.y - b.y) / size;
      activity += Math.max(0, Math.min(1, (changes - 5) / 20)) + .25 * Math.min(1, Math.max(0, motion - .08));
    }
    const opening = state && track[0].index === 0 ? openingMatch(track[0].colors, state) : 0;
    const confidence = track.reduce((sum, p) => sum + p.score, 0);
    // Confidence alone can be high for a white cover on the table.
    const score = activity * (.6 + .4 * confidence / track.length + .08 * opening)
      * Math.min(1.5, size / (.14 * Math.min(w, h)));
    // A stationary cube can go undetected until it is lifted. Around an
    // unobserved endpoint keep at least the track's search radius, without
    // adding votes or increasing the margin along the rest of the path.
    let left = w, top = h, right = 0, bottom = 0;
    for (const [i, p] of track.entries()) {
      const missingEdge = (i === 0 && p.index > 0) || (i === track.length - 1 && p.index < sampleCount - 1);
      const radius = Math.max(p.size / 2 + size * .7, missingEdge ? trackRadius * size : 0);
      left = Math.min(left, p.x - radius);
      top = Math.min(top, p.y - radius);
      right = Math.max(right, p.x + radius);
      bottom = Math.max(bottom, p.y + radius);
    }
    const x = Math.max(0, left) / w, y = Math.max(0, top) / h;
    return { crop: { x, y, width: Math.min(w, right) / w - x, height: Math.min(h, bottom) / h - y }, score, count: track.length,
      centers: track.map(p => ({ x: p.x / w, y: p.y / h })) };
  }).sort((a, b) => b.score - a.score);
}

function seek(video: HTMLVideoElement, seconds: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const finish = () => {
      video.onloadedmetadata = video.onseeked = video.onerror = null;
      signal.removeEventListener('abort', finish);
      if (signal.aborted || video.error) reject(signal.reason ?? video.error);
      else resolve();
    };
    signal.addEventListener('abort', finish, { once: true });
    video.onseeked = video.onerror = finish;
    const jump = () => { video.currentTime = seconds; };
    if (video.readyState) jump();
    else video.onloadedmetadata = jump;
  });
}

export async function suggestCrop(url: string, start: number, end: number, order: number, scramble: string, signal: AbortSignal) {
  const baseUrl = new URL(VIDEO_RECON_ASSETS, location.href).href;
  const { bbox }: ModelManifest = await (await fetch(baseUrl + 'models/detector.json', { signal })).json();
  const [{ bytes }, gpu] = await Promise.all([loadModelBytes(baseUrl, bbox, () => {}), hasWebGpuAdapter(navigator.gpu)]);
  signal.throwIfAborted();
  const video = document.createElement('video');
  video.muted = video.playsInline = true;
  video.preload = 'auto';
  video.src = url;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const workers: Worker[] = [];
  // Keep one GPU session. A bbox WASM session is single-threaded, so two
  // independent frames can run concurrently on machines with enough cores.
  const lanes = !gpu && navigator.hardwareConcurrency >= 8 ? 2 : 1;
  const pending: Promise<Sample[]>[] = [];
  let useGpu = gpu;
  async function infer(lane: number, pixels: Uint8ClampedArray, t: Transform, index: number): Promise<Sample[]> {
    signal.throwIfAborted();
    if (!workers[lane]) {
      const worker = createVideoWorker('inference');
      workers[lane] = worker;
      worker.postMessage({ type: 'init-bbox', baseUrl, backend: useGpu ? 'webgpu' : 'wasm', model: bytes } satisfies DetectorInput);
    }
    const worker = workers[lane];
    const raw = await new Promise<Float32Array | undefined>(resolve => {
      const fail = () => finish(undefined);
      const finish = (data?: Float32Array) => {
        signal.removeEventListener('abort', fail);
        resolve(data);
      };
      signal.addEventListener('abort', fail, { once: true });
      worker.onerror = worker.onmessageerror = fail;
      worker.onmessage = event => finish(event.data);
      const values = rgbaToChw(pixels);
      const shape = [1, 3, t.inputHeight, t.inputWidth];
      worker.postMessage({ type: 'bbox', values, shape } satisfies DetectorInput, [values.buffer]);
    });
    signal.throwIfAborted();
    if (raw?.length) return candidates(raw, pixels, t, index);
    if (!useGpu) throw new Error('Crop detector unavailable');
    worker.terminate();
    workers.length = 0; // The GPU path always has a single worker.
    useGpu = false;
    return infer(lane, pixels, t, index);
  }
  try {
    const tracks: Track[] = [];
    await seek(video, start, signal);
    const t = letterbox(video.videoWidth, video.videoHeight, bbox.size, false, bbox.rect ? bbox.stride : 0);
    canvas.width = t.inputWidth;
    canvas.height = t.inputHeight;
    ctx.fillStyle = `rgb(${EXCLUSION_GRAY} ${EXCLUSION_GRAY} ${EXCLUSION_GRAY})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const times = sampleTimes(start, end);
    for (const [index, time] of times.entries()) {
      signal.throwIfAborted();
      if (index) await seek(video, time, signal);
      // Decode the next sample while the previous prediction runs. Consume
      // results in timestamp order, even if the second worker finishes first.
      if (pending.length === lanes) append(tracks, await pending.shift()!);
      ctx.drawImage(video, t.padX, t.padY, t.resizedWidth, t.resizedHeight);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      pending.push(infer(index % lanes, pixels, t, index).catch(() => []));
    }
    for (const hits of await Promise.all(pending)) append(tracks, hits);
    signal.throwIfAborted();
    return rank(tracks, t.resizedWidth, t.resizedHeight, order, scramble, times.length);
  } finally {
    for (const worker of workers) worker.terminate();
    video.removeAttribute('src');
    video.load();
  }
}
