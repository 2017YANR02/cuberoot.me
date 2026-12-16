import { SIDES, type Hands, type Side, type Lanes, type Span } from './types.ts';
import type { PosePlayer } from './motion-types.ts';

type Track = [start: number, end: number, duration: number, right: number[], left: number[]];
interface MotionHeader {
  version: number;
  bones: string[];
  counts: number[];
  clips: Record<string, Track>;
  demo: (Span & { key: string })[];
}
export type Motion = ReturnType<typeof decodeNaturalMotion>;
interface Action extends Span {
  key: string;
  hand?: Side | 'BOTH';
  move?: string;
  initial_setup?: boolean;
  entryGrip?: boolean;
  holds_before?: Hands;
  holds_after?: Hands;
  hold_before?: string | Hands;
  hold_after?: string | Hands;
  presentation?: string;
  execution?: string;
}
interface MotionRoute {
  moves: Action[];
  regrips?: Action[];
  lanes: Lanes;
  initial_holds?: Hands;
}
interface Slot extends Span {
  a: number;
  b: number;
  duration: number;
  from: number;
  shortTail?: number;
  curves: Float32Array[];
  blend?: number[];
}
interface ActionSlot extends Slot {
  m: Action;
  until: number;
}
interface TrackSet {
  slots: Slot[];
  first: ReturnType<PosePlayer['at']>;
  names: string[];
}

// Animation only. The search engine still owns the route, holds, turn times,
// per-finger resources and sticker state. Curves have no mesh or bind matrices.
import { unpackModelBytes } from './assets/hand_model.ts';

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
let pending: Promise<Motion> | null = null;
export function loadNaturalMotion() {
  return (pending ??= (async () => {
    const response = await fetch('/assets/natural_motion.bin.gz?v=2');
    if (!response.ok) throw Error('指遣いデータを読み込めませんでした');
    return decodeNaturalMotion(await unpackModelBytes(await response.arrayBuffer()));
  })().catch((e) => {
    pending = null;
    throw e;
  }));
}

// Time increments followed by byte planes of signed XYZ residuals. Each key stores time, the
// index of the omitted quaternion component, and three signed coordinates.
// Only unpack the curves actually used by this route, sharing mirrored keys.
export function decodeNaturalMotion(buffer: ArrayBuffer) {
  const size = new DataView(buffer).getUint32(0, true);
  const { version, bones, counts, clips, demo }: MotionHeader = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 4, size))
  );
  const bytes = new Uint8Array(buffer, 4 + size),
    n = bytes.length / 8;
  let top = 0;
  const offsets = counts.map((count) => {
    const start = top;
    top += count;
    return start;
  });
  if (version !== 2 || bones.length !== 19 || top !== n) throw Error('指遣いデータの形式が不正です');
  const decoded = new Array<Float32Array>(counts.length);
  function curve(id: number, col: number): Float32Array {
    if (decoded[id]) return decoded[id];
    const len = counts[id],
      start = offsets[id],
      values = new Float32Array(len * 5);
    const prev = new Uint16Array(4),
      xyz = new Int16Array(prev.buffer);
    const unit = 1 / (col === 0 ? 14000 : col === 1 ? 16384 : 4096);
    const velocity = new Int16Array(4);
    let lastDt = 1;
    for (let i = 0; i < len; i++) {
      const p = start + i;
      const tick = bytes[2 * p] + 256 * bytes[2 * p + 1];
      prev[0] += tick;
      const dt = tick & 16383;
      const ratio = i < 2 ? 0 : Math.min(2, dt / lastDt);
      lastDt = dt;
      for (let j = 1; j < 4; j++) {
        const at = 2 * j * n + p;
        const v = bytes[at] + 256 * bytes[at + n];
        const residual = (v >>> 1) ^ -(v & 1);
        velocity[j] = residual + Math.floor(velocity[j] * ratio + 0.5);
        prev[j] += velocity[j];
      }
      const k = i * 5,
        skip = col === 0 ? 3 : prev[0] >>> 14;
      values[k] = prev[0] & 16383;
      let sum = 0,
        source = 1;
      for (let c = 0; c < 4; c++)
        if (c !== skip) {
          const v = xyz[source++] * unit;
          sum += v * v;
          values[k + 1 + c] = v;
        }
      if (col !== 0) values[k + 1 + skip] = Math.sqrt(Math.max(0, 1 - sum));
    }
    return (decoded[id] = values);
  }
  return { clips, demo, bones, curve };
}

