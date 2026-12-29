import { createNetwork } from './locator-network';
import { HIDDEN, measureFrame, type Observation, type Region } from './pixels';
import { project } from './projection';
import { squareCamera, type SquarePose, type SquareView } from './square-camera';
import { createSquareFocus } from './square-focus';
import weights from './square-pose.generated.json';
import { puzzle } from './square-state';
import type { PixelFrame } from './types';

const { min, max, abs, round, hypot } = Math;
const poseNetwork = createNetwork(weights);
const channels = weights.layers[weights.layers.length - 1].bias.length;
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

interface Prediction extends SquarePose {
  parity: number;
  alignment: number;
  sliceSine: number;
  tiltCosine: number;
  present: number;
  emission: Float32Array;
}

export interface SquareSample extends SquareView {
  time: number;
  x: number;
  y: number;
  present: number;
  sliceSine: number;
  tiltCosine: number;
  waist: number;
  emission: Float32Array;
  table?: SquarePose;
  focused?: boolean;
}

/** A dark cap can specularly reflect as white. These coarse masks are
 * evidence for a physical projection, never a direct state assignment. */
export function classifySquare(r: number, g: number, b: number) {
  const low = min(r, g, b), high = max(r, g, b), c = high - low;
  if (g >= r * .94 && g > b * 1.08 && g > 55 && c >= g * .18) return (c > g * .38 ? 0xff00 : 0x8600) | 1;
  if (b > r * 1.24 && b >= g * 1.1 && b >= 41 && c > b * .28) return (c > b * .48 ? 0xff00 : 0x8e00) | 4;
  if (r > 60 && r > g * 1.38 && r > b * 1.45 && b < r * .50 && c > r * .48) {
    if (g - b < c * .19) return (g / r < .32 ? 0xff00 : 0x9000) | 2;
    if (b < .37 * r) return (b < .22 * r ? 0xff00 : 0x8e00) | 5;
  }
  if (high < 38 || (high <= 100 && c < .30 * high)) return high < 55 ? 0xf100 : 0xa000;
  if (high > 106 && c < .18 * high) return (high > 150 ? 0xf300 : 0x8100) | 3;
  return HIDDEN;
}

function infer(frame: PixelFrame, x: number, y: number, s: number): Prediction {
  const v = poseNetwork(frame, s / 10, 32 - x * 10 / s, 32 - y * 10 / s).subarray(channels * 4, channels * 5);
  const emission = new Float32Array(24 * 24);
  for (let j = 0; j < 24; j++) {
    const i = 20 + 8 * j;
    const probabilities = [Math.exp(v[i]), Math.exp(v[i + 1]), Math.exp(v[i + 2]), Math.exp(v[i + 3])];
    const sum = probabilities.reduce((a, b) => a + b, 0);
    const white = sigmoid(v[i + 4]), side = sigmoid(v[i + 5]), cap = sigmoid(v[i + 6]);
    const corner = sigmoid(v[i + 7]);
    for (let code = 0; code < 24; code++) {
      const wall = (probabilities[code & 3] / sum - .25) * 1.65 * side;
      const top = (white - .5) * (code & 4 ? 1 : -1) * cap * .87;
      const edge = (corner - .34) * (code & 8 ? 2 : -1) * max(side, cap) * .19;
      emission[j * 24 + code] = wall + top + edge;
    }
  }
  return {
    x: x + v[0] * s * .9, y: y + v[1] * s * .9, s: s * Math.exp(v[2] / 3),
    yaw: v[3], roll: v[4], tilt: Math.atan2(v[5], v[6]), tiltCosine: v[6],
    sliceSine: v[9], parity: v[10], alignment: v[12], present: v[19], emission,
  };
}

function saturated(obs: Observation, x: number, y: number, s: number, restrictRed = false) {
  const { width, height, ink } = obs;
  const r = round((restrictRed ? 2.3 : 2.5) * s);
  let sx = 0, sy = 0, n = 0, red = 0;
  for (let v = max(0, round(y - r)); v < min(height, y + r); v += 2) {
    for (let u = max(0, round(x - r)); u < min(width, x + r); u += 2) {
      const code = ink[v * width + u], label = code & 15;
      if (restrictRed && (code & 240) < 176) continue;
      if (label === 2) red++;
      if (label !== 1 && label !== 4 && label !== 5 && (restrictRed || label !== 2)) continue;
      const weight = label === 5 ? (restrictRed ? .4 : .45) : 1;
      n += weight;
      sx += u * weight;
      sy += v * weight;
    }
  }
  return { x: sx / max(.1, n), y: sy / max(.1, n), density: 4 * n / (s * s), red: 4 * red / (s * s) };
}

