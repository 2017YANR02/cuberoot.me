import type { Vec3 } from './geometry';
import type { GridFrame, GridRegion } from './grid-observation';
import type { CubePoseEstimate } from './locator-pose';
import { fitCubePoints, type PointConstraint } from './locator-refine-fit';
import { cross, dot, normalize, project, type CameraPose } from './projection';

type Image = Pick<GridFrame, 'width' | 'height' | 'ink' | 'light'>;
type Candidate = GridRegion & { pose: CubePoseEstimate };
interface Point { x: number; y: number }
interface Plane { color: number; corners: Point[]; area: number }
const axes: Vec3[] = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const seamPhase = Float64Array.from({ length: 15 }, (_, i) => Math.cos((i - 7) * Math.PI / 7));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const mean = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const turn = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

/** Row extrema suffice for the convex hull. Walk both monotone chains and
 * trim small bevels before matching two opposite traversals of a shared edge. */
function quadrilateral(first: Int32Array, last: Int32Array, top: number, bottom: number) {
  const hull: Point[] = [];
  for (const dy of [1, -1]) {
    const start = hull.length;
    for (let y = dy > 0 ? top : bottom; y >= top && y <= bottom; y += dy) {
      if (last[y] < first[y]) continue;
      const p = { x: (dy > 0 ? last[y] : first[y]) + .5, y: y + .5 };
      while (hull.length > start + 1 && turn(hull[hull.length - 2], hull[hull.length - 1], p) <= 0) hull.pop();
      hull.push(p);
    }
  }
  while (hull.length > 4) {
    let best = Infinity, index = 0;
    const n = hull.length;
    for (let i = 0; i < n; i++) {
      const loss = turn(hull[(i + n - 1) % n], hull[i], hull[(i + 1) % n]);
      if (loss < best) { best = loss; index = i; }
    }
    hull.splice(index, 1);
  }
  return hull;
}

/** Close only short, same-colour gaps across the plastic seams. Padding
 * makes each flood-fill step local even for a face touching the frame. */
function regions({ width: w, height: h, ink, light }: Image, n: number, size: number) {
  const gap = Math.max(2, Math.min(5, 1 + Math.round((size || .24 * Math.min(w, h)) / (5 * n))));
  const stride = w + 2 * gap, mask = new Uint8Array(stride * (h + 2 * gap));
  const tone = new Uint8Array(mask.length);
  let colors = 0, pixels = 0;
  for (let y = 0, i = 0; y < h; y++) {
    let k = stride * (y + gap) + gap;
    for (let x = 0; x < w; x++, i++, k++) {
      const code = ink[i];
      if (code >= 32 && (code & 15) < 6) {
        mask[k] = 1 + (code & 15);
        tone[k] = light[i];
        colors |= 1 << ((code & 15) % 3);
        pixels++;
      }
    }
  }
  if (!(colors & (colors - 1))) return;
  const queue = new Int32Array(pixels), seen = new Uint8Array(mask.length);
  return { mask, tone, queue, seen, gap, stride, w, h, size };
}

/** The first pass keeps brightness nearly constant inside each plane.
 * This separates a blue cube from a blue timer and white caps from a grey
 * logo. Only retry by hue when shadows split the face across several pieces. */
