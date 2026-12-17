import { Matrix4, Vector3, type BufferGeometry } from 'three';
import { Z } from './speedMold';
import { GES } from './gan16';
import { AO } from './aolong';
import { moyuLift, moyuTravel } from './moyuCam';
import { coilProgress, WIRE_SIDES } from './smartCore';
import type { HardwareMold } from './hardwareMold';
import type { SpeedPart } from './speedCubeGeometry';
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
export function maglevMechanism(geometry: BufferGeometry, kind: SpeedPart, hardware?: HardwareMold) {
  const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal');
  const surface = geometry.getAttribute('surface');
  const ranges = new Map<number, number[]>();
  const indices = geometry.getIndex()!;
  const rest = p.array.slice(), normal = n.array.slice();
  for (let i = 0; i < p.count; i++) {
    const id = surface.getX(i);
    const gan = id >= GES.springSeat && (id <= GES.edgeTip || id === GES.ramp || id === GES.sleeve || id === GES.tabs || id === GES.rodMagnet);
    if (!gan && !(id >= AO.gear && id <= AO.cap) && !hardware?.palette[id]) continue;
    if (!ranges.has(id)) ranges.set(id, []);
    ranges.get(id)!.push(i);
  }
  // The clear covers are drawn after the opaque fasteners. Only remove
  // the requested triangles and retain each material group in both views.
  // Cutting the index buffer at the first edge rod also hid clear caps.
  let collecting: Set<number> | undefined;
  type View = { index: typeof indices.array; groups: typeof geometry.groups };
  // A blank cap-to-axis carrier also needs an isolated view. Cache the
  // four combinations lazily, always filtering from the complete mould.
  type Mode = 'full' | 'isolated' | 'blank' | 'blankIsolated';
  const views: Partial<Record<Mode, View>> = {};
  let active: Mode = 'full';
  function filterParts(enabled: boolean, blank = false) {
    const mode: Mode = enabled ? blank ? 'blankIsolated' : 'isolated' : blank ? 'blank' : 'full';
    if (mode === active) return;
    let view = views[mode];
    if (!view) {
      const full = views.full ??= { index: indices.array.slice(), groups: geometry.groups };
      const groups: typeof geometry.groups = [];
      const index = full.index.slice();
      let count = 0;
      for (const group of full.groups.length ? full.groups : [{ start: 0, count: indices.count, materialIndex: 0 }]) {
        const start = count;
        for (let i = group.start; i < group.start + group.count; i += 3) {
          const id = surface.getX(full.index[i]);
          if (blank && id === hardware?.capMagnets?.carrier) continue;
          if (enabled && (kind === 'edge' ? id === GES.edgeTip || id === GES.edgeRod : !collecting?.has(id))) continue;
          index[count++] = full.index[i];
          index[count++] = full.index[i+1];
          index[count++] = full.index[i+2];
        }
        if (full.groups.length && count > start) groups.push({ ...group, start, count: count - start });
      }
      view = views[mode] = { index: index.subarray(0,count), groups };
      collecting = undefined;
    }
    geometry.groups = view.groups;
    indices.array.set(view.index);
    indices.needsUpdate = true;
    geometry.setDrawRange(0, view.index.length);
    active = mode;
  }
  const pose = new Matrix4(), v = new Vector3();
  const diagonal = new Vector3(1, 1, 1).normalize();
  const edge = new Vector3(1, 0, 1).normalize();
  function move(id: number, lift: number, clockwise = 0, axis = Z, pivot?: Vector3) {
    collecting?.add(id);
    pose.makeRotationAxis(axis, -clockwise);
    for (const i of ranges.get(id) ?? []) {
      v.fromArray(rest, i * 3);
      if (pivot) v.sub(pivot);
      v.applyMatrix4(pose).addScaledVector(axis, lift);
      if (pivot) v.add(pivot);
      p.setXYZ(i, v.x, v.y, v.z);
      v.fromArray(normal, i * 3).applyMatrix4(pose);
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
  // Move the centreline of each winding. Scaling the wire itself made a
  // round spring look like a wide ribbon on separation. Once the spring
  // reaches its estimated free length, the washers continue independently.
  function moveCoil(id: number, lower: number, upper: number) {
    collecting?.add(id);
    const wire = ranges.get(id);
    if (!wire?.length) return;
    // A loose V11 spring is visibly longer than its outside diameter.
    const extension = Math.min(upper - lower, hardware?.moyu ? 6.4 : 2.35);
    const center = (lower + upper) * .5;
    for (let i = 0; i < wire.length; i += WIRE_SIDES) {
      const progress = coilProgress(i / (wire.length - WIRE_SIDES));
      const lift = center + (progress - .5) * extension;
      for (let j = i; j < i + WIRE_SIDES; j++) {
        const k = wire[j];
        p.setZ(k, rest[k * 3 + 2] + lift);
      }
    }
  }
  return (settings: MaglevSettings, spread: number, gap = 0, adjuster = false) => {
    const blank = kind === 'center' && !!hardware?.capMagnets?.empty(settings);
    if (kind === 'center' && adjuster && !(blank ? views.blankIsolated : views.isolated)) collecting = new Set<number>();
    const { travel, tension, repulsion } = settings;
    hardware?.pose?.(kind, settings, spread, gap, move, moveCoil);
    if (kind === 'center' && hardware?.moyu) {
      const parts = hardware.moyu;
      // Clockwise advances the orange cam and its follower together.
      // Counterclockwise advances just the green follower (CN220276263U).
      const lift = Math.max(0, (spread - .22) / .78);
      const axis = moyuTravel(travel);
      const gear = moyuLift(travel, 'travel');
      const follower = gear + moyuLift(tension, parts.tensionTrack ?? 'tension');
      const orange = travel * Math.PI / 8;
      const mint = orange - tension * Math.PI / 8;
      const lower = 10.8 * lift + .47 * gap + follower;
      const upper = axis + (parts.coil ? 15.35 * lift + .7 * gap : 13.9 * lift + .63 * gap);
      // In the isolated view lift the toothed wheel above the lip of the
      // socket so its underside and the stepped track can both be seen.
      const wheel = 3.8 * lift + (.14 + .29 * lift) * gap + gear;
      for (const id of [parts.gear, parts.number]) move(id, wheel, orange);
      move(parts.cup, 7.9 * lift + .35 * gap + follower, mint);
      move(parts.lower, lower);
      move(parts.upper, upper);
      if (parts.coil) moveCoil(parts.coil, lower, upper);
      const retainer = 16.9 * lift + .85 * gap + axis;
      move(parts.cap, retainer);
      if (parts.seam) move(parts.seam, retainer);
    } else if (kind === 'center' && (!hardware || hardware.ganCenter)) {
      const separation = Math.max(0, (spread - .32) / .68);
      const preload = .071 * camLevel(tension, 12);
      move(GES.springSeat, 6.7 * separation + gap * .1 + preload, (tension + 4) * step);
      move(GES.lowerRing, 10.8 * separation + gap * .25 + preload);
      move(GES.upperRing, 12.3 * separation + gap * .45);
      move(GES.ramp, 14.1 * separation + gap * .6, travel * Math.PI / 9);
      for (const id of [GES.tension, GES.outerInk]) move(id, 6.7 * separation + gap * .1, (tension + 4) * step);
      for (const id of [GES.travel, GES.sleeve, GES.innerInk]) move(id, 16.1 * separation + gap * .75, travel * Math.PI / 9);
      for (const id of [GES.screw, GES.cross]) move(id, 17.7 * separation + gap * .85);
    } else if (kind === 'corner' && (!hardware || hardware.ganRods)) {
      const angle = Math.min(spread / .2, 1) * Math.PI / 3;
      const extraction = Math.max(0, (spread - .2) / .8);
      for (const id of [GES.rodTip, GES.cornerRod, GES.tabs, GES.rodMagnet]) move(id, -11.2 * extraction, angle, diagonal);
    } else if (kind === 'edge' && (!hardware || hardware.ganRods)) {
      filterParts(!repulsion);
      for (const id of [GES.edgeTip, GES.edgeRod]) move(id, -6.8 * spread, 0, edge);
    }
    if (kind === 'center') filterParts(adjuster, blank);
    n.needsUpdate = true;
    p.needsUpdate = true;
  };
}