/** Estimate a static, unobscured starting position from the broad, red
 * and/or orange waist. Used to distinguish blind paths that produce the
 * same visible ending after different earlier shape changes. */
function onTable(obs: Observation, pose: SquarePose) {
  const { width, height, ink } = obs, { x, y, s } = pose;
  const left = max(0, round(x - s * 2.55)), right = min(width, round(x + s * 2.55));
  const top = max(0, round(y - s * 2.5)), bottom = min(height, round(y + s * 2.1));
  let from = -1, count = 0, start = 0, finish = 0, area = 0;
  const mid: number[] = [], waist: number[] = [];
  for (let v = top; v <= bottom; v++) {
    let n = 0, cx = 0, warm = 0;
    if (v < bottom) for (let u = left; u < right; u++) {
      const bits = ink[v * width + u], color = bits & 15;
      if ((bits & 240) < 96 || (color !== 1 && color !== 2 && color !== 4 && color !== 5)) continue;
      n++;
      cx += u;
      if (color === 2 || color === 5) warm++;
    }
    mid[v] = cx / max(n, 1);
    waist[v] = warm / max(n, 1);
    if (n > s * .84) {
      if (from < 0) from = v;
      count += n;
    } else {
      if (count > area) { start = from; finish = v; area = count; }
      count = 0;
      from = -1;
    }
  }
  const length = finish - start;
  if (length < s * 1.7 || length > s * 4.8) return;
  const center = (start + finish) * .5;
  function median(row: number[]) {
    const values = row.slice(Math.floor(center - length * .11), Math.ceil(center + length * .11));
    return values.sort((a, b) => a - b)[values.length >> 1];
  }
  const cx = median(mid);
  if (median(waist) <= .8 || abs(cx - x) > 1.25 * length / 3) return;
  return { x: cx, y: center - .23 * length / 3, s: length / 3, tilt: -.22, yaw: 0, roll: 0 };
}

function waistSignal(frame: Observation, pose: SquarePose) {
  const camera = squareCamera(pose);
  function support(slot: number, label: number) {
    const [x, y] = project(camera, puzzle.slots[slot].center);
    let sum = 0, n = 0;
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      const u = round(x + i * .0875 * pose.s), v = round(y + j * .0875 * pose.s);
      if (u < 0 || v < 0 || u >= frame.width || v >= frame.height) continue;
      const bits = frame.ink[v * frame.width + u];
      if ((bits & 15) === label) sum += (bits & 240) / 240;
      n++;
    }
    return sum / max(n, 1);
  }
  return support(122, 5) - support(124, 2);
}

function crop(obs: Observation, prediction: Prediction, side: number): SquareSample {
  const { x, y, s, yaw, roll, tilt, parity, alignment, sliceSine, tiltCosine, present, emission } = prediction;
  const r = min(side >> 1, Math.ceil(s * 3.1));
  const left = max(0, Math.floor(x - r)), top = max(0, Math.floor(y - r));
  const width = max(0, min(obs.width, left + 2 * r) - left);
  const height = max(0, min(obs.height, top + 2 * r) - top);
  const ink = new Uint8Array(width * height), light = new Uint8Array(ink.length);
  for (let v = 0; v < height; v++) {
    const i = (v + top) * obs.width + left;
    ink.set(obs.ink.subarray(i, i + width), v * width);
    light.set(obs.light.subarray(i, i + width), v * width);
  }
  const frame = { width, height, time: obs.time, ink, light };
  const pose = { x: x - left, y: y - top, s, yaw, roll, tilt };
  return {
    time: obs.time, x, y, pose, frame, sliceSine, tiltCosine, present, emission, parity, alignment,
    waist: waistSignal(frame, pose), table: onTable(frame, pose),
  };
}

