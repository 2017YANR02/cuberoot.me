import type { Kernel } from './kernel';
import type { createJpeg } from './jpeg';
import {
  activeTarget,
  dist,
  maxIndex,
  position,
  reliable,
  size,
  square,
  Trajectory,
  type Box,
  type Detection,
  type Region,
} from './tracking';
import { clip, crop, ImageOps, quantile, round } from './vision';

type Source = { width: number; height: number; fps: number };
export type Track = {
  source: Source;
  first: number;
  time: number[];
  measurement: number[][];
  samples: number[];
  boxes: Box[];
  stableBoxes?: Box[];
  medianWidth: number;
  samplingScale: number;
};
export type Selection = {
  display: number[];
  sensor?: number[];
  first: number;
  last: number;
  frames: number;
  selectedStart?: number;
  exclusionGray: number;
  summary?: {
    width: number;
    height: number;
    coverage: number;
    samples: number;
    center: { x: number; y: number };
    scale: number;
    distractor?: number;
  };
};
type Transform = { x: number; y: number; dx: number; dy: number; scale: number; image?: Uint8Array };
type Jpeg = Awaited<ReturnType<typeof createJpeg>>;

function regionForSelection(prior: Detection[], s: Selection, width: number, height: number, threshold: number) {
  let area = reliable(prior, width, height, threshold);
  const [ox, oy] = s.sensor ?? [0, 0],
    [w, h] = s.display;
  const inside = (x: number, y: number) => x >= ox && y >= oy && x < ox + w && y < oy + h;
  if (area && !inside(area.center.x, area.center.y)) area = undefined;
  const pilot = s.summary;
  if (pilot && pilot.coverage >= 0.65 && pilot.samples >= 25) {
    const sx = w / pilot.width,
      sy = h / pilot.height;
    const x = ox + pilot.center.x * sx,
      y = oy + pilot.center.y * sy,
      typical = pilot.scale * 0.5 * (sx + sy),
      unit = 1.35 * typical;
    if (
      inside(x, y) &&
      unit >= 16 &&
      (!area ||
        (Math.hypot(x - area.center.x, y - area.center.y) >= 1.65 * Math.max(unit, area.medianWidth) &&
          ((pilot.distractor ?? 0) >= 0.25 || area.medianWidth > 2 * typical)))
    ) {
      const pad = 2.45 * unit,
        l = Math.max(0, round(x - pad)),
        t = Math.max(0, round(y - pad));
      area = {
        center: { x, y },
        medianWidth: unit,
        pilot: true,
        area: [l, t, Math.min(width, round(x + pad)) - l, Math.min(height, round(y + pad)) - t],
      };
    }
  }
  if (!area) throw Error(s.sensor ? 'No subject in selection' : 'No stable track');
  if (s.sensor) for (const p of prior) if (!inside(p[0], p[1])) p.fill(0);
  return area;
}