function planes(work: NonNullable<ReturnType<typeof regions>>, shaded: boolean) {
  const { mask, tone, queue, seen, gap, stride, w, h, size } = work;
  const dirs = [1, -1, stride, -stride], visit = shaded ? 2 : 1;
  const first = new Int32Array(h).fill(w), last = new Int32Array(h).fill(-1);
  const min = Math.max(16, size ? .04 * size * size : w * h / 5500);
  const result: Plane[] = [];
  for (let start = stride * gap; start < stride * (h + gap); start++) {
    const id = mask[start];
    if (!id || seen[start] === visit) continue;
    queue[0] = start;
    seen[start] = visit;
    let count = 1, sum = tone[start], top = h, bottom = -1, left = w, right = -1;
    for (let i = 0; i < count; i++) {
      const k = queue[i], x = k % stride - gap, y = Math.floor(k / stride) - gap;
      first[y] = Math.min(first[y], x); last[y] = Math.max(last[y], x);
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
      const level = sum / count;
      for (let z = 0; z < 4; z++) {
        const d = dirs[z];
        // Cross a one-pixel dark seam even when its hue survived. A
        // longer coloured run or a bright break usually belongs elsewhere.
        for (let t = 1, next = k + d; t <= gap; t++, next += d) {
          if (mask[next] !== id) {
            if (!shaded && mask[next] && t > 1) break;
            continue;
          }
          if (!shaded && Math.abs(tone[next] - level) > 9 + .06 * level) {
            if (t > 1 || tone[next] > level) break;
            continue;
          }
          if (seen[next] === visit) break;
          seen[next] = visit;
          sum += tone[next];
          queue[count++] = next;
          break;
        }
      }
    }
    const width = right - left + 1, height = bottom - top + 1;
    if (count >= min && width > 3 && height > 3 && count > width * height * .2 &&
      (!size || Math.max(width, height) < 2.25 * size)) {
      const corners = quadrilateral(first, last, top, bottom);
      const [a, b, c, d] = corners;
      const area = .5 * (turn(a, b, c) + turn(a, c, d));
      if (area >= min && count > .47 * area) result.push({ color: id - 1, corners, area });
    }
    if (top === bottom) { first[top] = w; last[top] = -1; }
    else { first.fill(w, top, bottom + 1); last.fill(-1, top, bottom + 1); }
  }
  // Bound pair enumeration even on a patterned mat.
  return result.sort((a, b) => b.area - a.area).slice(0, 32);
}

// A and B are shared by the +Z and +X faces. C,D and E,F are the
// respective outside corners. Opposite pairs C,F and D,E span the centre.
const world: Vec3[] = [
  [1.5, 1.5, 1.5], [1.5, -1.5, 1.5], [-1.5, 1.5, 1.5],
  [-1.5, -1.5, 1.5], [1.5, 1.5, -1.5], [1.5, -1.5, -1.5],
];
function camera(image: Image, points: Point[]) {
  const [a, b, c, d, e, f] = points;
  const row = (k: keyof Point, gain: number): Vec3 => [
    gain * (a[k] + b[k] - c[k] - d[k]) / 2, gain * (a[k] - b[k] + c[k] - d[k] + e[k] - f[k]) / 3,
    gain * (a[k] + b[k] - e[k] - f[k]) / 2,
  ];
  const h = row('x', 1), v = row('y', -1), right = normalize(h), toward = normalize(cross(h, v));
  if (toward[0] < .04 || toward[2] < .04) return;
  const scale = (Math.hypot(...h) + Math.hypot(...v)) / 6;
  const prior = { ...mean(mean(c, d), mean(e, f)), right, up: cross(toward, right), toward, scale, perspective: .012 };
  const pins: PointConstraint[] = points.map(({ x, y }, i) => ({ world: world[i], x, y, weight: 1 }));
  const clipped = points.some(({ x, y }) => Math.min(x, y, image.width - x, image.height - y) <= 1);
  // A cut-off vertex is an inequality along the cropped direction.
  // It still constrains the other coordinate and the visible face scale.
  const boundary = (p: number, q: number, end: number) => p <= 1 ? Math.min(p, q) : p >= end - 1 ? Math.max(p, q) : p;
  let pose: CameraPose | undefined = prior;
  for (let i = 0; i < (clipped ? 5 : 1); i++) {
    if (clipped) for (let j = 0; j < pins.length; j++) {
      const [x, y] = project(pose, pins[j].world);
      pins[j].x = boundary(points[j].x, x, image.width);
      pins[j].y = boundary(points[j].y, y, image.height);
    }
    pose = fitCubePoints(pose, pins, clipped ? 1 : 4, .55);
    if (!pose) return;
  }
  if (!(pose.scale >= 5) || pose.x < 0 || pose.y < 0 ||
    pose.x >= image.width || pose.y >= image.height ||
    Math.min(pose.toward[0], pose.toward[2]) < 1.5 * pose.perspective + .05) return;
  let loss = 0;
  for (const pin of pins) {
    const [x, y] = project(pose, pin.world);
    loss += pin.weight * Math.hypot(x - pin.x, y - pin.y);
  }
  return { pose, error: loss / (18 * pose.scale) };
}