function mix(a: number[], b: number[], t: number, rotation: boolean) {
  const flip = rotation && a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0;
  const v = flip ? -t : t;
  for (let j = 0; j < a.length; j++) a[j] = a[j] * (1 - t) + b[j] * v;
  if (rotation) normalize(a);
  return a;
}
function normalize(q: number[]) {
  const k = 1 / Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  for (let j = 0; j < 4; j++) q[j] *= k;
}
function sample(values: Float32Array, t: number, rot: boolean) {
  let lo = 0,
    hi = values.length / 5 - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (values[mid * 5] <= t) lo = mid;
    else hi = mid;
  }
  const a = 5 * lo,
    b = 5 * hi;
  const u = a === b ? 0 : clamp((t - values[a]) / (values[b] - values[a]));
  let v = u;
  if (
    rot &&
    values[a + 1] * values[b + 1] +
      values[a + 2] * values[b + 2] +
      values[a + 3] * values[b + 3] +
      values[a + 4] * values[b + 4] <
      0
  )
    v = -u;
  const out = [
    values[a + 1] * (1 - u) + values[b + 1] * v,
    values[a + 2] * (1 - u) + values[b + 2] * v,
    values[a + 3] * (1 - u) + values[b + 3] * v,
  ];
  if (rot) {
    out.push(values[a + 4] * (1 - u) + values[b + 4] * v);
    normalize(out);
  }
  return out;
}

// Whole-cube handoffs start and finish at F. Enter F one hand at a time
// when needed; both the hands and the cube use the same remaining interval.
function entryShare(move: Pick<Action, 'holds_before'>, hand: Side) {
  const hold = move.holds_before?.[hand] || 'F';
  return hold === 'F' ? 0 : hold.startsWith('B_') ? 0.24 : 0.17;
}
export function handoffFraction(move: { move: string; holds_before?: Hands }, fraction: number) {
  const lead = entryShare(move, 'R') + entryShare(move, 'L');
  fraction = clamp((fraction - lead) / (1 - lead));
  const parts = move.move.endsWith('2') ? 2 : 1;
  const t = fraction * parts,
    k = Math.min(parts - 1, Math.floor(t));
  return (k + smooth((t - k - 0.07) / 0.86)) / parts;
}

