import * as THREE from 'three';
import { deck } from './antonis-fittings';
import type { XYZ } from './kit';

export const deckUnder = deck - .23;
export type Bay = { number:number; z:number; halfWidth:number; halfLength:number };

// The seven openings fit the photograph and particulars for the 1989
// Antonis I. Angelicoussis. The Shanghai reports give no IMO number.
// https://zousen-shiryoukan.jasnaoe.or.jp/wp/wp-content/uploads/item/funenokagaku/funenokagaku-vol43-06.pdf#page=15
// Estimate clear hatch dimensions from Neda's same-beam, same-length
// Hitachi Panamaxes. Frame pitch and all steelwork are visual estimates.
// https://www.nedamaritime.gr/img/media_room/brochures/32P-NEDA-DRY-CARGO.pdf#page=18
export const pitch = 23;
export const bays: Bay[] = Array.from({ length:7 }, (_, i) => ({
  number:i + 1,
  z:-90 + pitch * (i + .5),
  halfWidth:i === 0 ? 6.48 : 7.29,
  halfLength:i === 0 ? 8.17 : 8.6,
}));

export function noiseGenerator(seed:number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Hard-edged plate lofts. Each transverse profile is ordered counter-clockwise
// in XY, with successive profiles running aft. No shared normals across folds.
export class Plating {
  private readonly points:number[] = [];

  face(a:XYZ, b:XYZ, c:XYZ, d:XYZ) {
    this.points.push(...a, ...b, ...c, ...a, ...c, ...d);
  }

  band(a:XYZ[], b:XYZ[], close = true) {
    for (let i = 0; i < a.length - (close ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      this.face(a[i], a[j], b[j], b[i]);
    }
  }

  // Cargo ends have a ragged top edge. A triangle fan from a corner can
  // cross the valleys, leaving inverted slivers when the load is removed.
  end(profile:XYZ[], reverse = false) {
    const outline = profile.map(([x, y]) => new THREE.Vector2(x, y));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline, [])) {
      if (reverse) this.points.push(...profile[a], ...profile[c], ...profile[b]);
      else this.points.push(...profile[a], ...profile[b], ...profile[c]);
    }
  }

  loft(profiles:XYZ[][]) {
    this.end(profiles[0], true);
    for (let i = 1; i < profiles.length; i++) this.band(profiles[i - 1], profiles[i]);
    this.end(profiles[profiles.length - 1]);
  }

  geometry() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.points, 3));
    geo.computeVertexNormals();
    return geo;
  }
}