/** Score all physically visible faces, including the third, whose colour
 * is fixed by the handedness of the two observed neighbours. Look for the
 * darker junctions between caps to reject plain logos and coloured signs. */
function evidence(image: Image, n: number, pose: CameraPose, colors: number[]) {
  const { width: w, height: h, ink, light } = image;
  let mass = 0, same = 0, seams = 0, taps = 0;
  for (let k = 0; k < 3; k++) {
    const sign = pose.toward[k] > 0 ? 1 : -1;
    const face = sign * pose.toward[k] - 1.5 * pose.perspective;
    if (face < .05) continue;
    const color = (colors[k] + (sign < 0 ? 3 : 0)) % 6;
    const v: [number, number, number] = [0, 0, 0];
    v[k] = sign * 1.5;
    const at = (a: number, b: number) => {
      v[(k + 1) % 3] = a * 3 / n - 1.5;
      v[(k + 2) % 3] = b * 3 / n - 1.5;
      const [x, y] = project(pose, v);
      return x < 0 || y < 0 || x >= w || y >= h ? -1 : Math.floor(y) * w + Math.floor(x);
    };
    let hit = 0, miss = 0, total = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const mid = at(i + .5, j + .5);
      if (mid < 0) continue;
      total++;
      if ((ink[mid] & 15) === color) hit++;
      // A warm white highlight can cross the yellow threshold. It can
      // support a third face, never establish the original pair.
      else if (k === 1 && color === 0 && (ink[mid] & 15) === 3 && light[mid] > 217) hit += .65;
      else if ((ink[mid] & 15) < 6) miss++;
      if (i === 0 || j === 0 || face < .4) continue;
      const joint = at(i, j);
      if (joint < w || joint >= w * (h - 1) || joint % w < 1 || joint % w >= w - 1) continue;
      const dark = Math.min(light[joint], light[joint + 1], light[joint - 1], light[joint + w], light[joint - w]);
      seams += Math.min(1, Math.max(0, (light[mid] - dark - 3) / 32));
      taps++;
    }
    if (k !== 1 && (total < .42 * n * n || hit < .5 * total || miss > .31 * total)) return;
    if (k === 1 && face > .32 && hit < .3 * total) return;
    same += face * (hit - .6 * miss);
    mass += face * total;
  }
  if (!mass || !taps || seams < .08 * taps || same < .57 * mass) return;
  return .72 * same / mass + .28 * Math.min(1, 2 * seams / taps);
}

/** Repeating dark seams distinguish an entire face from two solid bands
 * in the middle of a scrambled high-order cube. Normalise the profile of
 * each short line segment separately so shadowed blue still contributes. */
function seams({ width: w, height: h, light }: Image, n: number, pose: CameraPose) {
  const pins: PointConstraint[] = [];
  let covered = 0, count = 0, cosine = 0, mass = 0;
  const profile = new Float64Array(15), sample = new Float64Array(15);
  for (let k = 0; k < 3; k++) {
    if (Math.abs(pose.toward[k]) < .5) continue;
    for (let d = 1; d <= 2; d++) {
      const i = (k + d) % 3, j = 3 - k - i;
      const point = (a: number, b: number): Vec3 => {
        const v: [number, number, number] = [0, 0, 0];
        v[k] = Math.sign(pose.toward[k]) * 1.5;
        v[i] = a * 3 / n - 1.5; v[j] = b * 3 / n - 1.5;
        return v;
      };
      for (let a = 1; a < n; a++) {
        profile.fill(0);
        let lines = 0;
        for (let b = .5; b < n; b += .5) {
          const [x0, y0] = project(pose, point(a - .5, b)), [x1, y1] = project(pose, point(a + .5, b));
          if (Math.min(x0, x1, y0, y1) < 0 || Math.max(x0, x1) >= w || Math.max(y0, y1) >= h) continue;
          for (let t = 0; t < 15; t++) {
            const x = Math.floor(x0 + (x1 - x0) * t / 14), y = Math.floor(y0 + (y1 - y0) * t / 14);
            sample[t] = light[x + y * w];
          }
          const ref = .25 * (sample[0] + sample[1] + sample[13] + sample[14]);
          for (let t = 2; t <= 12; t++) {
            profile[t] += Math.min(1, Math.max(0, (ref - sample[t] - 1.5) / Math.max(13, .16 * ref)));
          }
          lines++;
        }
        if (lines < n) continue;
        count++;
        let index = 7;
        const response = (t: number) => (profile[t - 1] + 2 * profile[t] + profile[t + 1]) / (4 * lines);
        for (let t = 3; t <= 11; t++) if (response(t) > response(index)) index = t;
        const strength = response(index);
        for (let t = 2; t <= 12; t++) {
          cosine += seamPhase[t] * profile[t];
          mass += profile[t];
        }
        if (strength < .1) continue;
        covered++;
        const l = response(index - 1), r = response(index + 1);
        const subpixel = .5 * (r - l) / Math.max(.001, 2 * strength - l - r);
        const shift = (index - 7 + Math.max(-.5, Math.min(.5, subpixel))) / 14;
        for (const b of [.22 * n, .78 * n]) {
          const [x, y] = project(pose, point(a + shift, b));
          pins.push({ world: point(a, b), x, y, weight: strength });
        }
      }
    }
  }
  return { phase: cosine / Math.max(.001, mass), coverage: covered / Math.max(1, count), pins };
}

