import type { Kernel } from './kernel';
import { clip, delta, ImageOps, quantile, round } from './vision';
import type { Box } from './tracking';

export class Observations {
  private detail?: Uint8Array;
  private tiny?: Uint8Array;
  readonly change: number[] = [];
  constructor(
    private readonly images: ImageOps,
    private readonly opencv = false,
  ) {}
  append(data: Uint8ClampedArray, width: number) {
    const bgr = this.images.convert(data, width, this.images.cv.COLOR_RGBA2BGR);
    const frame = this.images.resize(
      bgr,
      width,
      width,
      320,
      320,
      width >= 320 ? 'area' : this.opencv ? 'linear' : 'arm',
    );
    const tiny = this.images.resize(frame, 320, 320, 80, 80);
    if (this.tiny) this.change.push(Number(delta(tiny, this.tiny).toFixed(3)));
    this.tiny = tiny;
    return (this.detail = frame);
  }
  gray(data = this.detail!) {
    return this.images.convert(this.images.resize(data, 320, 320, 160, 160), 160, this.images.cv.COLOR_BGR2GRAY);
  }
  preview(index: number, time: number) {
    return this.images.preview(this.detail!, 320, 320, index, time);
  }
}

type Read = (i: number) => Uint8Array;
export function calibrate(images: ImageOps, kernel: Kernel, n: number, read: Read) {
  const count = Math.min(120, n),
    samples = count * 32 * 32;
  const bgr = new Uint8Array((samples + 32768) * 3);
  let k = 0;
  for (let i = 0; i < count; i++) {
    const image = read(i === count - 1 ? n - 1 : Math.floor(i * ((n - 1) / (count - 1))));
    for (let y = 80; y < 240; y += 5)
      for (let x = 80; x < 240; x += 5) {
        const m = (320 * y + x) * 3;
        bgr[k++] = image[m];
        bgr[k++] = image[m + 1];
        bgr[k++] = image[m + 2];
      }
  }
  for (let word = 0; word < 32768; word++) for (const bit of [10, 5, 0]) bgr[k++] = ((word >> bit) & 31) * 8 + 4;
  const hsv = images.convert(bgr, 1024, images.cv.COLOR_BGR2HSV);
  return new Uint8Array(kernel.run('calibrate', hsv, new Uint16Array(32768), samples).buffer);
}

// Camera-space median sampled only for grouped high-order searches.
export function background(images: ImageOps, boxes: Box[], read: Read) {
  const n = boxes.length;
  const low = [0, 1].map((k) => Math.min(...boxes.map((p) => p[k])));
  const span = [0, 1].map((k) => Math.max(...boxes.map((p) => p[k] + p[2])) - low[k]);
  const scale = Math.min(160 / quantile(boxes.map((p) => p[2])), 480 / Math.max(...span));
  const [w, h] = span.map((v) => Math.ceil(v * scale) + 3);
  const out = new Uint8Array(16 + 12 * n + w * h * 4);
  new Int32Array(out.buffer, 0, 4).set([18011, n, w, h]);
  const anchors = boxes.map(([x, y, d]) => [(x - low[0]) * scale, (y - low[1]) * scale, d * scale]);
  new Float32Array(out.buffer, 16, n * 3).set(anchors.flat());
  const indices = new Set(Array.from({ length: 81 }, (_, i) => round(i * ((n - 1) / 80))));
  const crops = Array.from(indices, (i) => {
    const [x, y, s] = anchors[i].map(round),
      d = Math.max(1, s);
    return { x, y, d, data: images.resize(read(i), 320, 320, d, d) };
  });
  const channels = [0, 1, 2].map(() => new Uint8Array(crops.length));
  const ordered = new Uint8Array(crops.length);
  let pos = 16 + 12 * n;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let count = 0,
        stable = 0;
      for (const { x, y, d, data } of crops) {
        if (i < x || j < y || i >= x + d || j >= y + d) continue;
        const at = ((j - y) * d + i - x) * 3;
        for (let k = 0; k < 3; k++) channels[k][count] = data[at + k];
        count++;
      }
      for (let k = 0; k < 3; k++) {
        ordered.set(channels[k]);
        out[pos + k] = count ? ordered.subarray(0, count).sort()[count >> 1] : 255;
      }
      for (let t = 0; t < count; t++) if (channels.every((c, k) => Math.abs(c[t] - out[pos + k]) <= 18)) stable++;
      out[pos + 3] = 255 * clip((stable / Math.max(1, count) - 0.52) / 0.34) * clip((count - 6) / 9);
      pos += 4;
    }
  return out;
}
