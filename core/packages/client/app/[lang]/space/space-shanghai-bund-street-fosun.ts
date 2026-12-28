import { Path, Vector2 } from 'three';
import { fosunKit, level, type FosunKit } from './space-shanghai-fosun-art-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Heatherwick describes embossed, interlaced metal sleeves, with the
// texture strongest near the ground. Only articulate the two low runs of
// the outer curtain. The surface relief and spacing are visual estimates.
// https://heatherwick.com/project/bund-finance-centre/
function weave({ g, m, plan }: FosunKit) {
  // Match the frozen outboard track of space-shanghai-fosun-art-veil,
  // including the actual octagonal cross sections. No second curtain.
  const path = new Path(plan(.76).map(([x, z]) => new Vector2(x, z)));
  path.closePath();
  const gilt = new Members(g, m.gold), bronze = new Members(g, m.bronze);
  for (let i = 0; i < 230; i++) {
    const t = i / 230, a = (t - .098) * 4 * Math.PI;
    const bottom = 20.64 - 3.83 - (15.65 - 3.83) * (1 - Math.cos(a)) / 2;
    if (bottom > 6.45) continue;
    const { x, y: z } = path.getPoint(t);
    const radius = .185 + .012 * Math.sin(i * 2.72) + .007 * Math.cos(3 * a);
    // The margins tuck into the sleeve. Different ridge heights let one
    // strand catch the light over the other at each crossing.
    for (const sign of [-1, 1]) {
      const strand = sign > 0 ? gilt : bronze;
      const point = (j: number, edge: number): Vec3 => {
        const angle = j * Math.PI / 4;
        const r = radius + (edge ? -.002 : sign > 0 ? .011 : .006);
        const y = bottom + .345 + (j % 2 ? sign : -sign) * .129 + edge * .026;
        return [x + r * Math.cos(angle), y, z + r * Math.sin(angle)];
      };
      for (let j = 0; j < 8; j++) {
        for (const e of [-1, 0]) {
          strand.quad(point(j, e), point(j, e + 1), point(j + 1, e + 1), point(j + 1, e));
        }
      }
    }
  }
  gilt.flush();
  bronze.flush();
}

// The venue gives a 24 x 15.6 m lobby, 4 m high. Fit the metal head
// channels, patch plates and pivots to the two existing glazed screens.
// Sizes of the fittings are estimated from the opening and the parked folds.
// https://www.fosunfoundation.com/zh/fosun-foundation-shanghai
function portals({ box, post, m }: FosunKit) {
  const edge = 5.06 / 2, pitch = (7.8 - edge) / 4;
  const head = level.foyer + 3.14;
  for (const end of [-1, 1]) {
    // The original downlight remains exposed under the outer return.
    box(end * 12.071, head + .085, 0, .177, .079, 5.53, m.dark);
    box(end * 12.159, head + .092, 0, .026, .094, 5.59, m.bronze);
    box(end * 12.169, head + .141, 0, .044, .022, 5.61, m.gold);
    for (const side of [-1, 1]) {
      box(end * 12.066, 1.62, side * (edge + .038), .058, 3.104, .061, m.bronze);
      for (const y of [.127, 3.06]) {
        box(end * 11.656, y, side * 2.58, .782, .094, .083, m.dark);
        for (let i = 0; i < 3; i++) {
          post(end * (11.82 - .247 * i), y, side * 2.567, .034, .142, m.gold, 8);
        }
      }
      for (let i = 1; i < 4; i++) {
        const z = side * (edge + pitch * i);
        for (const y of [.211, head - .074]) {
          box(end * 12.041, y, z, .035, .119, .181, m.bronze);
          box(end * 12.062, y, z, .017, .083, .039, m.gold);
        }
      }
    }
  }
}

export const fosunStreet: ShanghaiSite = {
  key: 'fosunStreet', ways: [], requires: [520214798],
  build(lots, material, font) {
    const site = fosunKit(lots, material, font);
    const name = 'Fosun Foundation entrance and weave';
    site.g.group.name = name;
    site.m.gold.name = name + ' gilt edges';
    site.m.bronze.name = name + ' bronze relief';
    site.m.dark.name = name + ' recessed channels';
    weave(site);
    portals(site);
    return site.complete();
  },
};