/** A silhouette can disappear into a similarly coloured mat, or be cropped
 * by the sensor. Keep only observed colour transitions close to the predicted
 * rim. At a fold between two faces both colours must agree with the pose. */
function rimPoints({ width: w, height: h, ink }: Image, n: number, pose: CameraPose) {
  const pins: PointConstraint[] = [];
  const edge = pose.scale * 3, radius = Math.min(14, Math.ceil(edge * .09)), step = Math.max(1.25, edge * .1 / n);
  const color = (axis: number, sign: number) => [1, 0, 2][axis] + (sign < 0 ? 3 : 0);
  for (let k = 0; k < 3; k++) {
    const s = Math.sign(pose.toward[k]), inside = color(k, s);
    if (Math.abs(pose.toward[k]) - 1.5 * pose.perspective < .15) continue;
    for (let d = 1; d <= 2; d++) for (const t of [-1, 1]) {
      const i = (k + d) % 3, j = 3 - i - k;
      const fold = t * pose.toward[i] - 1.5 * pose.perspective > .08;
      if (fold && Math.abs(pose.toward[i]) > Math.abs(pose.toward[k])) continue;
      const outside = color(i, t);
      const point = (a: number, b: number): Vec3 => {
        const v: [number, number, number] = [0, 0, 0];
        v[k] = s * 1.5; v[i] = a * t; v[j] = b;
        return v;
      };
      const [x0, y0] = project(pose, point(1.5, -1.5)), [x1, y1] = project(pose, point(1.5, 1.5));
      const [x2, y2] = project(pose, point(0, 0));
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (len < .24 * edge) continue;
      const gain = Math.sign((y1 - y0) * (x0 - x2) - (x1 - x0) * (y0 - y2)) / len;
      const dx = (y1 - y0) * gain, dy = (x0 - x1) * gain;
      for (let b = .5; b < n; b++) {
        const world = point(1.5, 3 * b / n - 1.5), [x, y] = project(pose, world);
        const at = (z: number) => {
          const u = x + z * dx, v = y + z * dy;
          return u >= 0 && v >= 0 && u < w && v < h ? ink[Math.floor(v) * w + Math.floor(u)] & 15 : -1;
        };
        let best = 0, delta = 0;
        for (let q = -radius; q <= radius; q++) {
          const a = at(q - step), b = at(q + step);
          if (a !== inside || b < 0 || b === inside) continue;
          const c = at(q - 2 * step), d = at(q + 2 * step);
          if (c !== inside || d < 0 || d === inside || (fold && d !== outside)) continue;
          const quality = (fold && b === outside ? 1 : .6) - .22 * Math.abs(q) / radius;
          if (quality > best) { best = quality; delta = q; }
        }
        if (best) pins.push({ world, x: x + delta * dx, y: y + delta * dy, weight: best });
      }
    }
  }
  return pins;
}

/** Static proposals for fitGrid in sampled-frame pixels, ranked by geometric
 * confidence. expectedEdge is the side at centre depth (3 * scale). The
 * pose uses URFDLB axes inferred from the proposed pair of adjacent faces.
 * The trajectory must still verify both the colours and the terminal time. */
