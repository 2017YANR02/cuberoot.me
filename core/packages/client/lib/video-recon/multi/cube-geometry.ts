import { COLORS, FACE, SIZE, STICKER_INNER } from '@cuberoot/puzzle-render-core/engine/define';
import { netIndexOf, VC_FACE_LETTER } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { CUBE_ORIENTATIONS } from '@cuberoot/shared/timer/cube-orientation';
import { axisAngle, identity, multiply } from '@cuberoot/timer-ui/video/cube-replay-motion';
import { convertAction, TwistAction } from '../../../app/[lang]/sim/engine/nxn/nxnNotation';
import type { PuzzleGeometry, Slot, Spin, Turn, Vec3 } from './geometry';

const cubeIds = ['222', '333', '444', '555', '666', '777'] as const;
const palette = VC_FACE_LETTER.map(face => COLORS[face].slice(1).toLowerCase());
// The simulator uses clockwise rotations about its negative unit axes.
const axes: readonly Vec3[] = [[-1, 0, 0], [0, -1, 0], [0, 0, -1]];
const suffixes = ['', "'", '2', "2'"];

/** Keep integer coordinates for the permutation. The normal component is
 * ±order and tangential components run from 1-order to order-1 in steps of 2.
 * This distinguishes all three stickers on a corner without floating-point keys. */
function cubeSlots(order: number) {
  const slots: Slot[] = [];
  const grid: Vec3[] = [];
  const index = new Map<number, number>();
  const stride = 2 * order + 1;
  const key = ([x, y, z]: Vec3) => x + stride * (y + stride * z);
  const pitch = 3 / order;
  const radius = pitch * STICKER_INNER / (2 * SIZE);
  // Cubelet._STICKER extrudes 0.1 along local Z, scaled by SIZE/2 in the
  // instanced renderer. The four corners bound its rounded visible cap.
  const height = 1.5 + pitch * 0.1 / 2;
  const solved = new Uint8Array(6 * order * order);
  VC_FACE_LETTER.forEach((face, color) => {
    const axis = 'RL'.includes(face) ? 0 : 'UD'.includes(face) ? 1 : 2;
    const a = (axis + 1) % 3, b = (axis + 2) % 3;
    const sign = 'RUF'.includes(face) ? 1 : -1;
    const normal: [number, number, number] = [0, 0, 0];
    normal[axis] = sign;
    for (let i = 0; i < order; i++) for (let j = 0; j < order; j++) {
      const p: [number, number, number] = [0, 0, 0];
      p[axis] = sign > 0 ? order - 1 : 0;
      p[a] = i;
      p[b] = j;
      const id = color * order * order + netIndexOf(...p, FACE[face], order - 1, order);
      p[axis] = sign * order;
      p[a] = 2 * i + 1 - order;
      p[b] = 2 * j + 1 - order;
      grid[id] = p;
      index.set(key(p), id);
      solved[id] = color;
      const point = (u: number, v: number): Vec3 => {
        const vertex: [number, number, number] = [0, 0, 0];
        vertex[axis] = sign * height;
        vertex[a] = p[a] * pitch / 2 + u * radius;
        vertex[b] = p[b] * pitch / 2 + sign * v * radius;
        return vertex;
      };
      slots[id] = {
        normal, center: point(0, 0),
        vertices: [point(-1, -1), point(1, -1), point(1, 1), point(-1, 1)],
      };
    }
  });

  function rotate(axis: number, mask: number, twist: number) {
    const a = (axis + 1) % 3, b = (axis + 2) % 3;
    const moving: number[] = [];
    const to = Uint16Array.from(grid, (p, source) => {
      const layer = Math.min(order - 1, Math.floor((p[axis] + order) / 2));
      if (!(mask & (1 << layer))) return source;
      moving.push(source);
      const q: [number, number, number] = [...p];
      for (let k = 0; k < (twist + 4) % 4; k++) [q[a], q[b]] = [q[b], -q[a]];
      const destination = index.get(key(q));
      if (destination === undefined) throw new Error('Invalid cube lattice');
      return destination;
    });
    const spin: Spin = { axis: axes[axis], radians: twist * Math.PI / 2, slots: moving };
    return { to, spins: [spin] };
  }
  return { slots, solved, rotate };
}

