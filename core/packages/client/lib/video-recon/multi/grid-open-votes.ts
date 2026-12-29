import type { Readout } from './evidence';
import type { PuzzleGeometry, Turn, Vec3 } from './geometry';
import type { GridFrame } from './grid-observation';
import { dot, type CameraPose } from './projection';

type Point = { x: number; y: number };

/** Summed area per colour on a local patch. During camera registration,
 * give ambiguous red/orange boundaries a little credit and suppress skin.
 * The final search uses fresh samples of the original, unblurred caps. */
export function openField(frame: GridFrame, center: Point, side: number, whiteWeight = 1) {
  const { width: w, height: h, ink } = frame;
  const left = Math.max(0, Math.floor(center.x - 1.45 * side));
  const top = Math.max(0, Math.floor(center.y - 1.45 * side));
  const width = Math.min(w, Math.ceil(center.x + 1.45 * side)) - left;
  const height = Math.min(h, Math.ceil(center.y + 1.45 * side)) - top;
  const stride = (width + 1) * 6;
  const map = new Int32Array(stride * (height + 1));
  const row = new Int32Array(6);
  for (let y = 0; y < height; y++) {
    row.fill(0);
    for (let x = 0, p = (y + 1) * stride + 6; x < width; x++, p += 6) {
      const code = ink[(top + y) * w + left + x], c = code & 15;
      if (c < 6) {
        // After the first centres are complete a pale shirt can resemble
        // a face. Only downweight white in the rough camera proposals.
        const mass = Math.round(((code >>> 4) + 1) * (c === 0 ? whiteWeight : 1));
        row[c] += mass * 16;
        if (c === 1 || c === 4) row[5 - c] += 3 * mass;
        for (let k = 0; k < 6; k++) row[k] -= mass * 5;
      }
      for (let k = 0; k < 6; k++) map[p + k] = map[p - stride + k] + row[k];
    }
  }
  return { map, left, top, width, height, stride };
}

export interface OpenAction {
  turn: Turn;
  axis: number;
  first: number;
  last: number;
  low: number;
  high: number;
  width: number;
  half: boolean;
  interior: boolean;
}

/** For any layer mask on one axis the moving stickers follow the same
 * permutation as a whole-puzzle spin. Evaluate just nine such permutations
 * per slot, then sum the corresponding layers. These arrays are private to
 * one synchronous search. The order-7 case has 294 slots. */