export function locateFinishedCubes(image: Image, order: number, expectedEdge = 0): Candidate[] {
  const { width: w, height: h, ink, light } = image;
  if (!Number.isInteger(order) || order < 2 || order > 7 || !Number.isInteger(w) || !Number.isInteger(h) ||
    w < 8 || h < 8 ||
    ink.length !== w * h || light.length !== w * h || !Number.isFinite(expectedEdge) || expectedEdge < 0) return [];
  const work = regions(image, order, expectedEdge);
  if (!work) return [];
  const first = proposals(image, order, expectedEdge, planes(work, false));
  return first.length ? first : proposals(image, order, expectedEdge, planes(work, true));
}

function proposals(image: Image, order: number, expectedEdge: number, patches: Plane[]) {
  const candidates: Candidate[] = [];
  for (let i = 0; i < patches.length; i++) for (let j = i + 1; j < patches.length; j++) {
    const base = patches[i], side = patches[j];
    if (base.color % 3 === side.color % 3 || side.area < .055 * base.area) continue;
    const p = base.corners, q = side.corners;
    for (let s = 0; s < 4; s++) for (let t = 0; t < 4; t++) {
      const a = p[s], b = p[(s + 1) % 4], u = q[(t + 1) % 4], v = q[t];
      const gap = distance(a, u) + distance(b, v);
      const length = distance(a, b);
      if (gap > .44 * length + 2 || length < 7) continue;
      const fit = camera(image, [mean(a, u), mean(b, v), p[(s + 3) % 4], p[(s + 2) % 4], q[(t + 2) % 4], q[(t + 3) % 4]]);
      if (!fit || fit.error > .093) continue;
      const { pose } = fit, edge = 3 * pose.scale;
      const deviation = expectedEdge ? Math.abs(Math.log(edge / expectedEdge)) : 0;
      // At under three pixels per cell the grid test is unreliable.
      if (deviation > .52 || edge < 2.7 * order) continue;
      const z = axes[base.color], x = axes[side.color], y = cross(z, x);
      const colors = [side.color, axes.findIndex(a => dot(a, y) > .99), base.color];
      const score = evidence(image, order, pose, colors);
      if (!score) continue;
      const confidence = score - .27 * deviation - 1.7 * fit.error - .24 * gap / length;
      if (confidence < .57) continue;
      const span = (v: Vec3) => edge * (Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]));
      const size = Math.max(span(pose.right), span(pose.up));
      const row = (v: Vec3): Vec3 => [dot(v, [x[0], y[0], z[0]]), dot(v, [x[1], y[1], z[1]]), dot(v, [x[2], y[2], z[2]])];
      const estimate = { ...pose, right: row(pose.right), up: row(pose.up), toward: row(pose.toward), confidence };
      candidates.push({ x: pose.x, y: pose.y, size, confidence, pose: estimate });
    }
  }
  const selected: Candidate[] = [];
  for (const c of candidates.sort((a, b) => b.confidence - a.confidence)) {
    if (selected.some(p => distance(c, p) <= .4 * Math.min(c.size, p.size))) continue;
    const grid = seams(image, order, c.pose);
    // With only two visible planes a pair of coloured bands can have
    // exactly the same outline. Require a coherent grid across the face.
    const third = Math.min(...c.pose.toward.map(Math.abs)) - 1.5 * c.pose.perspective;
    if (grid.coverage < .2 || (third < .12 && (grid.coverage < .5 || grid.phase + c.confidence < 1.06))) continue;
    const aligned = fitCubePoints(c.pose, [...grid.pins, ...rimPoints(image, order, c.pose)], 2, 2) ?? c.pose;
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const x of [-1.5, 1.5]) for (const y of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) {
      const [u, v] = project(aligned, [x, y, z]);
      left = Math.min(left, u); right = Math.max(right, u);
      top = Math.min(top, v); bottom = Math.max(bottom, v);
    }
    const size = Math.max(right - left, bottom - top), confidence = c.confidence;
    selected.push({ x: aligned.x, y: aligned.y, size, confidence, pose: { ...aligned, confidence } });
    if (selected.length >= 3) break;
  }
  return selected;
}