/** Reject out-of-range input before the simulator's forgiving parser can
 * clamp a layer or skip a token. Aliases share the same signed physical turn. */
export function cubeGeometry(order: number): PuzzleGeometry {
  if (!Number.isInteger(order) || order < 2 || order > 7) throw new RangeError('Invalid cube order');
  const { slots, solved, rotate } = cubeSlots(order);
  const turns: Turn[] = [];
  const aliases = new Map<string, string>();
  const signed = new Map<string, string>();

  function add(root: string, setupOnly = false, rotation = false) {
    const layers = convertAction(new TwistAction(root), order);
    const { axis, twist } = layers[0];
    const mask = layers.reduce((m, layer) => m | (1 << layer.layer), 0);
    for (const suffix of suffixes) {
      const token = root + suffix;
      const quarters = twist * (suffix.startsWith('2') ? 2 : 1) * (suffix.endsWith("'") ? -1 : 1);
      const key = `${axis}/${mask}/${quarters}`;
      const canonical = signed.get(key);
      aliases.set(token, canonical ?? token);
      if (canonical) continue;
      signed.set(key, token);
      turns.push({
        token, inverse: token.endsWith("'") ? token.slice(0, -1) : token + "'",
        cube: { axis, mask, quarters, root },
        rotation, setupOnly: setupOnly || suffix === "2'",
        ...rotate(axis, mask, quarters),
      });
    }
  }

  // Register shallow spellings first so 2L isn't hidden by (order - 1)R'.
  // Keep every wide turn (including 3Rw on a 4×4), single inner slice and
  // contiguous block. A pair of inner layers can move in one physical flick.
  for (const axis of 'xyz') add(axis, false, true);
  for (const face of VC_FACE_LETTER) add(face);
  if (order >= 3) for (const slice of 'MES') add(slice);
  for (let depth = 2; depth <= order; depth++) {
    for (const face of VC_FACE_LETTER) {
      add((depth === 2 ? '' : depth) + face + 'w');
      add(depth + face);
    }
  }
  for (const face of VC_FACE_LETTER) {
    add(face.toLowerCase());
    add('2' + face + 'w');
    for (let first = 1; first < order; first++) {
      for (let last = first + 1; last <= order; last++) {
        // cubing.js writes 2-3Lw. The simulator also accepts 2-3L.
        add(`${first}-${last}${face}w`);
        add(`${first}-${last}${face}`);
      }
    }
  }
  if (order >= 3) for (const slice of 'mes') add(slice, true);
  return {
    id: cubeIds[order - 2], palette, slots, solved, turns,
    parse(text) {
      return text.trim().split(/\s+/).filter(Boolean).map(raw => {
        const token = aliases.get(raw.replace(/^[XYZ]/, letter => letter.toLowerCase()));
        if (!token) throw new RangeError('Invalid cube move ' + raw);
        return token;
      });
    },
  };
}

/** Enumerate orientation hypotheses in the timer's grip order. Combine the
 * constituent rotations into one rigid spin for projection at any fraction. */
export function rigidOrientations(puzzle: PuzzleGeometry): Turn[] {
  const rotations = new Map(puzzle.turns.filter(t => t.rotation).map(t => [t.token, t]));
  const all = puzzle.slots.map((_, i) => i);
  return CUBE_ORIENTATIONS.map(({ value }) => {
    let to = Uint16Array.from(all);
    let pose = identity;
    const inverse: string[] = [];
    for (const token of puzzle.parse(value)) {
      const turn = rotations.get(token);
      if (!turn) throw new RangeError('Missing cube rotation ' + token);
      to = to.map(i => turn.to[i]);
      inverse.unshift(turn.inverse);
      const { axis: [x, y, z], radians: r } = turn.spins[0];
      pose = multiply(axisAngle([x * r, y * r, z * r]), pose);
    }
    const [x, y, z, w] = pose;
    const length = Math.hypot(x, y, z);
    const spins: Spin[] = length === 0 ? [] : [{
      axis: [x / length, y / length, z / length], radians: 2 * Math.atan2(length, w), slots: all,
    }];
    return { token: value, inverse: inverse.join(' '), to, spins, rotation: true };
  });
}