const resources = ['wrist', 'thumb', 'index', 'middle', 'ring', 'pinky'];
const channelGroup = [0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5];
function clock(slot: Slot, time: number) {
  const { start, end, a, b, duration } = slot;
  const u = (time - start) / (end - start);
  const local = slot.shortTail
    ? u < 0.86
      ? (slot.shortTail * u) / 0.86
      : slot.shortTail + ((duration - slot.shortTail) * (u - 0.86)) / 0.14
    : time < start
      ? a + time - start
      : time > end
        ? b + time - end
        : a + (b - a) * u;
  return 16383 * clamp(local / duration);
}
function slotsFor(route: MotionRoute, hand: Side, data: Motion, actions: Action[]) {
  const primary: ActionSlot[] = [],
    support: ActionSlot[] = [];
  const index = hand === 'R' ? 3 : 4;
  function slot(m: Action, clip: Track): ActionSlot {
    const [a, strokeEnd, duration] = clip;
    // Startup may immediately precede an x turn. Its return has to fit the
    // shortened preparation slot, so that the selected hold is ready by then.
    const shortTail = m.initial_setup || m.entryGrip ? strokeEnd : 0;
    const b = shortTail ? duration : strokeEnd;
    return {
      m,
      a,
      b,
      duration,
      shortTail,
      start: m.start,
      end: m.end,
      from: m.start - a,
      until: m.end + duration - b,
      curves: clip[index].map(data.curve),
    };
  }
  for (const m of actions) {
    if (!(m.end > m.start)) continue;
    let key = m.key;
    const hold = m.holds_before?.[hand] || m.hold_before;
    if (m.presentation === 'authored_x_wrists' && hold !== 'F') key += '__FROM_' + hold;
    const clip = data.clips[key];
    if (!clip) return null;
    if (m.execution === 'manual_both_wrists') {
      const span = m.end - m.start;
      const right = entryShare(m, 'R'),
        left = entryShare(m, 'L');
      if (entryShare(m, hand)) {
        const key = hand + '__REGRIP_R_' + hold + '_TO_F__FROM_' + hold;
        const start = m.start + (hand === 'R' ? 0 : right) * span;
        const end = start + entryShare(m, hand) * span;
        if (!data.clips[key]) return null;
        primary.push(slot({ key, entryGrip: true, start, end }, data.clips[key]));
      }
      primary.push(slot({ ...m, start: m.start + span * (left + right) }, clip));
    } else if (m.hand === hand || m.hand === 'BOTH' || m.execution === 'authored_companion')
      primary.push(slot(m, clip));
    else if (hold === 'F' && !m.initial_setup) support.push(slot(m, clip));
  }
  // Search can place an independent regrip before a zero-length x action.
  // Once x has a visible duration the regrip source is reached *after* x.
  // Use the free gap on that side, leaving the route and all turn times intact.
  for (let i = 0; i + 1 < primary.length; i++) {
    const grip = primary[i],
      turn = primary[i + 1],
      next = primary[i + 2];
    if (grip.m.move !== 'REGRIP' || grip.m.initial_setup || turn.m.presentation !== 'authored_x_wrists') continue;
    if (grip.m.hold_before !== turn.m.holds_after?.[hand] || grip.m.hold_after !== turn.m.holds_before?.[hand])
      continue;
    const prev = primary[i - 1]?.m;
    const current = prev?.holds_after?.[hand] || prev?.hold_after || route.initial_holds?.[hand];
    const required = next?.m.holds_before?.[hand] || next?.m.hold_before;
    if (current !== grip.m.hold_after || required !== grip.m.hold_after) continue;
    const gap = next.from - turn.end;
    if (gap < grip.end - grip.start - 1e-7) continue;
    grip.end = turn.end + Math.min(gap, grip.end - grip.start);
    grip.start = grip.from = turn.end;
    grip.shortTail = grip.b;
    grip.b = grip.duration;
    grip.until = grip.end;
    primary[i] = turn;
    primary[i + 1] = grip;
    i++;
  }
  // A reference supporting hand may be borrowed only in a free F grip.
  // A simultaneous action, including the previous finger's return, wins.
  const slots = primary.slice();
  for (const s of support)
    if (!primary.some((p) => p.from < s.until - 1e-7 && s.from < p.until - 1e-7)) slots.push(s);
  slots.sort((a, b) => a.start - b.start);
  for (let j = 1; j < slots.length; j++) {
    const s = slots[j],
      prev = slots[j - 1];
    s.from = Math.max(s.from, prev.end);
    const prefix =
      prev.m.key.endsWith('__U_R_MIDDLE_SLIDE__FROM_D') &&
      (s.m.key.endsWith('__M2_R_INDEX_MIDDLE_PULL__FROM_D') || s.m.key.endsWith('__M_R_MIDDLE_PULL__FROM_D'));
    if (prefix) s.from = Math.max(prev.from, prev.end - 0.12);
    const gap = s.from - prev.until;
    const deadline = Math.min(slots[j + 1]?.start ?? Infinity, s.end);
    const quick = Math.min(0.24, (s.end - s.start) * 0.28);
    // Preserve recovery for fingers that are still free while another digit
    // starts working. Finish a transfer before a new stroke needs that digit.
    s.blend = resources.map((f) => {
      if (prev.shortTail) return 0;
      if (prefix) return s.start - s.from;
      let end = s.from + Math.min(quick, Math.max(0.035, s.start - s.from));
      if (s.a === 0 && gap < 0) end = s.from + quick;
      if (f !== 'wrist') {
        const lane = route.lanes[hand + '.' + f] || [];
        const recovery = lane.find(
          (e) => e.kind === 'recovery' && e.start <= s.from + 1e-7 && e.end > s.from && e.start >= prev.end - 1e-7
        );
        if (recovery && s.a === 0) end = Math.max(end, recovery.end);
      }
      return Math.max(0.000001, Math.min(end, deadline) - s.from);
    });
  }
  return slots;
}

