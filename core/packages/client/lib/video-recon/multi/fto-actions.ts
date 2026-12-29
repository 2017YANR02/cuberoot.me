import { fto } from './fto-observation';
import type { Spin, Turn, Vec3 } from './geometry';
import { rotate, type CameraPose } from './projection';

const identity: Turn = { token: '', inverse: '', to: Uint16Array.from({ length: 72 }, (_, i) => i), spins: [] };

/** Enumerate proper rigid grips from simulator permutations. Centre stickers
 * alone do not identify a rotation and the cube's x/y/z tokens do not apply. */
function grips() {
  const generators = fto.turns.filter(turn => turn.rotation);
  const result: Turn[] = [identity];
  const known = new Set([identity.to.join(',')]);
  for (const a of result) for (const b of generators) {
    const to = a.to.map(i => b.to[i]), key = to.join(',');
    if (known.has(key)) continue;
    known.add(key);
    result.push({ token: (a.token + ' ' + b.token).trim(), inverse: (b.inverse + ' ' + a.inverse).trim(),
      to, spins: [...a.spins, ...b.spins], rotation: true });
  }
  if (result.length !== 24) throw new Error('Unexpected FTO grip group');
  return result;
}
export const ftoGrips = grips();
// Wide moves share their final position with an opposite face plus a grip.
// Use a single representation in the search. The first entry is a hold.
export const ftoActions = [identity, ...fto.turns.filter(t => !t.rotation && !t.token.includes('w'))];
const same = (a: Uint16Array, b: Uint16Array) => a.every((v,i) => v === b[i]);
export const composeGrip = ftoGrips.map(a => ftoGrips.map(b => {
  const to = a.to.map(i => b.to[i]);
  return ftoGrips.findIndex(c => same(c.to, to));
}));
export const undoGrip = composeGrip.map(row => row.indexOf(0));
export const undoAction = ftoActions.map(a => ftoActions.findIndex(b => b.token === a.inverse));

/** Map an observed layer back into the initial grip. This also reverses a
 * slice token if its named axis points in the opposite direction. */
export const relativeAction = ftoGrips.map((g,k) => ftoActions.map(a => {
  const to = g.to.map(i => ftoGrips[undoGrip[k]].to[a.to[i]]);
  const action = ftoActions.findIndex(c => same(c.to, to));
  if (action < 0) throw new Error('No equivalent FTO turn');
  return action;
}));

export function gripPose<T extends CameraPose>(pose: T, grip: number): T {
  if (!grip) return pose;
  const convert = (v: Vec3) => ftoGrips[grip].spins.reduceRight((point:Vec3, spin:Spin) =>
    rotate(point, spin.axis, -spin.radians), v);
  return { ...pose, right: convert(pose.right), up: convert(pose.up), toward: convert(pose.toward) };
}
