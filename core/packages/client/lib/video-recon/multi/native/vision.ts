import { VIDEO_RECON_ASSETS } from '../../engine/worker-assets';
import { linearBgr } from './resize';

type Size = { width: number; height: number };
type Mat = { create(rows: number, cols: number, type: number): void; data: Uint8Array; delete(): void };
interface Cv {
  Mat: new () => Mat;
  CV_8UC1: number;
  CV_8UC3: number;
  CV_8UC4: number;
  CV_32FC2: number;
  CV_32FC1: number;
  INTER_AREA: number;
  INTER_LINEAR: number;
  DISOpticalFlow_PRESET_MEDIUM: number;
  COLOR_BGR2GRAY: number;
  COLOR_BGR2RGBA: number;
  COLOR_RGBA2BGR: number;
  COLOR_BGR2HSV: number;
  DISOpticalFlow: new (preset: number) => {
    setFinestScale(v: number): void;
    setPatchSize(v: number): void;
    setPatchStride(v: number): void;
    setVariationalRefinementIterations(v: number): void;
    setGradientDescentIterations(v: number): void;
    calc(a: Mat, b: Mat, result: Mat): void;
    delete(): void;
  };
  cvtColor(src: Mat, dst: Mat, code: number): void;
  resize(src: Mat, dst: Mat, size: Size, fx: number, fy: number, mode: number): void;
  remap(src: Mat, dst: Mat, coords: Mat, empty: Mat, mode: number): void;
  getRectSubPix(src: Mat, size: Size, center: { x: number; y: number }, dst: Mat): void;
  GaussianBlur(src: Mat, dst: Mat, size: Size, sigma: number, sigmaY: number, border: number): void;
  calcOpticalFlowPyrLK(
    a: Mat,
    b: Mat,
    points: Mat,
    shifted: Mat,
    ok: Mat,
    error: Mat,
    size: Size,
    level: number,
    criteria: { type: number; maxCount: number; epsilon: number },
  ): void;
}
let instance: Promise<Cv> | undefined;
export function loadVision() {
  const path = VIDEO_RECON_ASSETS + 'nxn/dis.mjs';
  return (instance ??= import(path).then((m) => m.default()));
}

export const clip = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(v, hi));
export function round(v: number) {
  const r = Math.round(v);
  return r - v === 0.5 && r % 2 ? r - 1 : r;
}
export function quantile(values: number[], q = 0.5) {
  if (!values.length) throw Error('Empty sample');
  const a = values.toSorted((x, y) => x - y),
    pos = (a.length - 1) * q,
    i = Math.floor(pos);
  return a[i] + (a[Math.ceil(pos)] - a[i]) * (pos - i);
}
export function delta(a: Uint8Array, b: Uint8Array) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}
export class ImageOps {
  constructor(readonly cv: Cv) {}

  // Never retain a Mat view across a WASM allocation or asynchronous task.
  using<T>(
    action: (
      mat: (data?: Uint8Array | Uint8ClampedArray | Float32Array, w?: number, h?: number, type?: number) => Mat,
    ) => T,
  ) {
    const pool: Mat[] = [];
    try {
      return action((pixels, w, h, type) => {
        const m = new this.cv.Mat();
        pool.push(m);
        if (pixels) {
          if (!w || !h || type === undefined) throw Error('Missing image dimensions');
          m.create(h, w, type);
          if (m.data.byteLength !== pixels.byteLength) throw Error('Invalid image dimensions');
          m.data.set(new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength));
        }
        return m;
      });
    } finally {
      for (const m of pool) m.delete();
    }
  }
  convert(data: Uint8Array | Uint8ClampedArray, width: number, code: number) {
    const rgba = code === this.cv.COLOR_RGBA2BGR;
    return this.using((mat) => {
      const input = mat(data, width, data.length / width / (rgba ? 4 : 3), rgba ? this.cv.CV_8UC4 : this.cv.CV_8UC3);
      const out = mat();
      this.cv.cvtColor(input, out, code);
      return out.data.slice();
    });
  }
  resize(
    data: Uint8Array,
    w: number,
    h: number,
    width: number,
    height: number,
    mode: 'area' | 'linear' | 'arm' = 'area',
  ) {
    if (w === width && h === height) return data;
    if (mode === 'arm') return linearBgr(data, w, h, width, height);
    return this.using((mat) => {
      const src = mat(data, w, h, this.cv.CV_8UC3),
        out = mat();
      this.cv.resize(src, out, { width, height }, 0, 0, mode === 'area' ? this.cv.INTER_AREA : this.cv.INTER_LINEAR);
      return out.data.slice();
    });
  }
  preview(data: Uint8Array, w: number, h: number, index: number, time: number, detection?: number[]) {
    let size = 0;
    if (detection) {
      const [x, y, a, b, confidence] = detection;
      if (confidence < 0.06 || Math.min(a, b) < 8 || x < 0 || x >= w || y < 0 || y >= h) return;
      const width = Math.min(Math.max(w, h), round(1.6 * Math.max(a, b)));
      data = this.using((mat) => {
        const out = mat();
        this.cv.getRectSubPix(mat(data, w, h, this.cv.CV_8UC3), { width, height: width }, { x, y }, out);
        return out.data.slice();
      });
      w = h = width;
      size = (160 * Math.max(a, b)) / width;
    }
    const bytes = new Uint8Array(16 + 160 * 160 * 4),
      header = new DataView(bytes.buffer);
    header.setUint32(0, index, true);
    header.setFloat64(4, time, true);
    header.setFloat32(12, size, true);
    bytes.set(this.convert(this.resize(data, w, h, 160, 160), 160, this.cv.COLOR_BGR2RGBA), 16);
    return bytes;
  }
}