function correctSpare(
  boxes: Box[],
  time: number[],
  stride: number,
  scale: number,
  region: Region,
  prior: Detection[],
  measured: number[][],
  width: number,
  height: number,
) {
  const peak = region.peak!,
    unit = region.medianWidth,
    w = unit / scale;
  const centers = prior.map((_, i) => position(boxes[i * stride]));
  const full = prior.map(([x, y]) => [x / scale, y / scale]);
  const valid = prior.map(
    (p) => p[4] > 0.28 && dist(p, peak) < 1.18 * unit && size(p) < 1.65 * unit && size(p) > 0.53 * unit,
  );
  const far = centers.map(
    (p) =>
      dist(
        p,
        peak.map((v) => v / scale),
      ) / w,
  );
  const fallback = measured.map((p) => p[4] === 4);
  const runs: number[][] = [];
  for (let i = 0; i < prior.length; i++)
    if (valid[i] && dist(centers[i], full[i]) > 0.86 * w && (far[i] > 1.03 || fallback[i])) {
      if (i - (runs.at(-1)?.at(-1) ?? -10) > 4) runs.push([]);
      runs.at(-1)!.push(i);
    }
  const mix = (a: number[], b: number[], t: number) => a.map((v, k) => v + (b[k] - v) * t);
  for (const run of runs) {
    let a = run[0],
      b = run.at(-1)!;
    if (run.length < 2 || b - a + 1 > run.length * 1.85 || quantile(run.map((j) => prior[j][4])) < 0.48) continue;
    const extend = (i: number, j: number) =>
      !valid[i] && (far[i] > 1 || fallback[i]) && dist(centers[i], centers[j]) < 0.33 * w;
    for (let k = 0; k < 3; k++) {
      if (a > 1 && extend(a - 1, a)) a--;
      if (b + 2 < prior.length && extend(b + 1, b)) b++;
    }
    if (
      a < 2 ||
      b >= prior.length - 2 ||
      Math.max(dist(centers[a - 1], centers[a]), dist(centers[b + 1], centers[b])) < 0.47 * w
    )
      continue;
    const keep: number[] = [];
    for (let i = Math.max(0, a - 4); i < Math.min(b + 5, prior.length); i++) if (valid[i]) keep.push(i);
    if (!keep.length || keep.some((v, j) => j && v - keep[j - 1] > 6)) continue;
    const path = [centers[a - 1]];
    for (let i = a, j = 0; i <= b; i++) {
      while (j + 1 < keep.length && keep[j + 1] <= i) j++;
      const l = keep[j],
        r = keep[j + 1];
      path.push(
        i <= l || r === undefined
          ? full[l]
          : mix(full[l], full[r], (time[i * stride] - time[l * stride]) / (time[r * stride] - time[l * stride])),
      );
    }
    path.push(centers[b + 1]);
    if (path.some((v, j) => j && dist(v, path[j - 1]) > 1.05 * w)) continue;
    for (let i = a; i <= b; i++)
      centers[i] = [0, 1].map((k) => 0.18 * path[i - a][k] + 0.64 * path[i - a + 1][k] + 0.18 * path[i - a + 2][k]);
    for (let i = (a - 1) * stride + 1; i < (b + 1) * stride; i++) {
      const j = Math.floor(i / stride),
        l = j * stride,
        d = boxes[i][2];
      const [x, y] = mix(centers[j], centers[j + 1], (time[i] - time[l]) / (time[l + stride] - time[l]));
      boxes[i] = square(x - d / 2, y - d / 2, d, width, height);
    }
  }
}