export function openingModel(puzzle: PuzzleGeometry) {
  const n = Number(puzzle.id[0]), size = n * n, total = size * 6;
  const normals = puzzle.slots.filter((_, i) => i % size === 0).map(t => t.normal);
  const centers = puzzle.slots.map(t => t.center);
  const layer = new Uint8Array(total * 3);
  for (let i = 0; i < total; i++) for (let k = 0; k < 3; k++) {
    layer[i * 3 + k] = 3 * k * n + Math.min(n - 1, Math.max(0, Math.floor(n * (.5 + centers[i][k] / 3))));
  }
  const actions: OpenAction[] = [];
  const sources = new Uint16Array(total * 9);
  for (const turn of puzzle.turns) {
    if (turn.setupOnly) continue;
    const { axis, radians, slots } = turn.spins[0];
    const k = axis.findIndex(v => v !== 0);
    const d = (Math.round(radians * 2 / Math.PI) + 4) % 4 - 1;
    const rot = k * 3 + d;
    if (turn.rotation) {
      for (let i = 0; i < total; i++) sources[turn.to[i] * 9 + rot] = i;
      continue;
    }
    const moving = slots.map(i => layer[3 * i + k] - 3 * k * n);
    const low = Math.min(...moving), high = Math.max(...moving), width = high - low + 1;
    const interior = low !== 0 && high !== n - 1;
    if (width >= n || (interior && width > 1)) continue;
    actions.push({ turn, axis: k, low, high, width, interior, first: rot * n + low, last: rot * n + high, half: d === 1 });
  }
  const bins = new Float64Array(9 * n), cost = new Float64Array(6);
  const starts = Uint16Array.from(actions, a => a.first), ends = Uint16Array.from(actions, a => a.last);
  function collect(deltas: Float64Array) {
    for (let j = 0; j < actions.length; j++) {
      let sum = 0;
      for (let k = starts[j]; k <= ends[j]; k++) sum += bins[k];
      deltas[j] = sum;
    }
  }

  /** Prepack colours only for states used repeatedly during camera search. */
  function pattern(state: Uint8Array) {
    const labels = new Uint8Array(total * 10);
    for (let i = 0; i < total; i++) {
      labels[i * 10] = state[i];
      for (let k = 0; k < 9; k++) labels[i * 10 + k + 1] = state[sources[i * 9 + k]];
    }
    return labels;
  }

  function register(field: ReturnType<typeof openField>, labels: Uint8Array, radius = .31) {
    const { map, left, top, width: w, height: h, stride } = field;
    return (pose: CameraPose, deltas?: Float64Array) => {
      const { right, up, toward, scale, perspective } = pose;
      let value = 0;
      if (deltas) bins.fill(0);
      const cx = pose.x - left, cy = pose.y - top;
      for (let f = 0; f < 6; f++) {
        const cosine = dot(toward, normals[f]) - 1.5 * perspective;
        if (cosine < .075) continue;
        const weight = Math.min(1, 1.48 * cosine + .09);
        const half = radius * 3 * scale / n * Math.max(.61, Math.sqrt(cosine));
        for (let i = f * size, limit = i + size; i < limit; i++) {
          const c = centers[i], k = scale / (1 - perspective * dot(toward, c));
          const x = cx + k * dot(right, c), y = cy - k * dot(up, c);
          const x0 = Math.round(x - half), x1 = Math.round(x + half);
          const y0 = Math.round(y - half), y1 = Math.round(y + half);
          if (x0 < 0 || x1 > w || y0 < 0 || y1 > h || x0 === x1 || y0 === y1) continue;
          const a = y0 * stride + x0 * 6, b = y0 * stride + x1 * 6;
          const d = y1 * stride + x0 * 6, e = y1 * stride + x1 * 6;
          const gain = weight / (256 * (x1 - x0) * (y1 - y0));
          const idx = i * 10, j = labels[idx];
          const base = (map[a + j] - map[b + j] - map[d + j] + map[e + j]) * gain;
          value += base;
          if (!deltas) continue;
          for (let z = 0; z < 6; z++) cost[z] = (map[a + z] - map[b + z] - map[d + z] + map[e + z]) * gain - base;
          for (let axis = 0; axis < 3; axis++) {
            const m = layer[i * 3 + axis], t = idx + axis * 3;
            bins[m] += cost[labels[t + 1]];
            bins[m + n] += cost[labels[t + 2]];
            bins[m + 2 * n] += cost[labels[t + 3]];
          }
        }
      }
      if (deltas) collect(deltas);
      return value;
    };
  }

  /** Fixed-pose second pass. Unlike registration, use the known sticker
   * colour before the turn, not a blurred integral or the earlier guesses. */
  function observe({ values, counts }: Readout) {
    const list = Uint16Array.from(counts.keys()).filter(i => counts[i] > 0);
    const v = values.slice();
    for (let i = 0; i < total; i++) for (let c = 0; c < 6; c++) v[6 * i + c] += .29 * counts[i];
    return (state: Uint8Array, deltas: Float64Array) => {
      let base = 0;
      bins.fill(0);
      for (let h = 0; h < list.length; h++) {
        const i = list[h], offset = 6 * i, b = v[offset + state[i]];
        base += b;
        for (let k = 0; k < 3; k++) {
          const j = 3 * i + k, m = layer[j], pos = j * 3;
          bins[m] += v[offset + state[sources[pos]]] - b;
          bins[m + n] += v[offset + state[sources[pos + 1]]] - b;
          bins[m + 2 * n] += v[offset + state[sources[pos + 2]]] - b;
        }
      }
      collect(deltas);
      return base;
    };
  }
  return { pattern, register, observe, actions, n, puzzle, centers, normals };
}
export type OpeningModel = ReturnType<typeof openingModel>;

const axes = ['up', 'toward', 'right'] as const;
function step(p: CameraPose, k: number, d: number): CameraPose {
  if (k === 0) return { ...p, x: p.x + d * p.scale };
  if (k === 1) return { ...p, y: p.y + d * p.scale };
  if (k === 2) return { ...p, scale: p.scale * (1 + d) };
  // Intrinsic rotations remain well conditioned even at a camera pole.
  const a = axes[k - 3], b = axes[(k - 2) % 3], c = Math.cos(d), s = Math.sin(d);
  const u = (i: number) => p[a][i] * c + p[b][i] * s;
  const v = (i: number) => p[b][i] * c - p[a][i] * s;
  const x: Vec3 = [u(0), u(1), u(2)], y: Vec3 = [v(0), v(1), v(2)];
  return { ...p, [a]: x, [b]: y };
}
export function refineOpeningPose(
  initial: CameraPose, score: (p: CameraPose) => number, steps = [.18, .10, .061, .035, .019],
) {
  let pose = initial, value = score(initial);
  for (const h of steps) for (let k = 0; k < 6; k++) {
    const start = pose, d = k < 2 ? h : k === 2 ? h * .67 : h * .86;
    for (let i = -1; i <= 1; i += 2) {
      const q = step(start, k, i * d), next = score(q);
      if (next > value) { value = next; pose = q; }
    }
  }
  return { pose, score: value };
}