export function crop(data: Uint8Array, width: number, [x, y, w, h]: number[]) {
  if (w === width && !x && !y && data.length === w * h * 3) return data;
  const out = new Uint8Array(w * h * 3);
  for (let j = 0; j < h; j++) {
    const i = ((y + j) * width + x) * 3;
    out.set(data.subarray(i, i + w * 3), j * w * 3);
  }
  return out;
}

// Each pair starts with empty flow estimates, including across worker batches.
export function createFlow(images: ImageOps) {
  const { cv } = images;
  const dis = new cv.DISOpticalFlow(cv.DISOpticalFlow_PRESET_MEDIUM);
  dis.setFinestScale(0);
  dis.setPatchSize(8);
  dis.setPatchStride(4);
  dis.setVariationalRefinementIterations(1);
  dis.setGradientDescentIterations(10);
  const stride = 160 * 160,
    count = 40 * 40;
  const coord = new Float32Array(count * 2);
  const f = Math.fround;
  return {
    destroy() {
      dis.delete();
    },
    batch(data: Uint8Array) {
      if (!data.length || data.length % stride) throw Error('Incomplete flow pair');
      const result = new Int16Array((data.length / stride - 1) * count * 6);
      let offset = 0;
      for (let start = 0; start + stride < data.length; start += stride)
        images.using((mat) => {
          const a = mat(data.subarray(start, start + stride), 160, 160, cv.CV_8UC1);
          const b = mat(data.subarray(start + stride, start + 2 * stride), 160, 160, cv.CV_8UC1);
          const forward = mat(),
            backward = mat(),
            empty = mat();
          dis.calc(a, b, forward);
          dis.calc(b, a, backward);
          function pack(field: Mat, inverse: Mat, input: Mat, target: Mat) {
            const flow = new Float32Array(field.data.slice().buffer);
            for (let i = 0; i < count; i++) {
              const x = 1 + 4 * (i % 40),
                y = 1 + 4 * Math.floor(i / 40),
                k = 2 * (160 * y + x);
              coord[2 * i] = x + flow[k];
              coord[2 * i + 1] = y + flow[k + 1];
            }
            const coords = mat(coord, 40, 40, cv.CV_32FC2),
              remap = mat(),
              photo = mat();
            cv.remap(inverse, remap, coords, empty, cv.INTER_LINEAR);
            cv.remap(target, photo, coords, empty, cv.INTER_LINEAR);
            const back = new Float32Array(remap.data.slice().buffer),
              p = input.data,
              q = photo.data;
            for (let i = 0; i < count; i++) {
              const k = (1 + 4 * Math.floor(i / 40)) * 160 + 1 + 4 * (i % 40),
                x = flow[2 * k],
                y = flow[2 * k + 1];
              const u = f(back[2 * i] + x),
                v = f(back[2 * i + 1] + y);
              const err = f(f(u * u) + f(v * v)),
                d = (p[k] - q[i]) / 36;
              result[offset++] = clip(round(x * 16), -32767, 32767);
              result[offset++] = clip(round(y * 16), -32767, 32767);
              result[offset++] = round(255 / (f(1 + f(err * f(0.28))) * (1 + d * d)));
            }
          }
          pack(forward, backward, a, b);
          pack(backward, forward, b, a);
        });
      return new Uint8Array(result.buffer);
    },
  };
}
