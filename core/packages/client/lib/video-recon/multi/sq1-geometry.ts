import { parseSq1Algorithm } from '@cuberoot/shared/sq1-notation';
import { moveToString } from '@cuberoot/puzzle-render-core/engine/sq1/sq1State';
import { EMPTY, type PuzzleGeometry, type Slot, type Spin, type Turn, type Vec3 } from './geometry';
import { rotate } from './projection';
import caps from './sq1-geometry-caps.generated.json';

const xyz = ([x, y, z]: number[]): Vec3 => [x, y, z];
const template = (cap: typeof caps.layer[number]): Slot => ({
  center: xyz(cap.center), normal: xyz(cap.normal), vertices: cap.vertices.map(xyz),
});
const up: Vec3 = [0, 1, 0];
const sliceAxis = xyz(caps.axis);
const unit = Math.PI / 6;
// Every angular *start* has two potential edge caps or three corner caps.
// A corner occupies two angular positions but only its first has stickers.
const stride = 5;
const layerSize = 12 * stride;
const middle = 2 * layerSize;
const opposite = [0, 1, 2, 4, 3]; // a slice exchanges the side walls of a corner

function spinSlot(slot: Slot, axis: Vec3, angle: number): Slot {
  const spin = (v: Vec3) => rotate(v, axis, angle);
  return { center: spin(slot.center), normal: spin(slot.normal), vertices: slot.vertices.map(spin) };
}

function buildSlots() {
  const slots: Slot[] = [];
  const layer = caps.layer.map(template);
  for (let k = 0; k < 12; k++) {
    for (const cap of layer) slots.push(spinSlot(cap, up, -k * unit));
  }
  // Reflect via a physical half turn, not a negative scale. The winding
  // of the bottom stickers stays outward even on the mirrored pieces.
  for (let k = 0; k < 12; k++) {
    const top = (k + 6) % 12 * stride;
    for (const offset of opposite) slots.push(spinSlot(slots[top + offset], sliceAxis, Math.PI));
  }
  // Each middle slab needs three unflipped and three flipped locations.
  const right = caps.middle.map(template);
  slots.push(...right, ...right.map(slot => spinSlot(slot, sliceAxis, Math.PI)));
  slots.push(...slots.slice(middle).map(slot => spinSlot(slot, up, Math.PI)));
  return slots;
}

function canSlice(state: Uint8Array) {
  // Same boundaries as isSlashValid in sq1State. A corner starting at
  // 5 or 11 bridges one of the two cuts, including the wrap across 11|0.
  for (let k = 5; k < 24; k += 6) if (state[k * stride + 2] !== EMPTY) return false;
  return true;
}

function parse(text: string) {
  const bare = text.replace(/\/\/[^\n]*/g, '');
  if (/[()]/.test(bare.replace(/\([^()/]*\)/g, ''))) throw new RangeError('Invalid Square-1 parentheses');
  const { tokens, invalid } = parseSq1Algorithm(bare);
  if (invalid.length) throw new RangeError('Invalid Square-1 notation ' + invalid.join(' '));
  return tokens.flatMap(move => {
    if (move.kind === 'turn') {
      if (Math.abs(move.top) > 6 || Math.abs(move.bot) > 6) throw new RangeError('Invalid Square-1 amount');
      if (!move.top && !move.bot) return [];
    }
    return [moveToString(move)];
  });
}

/** Physical slots for shape-changing Square-1. Only non-EMPTY stickers are
 * observations. Even on a nonsquare shape exactly 46 of 132 slots are active. */
export function sq1Geometry(): PuzzleGeometry {
  const slots = buildSlots();
  const solved = new Uint8Array(slots.length).fill(EMPTY);
  for (const [index, color] of caps.occupied) solved[index] = color;
  const all = slots.map((_, i) => i);
  const topLayer = all.slice(0, layerSize), bottomLayer = all.slice(layerSize, middle);
  const half = layerSize / 2;
  const slash = Uint16Array.from(all);
  const moving: number[] = [];
  for (let i = half; i < layerSize; i++) {
    const j = i + half - i % stride + opposite[i % stride];
    slash[i] = j;
    slash[j] = i;
    moving.push(i, j);
  }
  for (let i = middle; i < middle + 3; i++) {
    slash[i] = i + 3;
    slash[i + 3] = i;
    moving.push(i, i + 3);
  }
  const turns: Turn[] = [{
    token: '/', inverse: '/', to: slash, legal: canSlice,
    spins: [{ axis: sliceAxis, radians: Math.PI, slots: moving }],
  }, {
    token: 'y2', inverse: 'y2', rotation: true,
    to: Uint16Array.from(all, i => i < middle
      ? i + (i % layerSize < half ? half : -half)
      : i + (i < middle + 6 ? 6 : -6)),
    spins: [{ axis: up, radians: -Math.PI, slots: all }],
  }];
  // Retain one fixed cut chart. The 180 degree rigid turn about its slanted
  // axis exchanges BOTH halves (legal even when a corner bridges the cut).
  // Composing it with y2 gives the perpendicular half turn. The chart and
  // the real x2/z2 differ by a 30 degree yaw whenever the grip is inverted.
  // sq1ReplayPoint restores this yaw and the physical in-flight axes.
  const flip = Uint16Array.from(all, i => i < middle
    ? (i < layerSize ? layerSize : 0) + (i + half) % layerSize - i % stride + opposite[i % stride]
    : i + ((i - middle) % 6 < 3 ? 3 : -3));
  const yaw = turns[1].to;
  turns.push({
    token: 'x2', inverse: 'x2', rotation: true, setupOnly: true, to: flip,
    spins: [{ axis: sliceAxis, radians: -Math.PI, slots: all }],
  }, {
    token: 'z2', inverse: 'z2', rotation: true, setupOnly: true, to: flip.map(i => yaw[i]),
    spins: [{ axis: [-sliceAxis[2], 0, sliceAxis[0]], radians: -Math.PI, slots: all }],
  });
  for (let top = -6; top <= 6; top++) for (let bot = -6; bot <= 6; bot++) {
    if (!top && !bot) continue;
    const spins: Spin[] = [];
    if (top) spins.push({ axis: up, radians: -top * unit, slots: topLayer });
    if (bot) spins.push({ axis: up, radians: bot * unit, slots: bottomLayer });
    const to = Uint16Array.from(all);
    for (let i = 0; i < layerSize; i++) {
      to[i] = (i + (12 + top) * stride) % layerSize;
      to[i + layerSize] = (i + (12 + bot) * stride) % layerSize + layerSize;
    }
    turns.push({
      token: moveToString({ kind: 'turn', top, bot }),
      inverse: moveToString({ kind: 'turn', top: -top, bot: -bot }),
      // Keep the reverse arc for setup and replay, with only one search
      // branch per physical destination.
      setupOnly: top === -6 || bot === -6, spins, to,
    });
  }
  return { id: 'sq1', palette: caps.palette, slots, solved, turns, parse };
}