export function createSquareObserver(side: number, localOnly = false) {
  let prev: Prediction | undefined, s = 0, vx = 0, vy = 0, lastHint = 0, grace = 0;
  let focus = localOnly ? createSquareFocus() : undefined;
  return (frame: PixelFrame, hint?: Region) => {
    const obs = measureFrame(frame, max(frame.width, frame.height), classifySquare);
    const local = (follow: NonNullable<typeof focus>) => {
      const v = follow(obs, hint, (x, y, size) => infer(frame, x, y, size));
      return { ...crop(obs, v, side), focused: true };
    };
    if (focus) return local(focus);
    if (!prev) s = lastHint = hint ? hint.size / 4 : .071 * min(frame.width, frame.height);
    let x = (prev?.x ?? hint?.x ?? frame.width / 2) + vx * .48;
    let y = (prev?.y ?? hint?.y ?? frame.height / 2) + vy * .48;
    let reset = false;
    if (hint && prev) {
      const size = hint.size / 4;
      const support = saturated(obs, hint.x, hint.y, size, true);
      if (size > s * .33 && size < s * 1.43 && support.density > .38) {
        const here = saturated(obs, x, y, s, true);
        if ((here.density < .24 && hypot(x - hint.x, y - hint.y) > s * 1.45) ||
          (size < s * .73 && (here.density < .28 || abs(y - hint.y) > s * .75 || size < s * .57))) {
          lastHint = size;
          s = size * 1.01;
          x = hint.x;
          y = hint.y;
          grace = 6;
          reset = true;
        }
      }
    }
    if (hint && hint.size > s * 2.35 && hint.size < s * 5.6 && hypot(x - hint.x, y - hint.y) < s * 2.1) {
      x += .23 * (hint.x - x);
      y += .23 * (hint.y - y);
      lastHint = lastHint * .65 + .35 * hint.size / 3.75;
    }
    const m = saturated(obs, x, y, s);
    if (m.density > .22) {
      x += (m.x - x) * .56;
      y += (m.y - y) * .57;
    }
    // A large single-colour badge or white shirt lettering can compete
    // with a hand-held puzzle. Reacquire using the other side colours.
    const support = saturated(obs, x, y, s, true);
    if (support.red > .8 && (support.density < .12 ||
      (abs(support.y - y) > s && support.red > support.density))) {
      const below = saturated(obs, x, y + s * 1.5, s * 1.25, true);
      if (below.density > .32 && below.y > y + s * 1.25) {
        x += .76 * (below.x - x);
        y += .87 * (below.y - y);
        s = min(s, lastHint * .87);
        grace = 4;
      }
    }
    let v = infer(frame, x, y, s);
    if (m.density > .72 && hypot(v.x - m.x, v.y - m.y) > s * 1.48 &&
      (v.s > s * 1.52 || saturated(obs, v.x, v.y, s * .85, true).density < .13)) {
      v = infer(frame, m.x, m.y, s * .85);
      v.x = .4 * v.x + .6 * m.x;
      v.y = .4 * v.y + .6 * m.y;
      reset = true;
    }
    if (grace > 0) {
      if (m.density > .22 && hypot(v.x - m.x, v.y - m.y) > s * 1.24) {
        v.x = v.x * .5 + x * .5;
        v.y = v.y * .5 + y * .5;
      }
      grace--;
    }
    if (m.density > .64 && (hypot(v.x - m.x, v.y - m.y) > s || v.s > s * 1.23)) {
      const size = max(s * .73, min(s * .88, v.s * .80));
      const ox = .71 * m.x + .29 * x, oy = .71 * m.y + .29 * y;
      v = infer(frame, ox, oy, size);
      v.x = .84 * v.x + .16 * ox;
      v.y = .84 * v.y + .16 * oy;
      v.s = min(v.s, s * 1.06);
      reset = true;
    }
    if (m.density <= .22 && prev) {
      v.x = .7 * prev.x + .3 * v.x;
      v.y = .7 * prev.y + .3 * v.y;
    }
    v.s = min(v.s, 1.12 * s);
    if (prev && !reset) {
      vx = .24 * vx + .76 * (v.x - prev.x);
      vy = .24 * vy + .76 * (v.y - prev.y);
    } else vx = vy = 0;
    const sample = crop(obs, v, side);
    if (!prev && !sample.table) return local(focus = createSquareFocus());
    prev = v;
    // Anchor scale to independent detections so feedback cannot grow
    // the crop indefinitely when the puzzle is covered by both hands.
    s = .43 * s + .15 * min(lastHint * 1.2, max(lastHint * .8, v.s)) + .42 * lastHint;
    return sample;
  };
}