export function withNaturalMotion(base: PosePlayer, route: MotionRoute, data: Motion | null): PosePlayer {
  if (!data) return base;
  const actions = [...route.moves, ...(route.regrips || [])].sort((a, b) => a.start - b.start);
  // An exact match can use the artist-adjusted overlapping take. A changed
  // speed, regrip or route uses the individual scheduled curves instead.
  const demo =
    actions.length === data.demo.length &&
    actions.every((m, i) => {
      const d = data.demo[i];
      return m.key === d.key && Math.abs(m.start - d.start) < 1e-6 && Math.abs(m.end - d.end) < 1e-6;
    });
  const sides: Partial<Record<Side, TrackSet>> = {};
  let motionEnd = 0;
  for (const hand of SIDES) {
    const actionsForHand = slotsFor(route, hand, data, actions);
    if (!actionsForHand) return base;
    let slots: Slot[] = actionsForHand;
    if (demo) {
      const c = data.clips.TAKE__demo;
      slots = [
        {
          start: c[0],
          end: c[1],
          a: c[0],
          b: c[1],
          duration: c[2],
          from: 0,
          curves: c[hand === 'R' ? 3 : 4].map(data.curve),
        },
      ];
    }
    if (!slots.length) continue;
    const first = base.at(hand, 0);
    const names = data.bones.map((n) => (hand === 'R' ? 'Right' : 'Left') + n);
    sides[hand] = { slots, first, names };
    const last = actionsForHand.at(-1);
    if (!demo && last?.m.key.endsWith('__F_PRIME_R_THUMB_PUSH__FROM_D'))
      motionEnd = Math.max(motionEnd, last.until);
  }
  function at(hand: Side, time: number) {
    const side = sides[hand];
    if (!side) return base.at(hand, time);
    const { slots, first, names } = side;
    let lo = 0,
      hi = slots.length;
    while (hi - lo > 1) {
      const mid = (lo + hi) >>> 1;
      if (slots[mid].from <= time) lo = mid;
      else hi = mid;
    }
    const s = slots[lo],
      prev = slots[lo - 1];
    const t = clock(s, time),
      elapsed = time - s.from;
    const prior = prev ? clock(prev, time) : 0;
    function get(col: number) {
      const value = sample(s.curves[col], t, col !== 0);
      if (!prev) return value;
      const window = s.blend![channelGroup[col]];
      if (elapsed >= window) return value;
      return mix(value, sample(prev.curves[col], prior, col !== 0), 1 - smooth(elapsed / window), col !== 0);
    }
    const wrist = { ...first.pose.wrist, position: get(0), quaternion: get(1) };
    const joints = { ...first.pose.joints };
    for (let k = 0; k < names.length; k++) {
      const key = names[k];
      joints[key] = { ...joints[key], quaternion: get(k + 2) };
    }
    return { ...first, pose: { wrist, joints } };
  }
  return { ...base, at, motionEnd };
}