export class Survey {
  readonly stride: number;
  readonly width: number;
  readonly height: number;
  private readonly scale: number;
  private region?: Region;
  private prior: Detection[] = [];
  private readonly pending = new Map<number, Transform>();
  private readonly saved: Uint8Array[] = [];
  private groups: Detection[][] = [];
  private readonly track: Trajectory;
  constructor(
    private readonly images: ImageOps,
    private readonly kernel: Kernel,
    private readonly info: Source,
    private readonly times: number[],
    private readonly threshold: number,
    private readonly jpeg?: Jpeg,
    private readonly selection?: Selection,
    private readonly linear = false,
  ) {
    const { width, height, fps } = info;
    this.stride = selection ? 1 : Math.max(1, round(fps / 25));
    if (Math.ceil(times.length / this.stride) < 60) throw Error('Expected a full solve');
    this.scale = selection ? 1 : Math.min(1, 1152 / Math.max(width, height));
    this.width = selection ? width : round((width * this.scale) / 2) * 2;
    this.height = selection ? height : round((height * this.scale) / 2) * 2;
    this.track = new Trajectory(images, kernel, this.width, this.height);
  }
  tensor(index: number, pixels?: Uint8ClampedArray) {
    const { width, height, images, region, selection } = this;
    const image = pixels
      ? images.convert(pixels, width, images.cv.COLOR_RGBA2BGR)
      : this.jpeg!.decode(this.saved[index], false);
    if (!region && this.jpeg) this.saved.push(this.jpeg.encode(image, width, height));
    const [x, y, w, h] = region?.area ?? [0, 0, width, height];
    const scale = 640 / Math.max(w, h),
      fw = round(w * scale),
      fh = round(h * scale);
    const nw = Math.ceil(fw / 32) * 32,
      nh = Math.ceil(fh / 32) * 32,
      dx = (nw - fw) >> 1,
      dy = (nh - fh) >> 1;
    const mode = !region && selection ? 'linear' : scale < 1 ? 'area' : this.linear ? 'linear' : 'arm';
    const small = images.resize(crop(image, width, [x, y, w, h]), w, h, fw, fh, mode);
    const plane = nw * nh,
      factor = Math.fround(1 / 255);
    const values = new Float32Array(3 * plane).fill(114 * factor);
    for (let row = 0; row < fh; row++)
      for (let col = 0; col < fw; col++) {
        const i = (row + dy) * nw + col + dx,
          k = 3 * (row * fw + col);
        values[i] = small[k + 2] * factor;
        values[i + plane] = small[k + 1] * factor;
        values[i + plane * 2] = small[k] * factor;
      }
    if (region && selection?.sensor) {
      const [ox, oy] = selection.sensor,
        [sw, sh] = selection.display;
      for (let j = 0; j < height; j++) {
        const start = 3 * j * width;
        if (j < oy || j >= oy + sh) image.fill(selection.exclusionGray, start, start + 3 * width);
        else {
          image.fill(selection.exclusionGray, start, start + 3 * ox);
          image.fill(selection.exclusionGray, start + 3 * (ox + sw), start + 3 * width);
        }
      }
    }
    this.pending.set(index, { x, y, dx, dy, scale, image: region ? image : undefined });
    return { values, shape: [1, 3, nh, nw] };
  }
  receive(index: number, values: Float32Array) {
    const { x, y, dx, dy, scale, image } = this.pending.get(index)!;
    this.pending.delete(index);
    const n = values.length / 5,
      scores = values.subarray(4 * n);
    if (!Number.isInteger(n) || !n) throw Error('Malformed detector output');
    if (!this.region && this.selection) {
      const k = maxIndex(scores),
        ratio = Math.max(this.width, this.height) / 640;
      this.prior.push([
        (values[k] - dx) * ratio,
        (values[k + n] - dy) * ratio,
        values[k + 2 * n] * ratio,
        values[k + 3 * n] * ratio,
        scores[k],
      ]);
      return;
    }
    const group: Detection[] = [];
    const sensor = this.selection?.sensor;
    // Keep the best candidate even below threshold, then the strongest distinct boxes.
    const order: number[] = [];
    let best = -1;
    for (let i = 0; i < n; i++) {
      if (sensor) {
        const [w, h] = this.selection!.display;
        const u = dx + (sensor[0] - x) * scale,
          v = dy + (sensor[1] - y) * scale;
        if (values[i] < u || values[i] >= u + w * scale || values[i + n] < v || values[i + n] >= v + h * scale)
          continue;
      }
      if (best < 0 || scores[i] > scores[best]) best = i;
      if (scores[i] >= 0.015) order.push(i);
    }
    if (!order.length && best >= 0) order.push(best);
    for (const i of order.sort((a, b) => scores[b] - scores[a]).slice(0, 160)) {
      const p: Detection = [
        (values[i] - dx) / scale + x,
        (values[i + n] - dy) / scale + y,
        values[i + 2 * n] / scale,
        values[i + 3 * n] / scale,
        scores[i],
      ];
      if (group.some((q) => dist(p, q) < 0.25 * Math.max(size(p), size(q)))) continue;
      group.push(p);
      if (group.length === 7) break;
    }
    if (!this.region) this.groups.push(group);
    else {
      if (this.selection) for (const p of group) for (let i = 0; i < 5; i++) p[i] = Number(p[i].toFixed(5));
      this.track.add(this.region, this.prior[index], group, image!);
    }
  }
  preview(index: number, time: number) {
    if (!this.jpeg) return;
    // A stationary spare can have the highest detector confidence. Use
    // the same motion estimate as the full survey, limited to recent frames.
    if (!this.region && index < 5) return;
    const detection = this.region ? this.prior[index] : this.active(Math.max(0, index - 17)).prior.at(-1);
    if (detection)
      return this.images.preview(
        this.jpeg.decode(this.saved[index], false),
        this.width,
        this.height,
        index * this.stride,
        time,
        detection,
      );
  }
  private active(start: number) {
    return activeTarget(
      this.images,
      start ? this.groups.slice(start) : this.groups,
      (i) => this.jpeg!.decode(this.saved[start + i], true),
      this.width,
      this.height,
      this.threshold,
    );
  }
  select() {
    if (this.pending.size) throw Error('Incomplete survey');
    if (this.selection) {
      if (this.prior.length !== this.selection.last - this.selection.first) throw Error('Missing camera frame');
      this.region = regionForSelection(this.prior, this.selection, this.width, this.height, this.threshold);
    } else {
      const active = this.active(0);
      this.prior = active.prior;
      this.region = active.region;
      this.groups = [];
    }
  }
  finish() {
    const { region, selection, scale, stride, times, info, prior } = this;
    if (!region) throw Error('Missing detector region');
    const result = this.track.finish(region);
    this.saved.length = 0;
    if (result.frameCount !== prior.length) throw Error('Incomplete trajectory');
    const medianWidth = result.medianRawWidth / scale;
    if (selection) {
      const start = selection.selectedStart ?? 0,
        n = selection.frames;
      if (start < 0 || start + n > result.frameCount) throw Error('Incomplete camera context');
      const boxes = result.boxes.slice(start, start + n),
        measured = result.measured.slice(start, start + n);
      if (selection.sensor) {
        const [x, y] = selection.sensor,
          [w, h] = selection.display;
        for (const p of measured) {
          p[0] -= x;
          p[1] -= y;
        }
        for (const box of boxes) Object.assign(box, square(box[0] - x, box[1] - y, Math.min(w, h, box[2]), w, h));
      }
      return { ...result, boxes, measured, medianWidth, z: n, frameCount: n };
    }
    const { width, height } = info;
    const loc = result.boxes.map(([x, y, d]) => [
      x * (width / this.width),
      y * (height / this.height),
      d * (1 / scale),
    ]);
    const samples = loc.map((_, i) => i * stride);
    const positions = () => {
      const data = new Float64Array(times.length + loc.length * 3);
      data.set(times);
      loc.forEach((p, i) => data.set(p, times.length + 3 * i));
      const coords = this.kernel.run('interpolate', data, new Int32Array(times.length * 3), times.length, stride);
      const boxes = times.map((_, i) =>
        square(coords[3 * i], coords[3 * i + 1], clip(coords[3 * i + 2], 8, Math.min(width, height)), width, height),
      );
      correctSpare(boxes, times, stride, scale, region, prior, result.measured, width, height);
      return boxes;
    };
    const view: Track = {
      source: info,
      first: 0,
      time: times,
      measurement: result.measured,
      samples,
      boxes: positions(),
      medianWidth,
      samplingScale: scale,
    };
    const centers = loc.map(position);
    let changed = false;
    for (let i = 2; i + 2 < loc.length; i++) {
      const a = centers[i - 1],
        b = centers[i + 1],
        dt = times[samples[i + 1]] - times[samples[i - 1]];
      if (
        dt <= 0 ||
        dt > 0.12 ||
        dist(a, b) >= 0.45 * medianWidth ||
        dist(a, centers[i - 2]) >= 0.4 * medianWidth ||
        dist(b, centers[i + 2]) >= 0.4 * medianWidth
      )
        continue;
      const alpha = (times[samples[i]] - times[samples[i - 1]]) / dt;
      const chord = a.map((v, k) => v + (b[k] - v) * alpha);
      if (dist(centers[i], chord) <= 0.9 * medianWidth) continue;
      for (let k = 0; k < 2; k++) loc[i][k] = chord[k] - 0.5 * loc[i][2];
      changed = true;
    }
    if (changed) view.stableBoxes = positions();
    return view;
  }
}
