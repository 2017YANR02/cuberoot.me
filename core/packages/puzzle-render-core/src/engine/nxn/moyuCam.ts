import { radial } from './gan16';
import { type Mold, Z } from './speedMold';

// CN220276263U figs. 1–4, pairs 111/211 and 212/321. Two repeats of
// eight seats. The pitch, flank heights and running gaps are estimates.
// The angular profile below drives both the mesh and its axial motion.
const step = Math.PI / 8;
type Track = 'travel' | 'tension' | 'v11';
const tracks = {
  travel:  { rise: .06,  tooth: .064, crest: .8, direction:  1, inner: 3.72, outer: 5.96, base: 19.35, floor: 19.29, roof: 19.92 },
  tension: { rise: .084, tooth: .14,  crest: .8, direction: -1, inner: 5.57, outer: 5.96, base: 21.29, floor: 21.19, roof: 22.07 },
  // The exposed ring on the V11 has a short, steep back (ZiiCube 11, 17).
  v11:     { rise: .084, tooth: .39,  crest: .95, direction: -1, inner: 5.41, outer: 6.01, base: 21.24, floor: 21.17, roof: 22.3 },
};

function phase(position: number) {
  return ((position - 1) % 8 + 8) % 8;
}

// The cover follows the axle. Only the ratchet and spring seat climb
// the small tooth between detents. On reset the track falls seven steps.
function ramp(t: number) {
  return Math.min(t, (8 - t) * 7);
}

/** Fraction of one detent at which the follower starts its drop. */
export function moyuCrest(key: 'travel' | 'tension', weiLong: boolean) {
  return tracks[weiLong && key === 'tension' ? 'v11' : key].crest;
}

export function moyuTravel(position: number) {
  return tracks.travel.rise * ramp(phase(position));
}

export function moyuLift(position: number, track: Track) {
  const t = phase(position), u = t % 1;
  const { rise, tooth, crest } = tracks[track];
  return rise * ramp(t) + tooth * Math.min(u / crest, (1 - u) / (1 - crest));
}

/** Opposing faces follow the same profile in the assembled first position.
 * When the moving half turns, its seat climbs by the maximum height
 * difference, which occurs at the start of each half-turn. */
export function moyuRatchet(m: Mold, track: Track, stationary: number, moving: number) {
  const { inner, outer, base, floor, roof, direction, crest } = tracks[track];
  for (const fixed of [true, false]) {
    const id = fixed ? stationary : moving;
    const sign = fixed ? 1 : -1;
    const root = fixed ? floor : roof;
    const face = base + (fixed ? 0 : .026);
    const section = (t: number, slope: number) => {
      // In the rendering pose position 1 already contributes one rotation step.
      const a = direction * (t - (fixed ? 0 : 1)) * step;
      const z = face + moyuLift(t + 1, track);
      const tangent = radial(a + Math.PI / 2, 1);
      const point = (r: number, side: number, height: number) => {
        const normal = side ? radial(a, side)
          : Z.clone().addScaledVector(tangent, -direction * slope / r).normalize().multiplyScalar(sign);
        return m.vertex(radial(a, r, height), normal, id, side ? .69 : .86);
      };
      return [point(inner,-1,root), point(inner,-1,z-sign*.027),
        point(inner+.035,0,z), point(outer-.035,0,z),
        point(outer,1,z-sign*.027), point(outer,1,root)];
    };
    for (let i = 0; i < 16; i++) {
      for (const [from, to, slices] of [[0,crest,4],[crest,1,1]]) {
        // Keep a crisp change in normal at the catch, with no open edges.
        const slope = (moyuLift(i+1+to, track) - moyuLift(i+1+from, track)) / ((to-from)*step);
        let previous = section(i+from, slope);
        for (let j = 1; j <= slices; j++) {
          const next = section(i+from+(to-from)*j/slices, slope);
          m.link(previous, next, [false, false, false, false, false, true]);
          previous = next;
        }
      }
    }
  }
}
