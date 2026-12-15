import { Matrix4, Vector3, type BufferGeometry } from 'three';
import { Z } from './speedMold';
import { GES } from './gan16';
import { AO } from './aolong';
import type { MaglevSettings } from './maglev';

const step = Math.PI / 6;

// The engraved scales repeat, but the cam drops back to its first seat.
// Smooth the lift between the adjacent stops, including the return step.
export function camLevel(position: number, count: number) {
  const phase = ((position - 1) % count + count) % count;
  const i = Math.floor(phase), t = phase - i;
  return i + ((i + 1) % count - i) * t * t * (3 - 2 * t);
}

// Reapply each pose from the mould coordinates to avoid cumulative drift.
export function maglevMechanism(geometry: BufferGeometry, kind: string) {
  const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal');
  const surface = geometry.getAttribute('surface');
  const ranges = new Map<number, number[]>();
  const indices = geometry.getIndex()!;
  let firstRod = indices.count;
  if (kind === 'edge') {
    for (let i = 0; i < indices.count; i++) {
      if (surface.getX(indices.getX(i)) === GES.edgeTip) { firstRod = i; break; }
    }
  }
  const rest = p.array.slice(), normal = n.array.slice();
  for (let i = 0; i < p.count; i++) {
    const id = surface.getX(i);
    const gan = id >= GES.springSeat && (id <= GES.edgeTip || id === GES.ramp || id === GES.tabs || id === GES.rodMagnet);
    if (!gan && !(id >= AO.gear && id <= AO.cap)) continue;
    if (!ranges.has(id)) ranges.set(id, []);
    ranges.get(id)!.push(i);
  }
  const pose = new Matrix4(), v = new Vector3();
  const diagonal = new Vector3(1, 1, 1).normalize();
  const edge = new Vector3(1, 0, 1).normalize();
  function move(id: number, lift: number, clockwise = 0, axis = Z) {
    pose.makeRotationAxis(axis, -clockwise);
    for (const i of ranges.get(id) ?? []) {
      v.fromArray(rest, i * 3).applyMatrix4(pose).addScaledVector(axis, lift);
      p.setXYZ(i, v.x, v.y, v.z);
      v.fromArray(normal, i * 3).applyMatrix4(pose);
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
  return ({ model, travel, tension, repulsion }: MaglevSettings, spread: number, gap = 0) => {
    if (kind === 'center' && model === 'aolong-v6') {
      // Clockwise advances the orange cam and its follower together.
      // Counterclockwise advances just the green follower (CN220276263U).
      const lift = Math.max(0, (spread - .22) / .78);
      const axis = .06 * camLevel(travel, 8);
      const spring = .084 * camLevel(tension, 8);
      const orange = travel * Math.PI / 8;
      const mint = orange - tension * Math.PI / 8;
      for (const id of [AO.gear, AO.number]) move(id, 3.8 * lift + .14 * gap + axis, orange);
      move(AO.cup, 7.9 * lift + .29 * gap + axis + spring, mint);
      move(AO.lower, 10.8 * lift + .47 * gap + axis + spring);
      move(AO.upper, 13.9 * lift + .63 * gap + axis);
      move(AO.cap, 16.9 * lift + .85 * gap + axis);
    } else if (kind === 'center') {
      const separation = Math.max(0, (spread - .32) / .68);
      const preload = .071 * camLevel(tension, 12);
      move(GES.springSeat, 6.7 * separation + gap * .1 + preload, (tension + 4) * step);
      move(GES.lowerRing, 10.8 * separation + gap * .25 + preload);
      move(GES.upperRing, 12.3 * separation + gap * .45);
      move(GES.ramp, 14.1 * separation + gap * .6, travel * Math.PI / 9);
      for (const id of [GES.tension, GES.outerInk]) move(id, 6.7 * separation + gap * .1, (tension + 4) * step);
      for (const id of [GES.travel, GES.innerInk]) move(id, 16.1 * separation + gap * .75, travel * Math.PI / 9);
      for (const id of [GES.screw, GES.cross]) move(id, 17.7 * separation + gap * .85);
    } else if (kind === 'corner') {
      const angle = Math.min(spread / .2, 1) * Math.PI / 3;
      const extraction = Math.max(0, (spread - .2) / .8);
      for (const id of [GES.rodTip, GES.cornerRod, GES.tabs, GES.rodMagnet]) move(id, -11.2 * extraction, angle, diagonal);
    } else if (kind === 'edge') {
      geometry.setDrawRange(0, repulsion ? indices.count : firstRod);
      for (const id of [GES.edgeTip, GES.edgeRod]) move(id, -6.8 * spread, 0, edge);
    }
    n.needsUpdate = true;
    p.needsUpdate = true;
  };
}
