import type { PixelCrop } from '../engine/source-crop';
import type { PuzzleGeometry } from './geometry';
import { gridRGB } from './grid-observation';
import type { CubePoseEstimate } from './locator-pose';
import { facing, project, type CameraPose } from './projection';
import type { CubePreview, PixelFrame } from './types';

export type ObserveCube = (
  time: number, width: number, pose: CameraPose, state?: Uint8Array, reverse?: boolean,
) => void;

/** Downsample only the selected pixels. Never retain the decoder's buffer. */
export function previewPixels(frame: PixelFrame, limit: number, crop?: PixelCrop) {
  const { width, height } = crop ?? frame;
  const left = crop?.x ?? 0, top = crop?.y ?? 0;
  const scale = Math.min(1, limit / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
  const pixels = new Uint8ClampedArray(w * h * 4);
  for (let y = 0, i = 0; y < h; y++) {
    const row = (top + Math.floor((y + .5) * height / h)) * frame.width + left;
    for (let x = 0; x < w; x++) {
      const j = 4 * (row + Math.floor((x + .5) * width / w));
      pixels[i++] = frame.data[j]; pixels[i++] = frame.data[j + 1]; pixels[i++] = frame.data[j + 2]; pixels[i++] = 255;
    }
  }
  return { time: frame.time, data: pixels, width: w, height: h };
}

/** Once decoded, retain at most 80 small pictures (< 12 MiB) solely for
 * displaying the solver's later observations. A missing timestamp is
 * skipped, never paired with an image of a different move. */
export function previewSamples(duration: number, puzzle: PuzzleGeometry, display: (v: CubePreview) => void) {
  const frames = new Map<number, PixelFrame>();
  let next = -Infinity, updated = -Infinity, direction = 0;
  function add(frame: PixelFrame) {
    const { time } = frame;
    if (time < next || frames.size >= 80) return;
    next = time + Math.max(.08, duration / 80);
    frames.set(time, previewPixels(frame, 192));
  }
  const observe: ObserveCube = (time, width, pose, state, reverse) => {
    const frame = frames.get(time);
    const current = state ? reverse ? -1 : 1 : 0;
    if (!frame || !(width > 0 && pose.scale > 0) || (current === direction && performance.now() - updated < 100)) return;
    direction = current;
    const k = frame.width / width;
    const sample = observePreview(frame, {
      x: pose.x * k, y: pose.y * k, scale: pose.scale * k, right: pose.right, up: pose.up,
      toward: pose.toward, perspective: pose.perspective,
    }, puzzle);
    if (state) {
      sample.state = state.join('');
      sample.candidate = true;
      sample.reverse = !!reverse;
    }
    updated = performance.now();
    display(sample);
  };
  return { add, observe };
}

/** Both browser and native tracking use the same threshold before drawing a grid. */
export function trackingPreview(frame: PixelFrame, pose: CubePoseEstimate | undefined, puzzle: PuzzleGeometry) {
  if (pose && pose.confidence > .45) return observePreview(frame, pose, puzzle);
}

/** Read only the currently visible cells. Unobserved colours remain blank.
 * Do not retain the video frame, or use the display as search evidence. */
export function observePreview(frame: PixelFrame, pose: CameraPose, puzzle: PuzzleGeometry): CubePreview {
  const order = Number(puzzle.id[0]);
  const { width, height, data, time } = frame;
  const extent = pose.scale * 5.6;
  const left = pose.x - extent / 2, top = pose.y - extent / 2;
  const rgb = new Uint8Array(160 * 160 * 3);
  for (let y = 0, i = 0; y < 160; y++) {
    const row = Math.floor(top + extent * (y + .5) / 160);
    for (let x = 0; x < 160; x++, i += 3) {
      const col = Math.floor(left + extent * (x + .5) / 160);
      if (col < 0 || col >= width || row < 0 || row >= height) continue;
      const k = (row * width + col) * 4;
      rgb[i] = data[k]; rgb[i + 1] = data[k + 1]; rgb[i + 2] = data[k + 2];
    }
  }
  const state = puzzle.slots.map(({ center, normal }) => {
    if (facing(pose, center, normal) < .09) return '-';
    const [x, y] = project(pose, center);
    const votes = [0, 0, 0, 0, 0, 0], step = pose.scale * .46 / order;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const a = Math.floor(x + i * step), b = Math.floor(y + j * step);
      if (a < 0 || b < 0 || a >= width || b >= height) continue;
      const k = (b * width + a) * 4;
      const code = gridRGB(data[k], data[k + 1], data[k + 2]);
      if ((code & 15) < 6) votes[code & 15] += code >> 8;
    }
    const best = Math.max(...votes);
    return best > 320 ? votes.indexOf(best) : '-';
  }).join('');
  let bytes = '';
  for (let i = 0; i < rgb.length; i += 4096) bytes += String.fromCharCode(...rgb.subarray(i, i + 4096));
  return { time, rgb: btoa(bytes), reverse: false, state, candidate: false,
    pose: { right: pose.right, up: pose.up, toward: pose.toward, perspective: pose.perspective,
      scale: pose.scale / extent, x: .5, y: .5 } };
}

