import { BoxGeometry, CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, type Lot } from './space-shanghai-block';
import { floorY, plan } from './space-bund-regent-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { both, studio, type Studio } from './space-bund-regent-interiors-kit';
import { furniture, type Furniture } from './space-bund-regent-interiors-furniture';
import { guestFixtures } from './space-bund-regent-interiors-guest';
import { bathroom, entry } from './space-shanghai-regent-twin-entry';
import { beds } from './space-shanghai-regent-twin-beds';
import { lounge } from './space-shanghai-regent-twin-lounge';

// The 2 Double Classic Bund View is listed on level 5. Its exact bay
// is not published. Use one existing south opening above the podium,
// leaving both upper King rooms and the terrace partitions in place.
const [west, glazing] = plan(390, 461);
const [east] = plan(490, 461);
const ceiling = 2.902;

function envelope(k: Studio, f: Furniture) {
  const { box, disc, place, m } = k;
  // Stone runs to the threshold. The transition to parquet is flush.
  box(m.shell, 0, -.006, -1.064, 4.662, .012, 3.672);
  box(m.oak, 0, -.006, 4.07, 4.665, .012, 6.556);
  box(m.gold, 0, -.0055, .782, 4.636, .011, .02);
  box(m.plaster, 0, 2.968, 2.225, 4.69, .132, 10.25);
  // Flat traceries in the vanity floor. The pattern terminates at the
  // edge band, away from the open door, instead of extending under the bed.
  box(m.terrazzo, 0, .002, -.395, 2.174, .004, 2.086);
  k.coving(0, -.395, .0029, 2.186, 2.098, m.bronze, .012, .0058);
  for (const s of both) {
    const x = s * 2.315;
    box(m.washed, s * 2.356, 1.519, 2.228, .082, 3.038, 10.244);
    box(m.wenge, x, .045, 2.272, .03, .09, 10.112);
    box(m.bronze, x, .096, 2.271, .033, .01, 10.109);
    box(m.walnut, s * 2.293, 2.801, 2.245, .089, .202, 10.116);
    box(m.gold, s * 2.267, 2.696, 2.245, .043, .009, 10.11);
    for (const z of [-1.466, .32, 1.171, 2.235, 3.299, 4.995, 6.026, 6.87]) {
      box(m.grey, s * 2.312, 1.398, z, .01, 2.583, .008);
    }
    // The concertina screens are parked open. Their rails frame two
    // continuous paths past the washstand and along either side of the beds.
    box(m.walnut, 2.277 * s, 1.35, .655, .078, 2.69, .351, .023);
    for (let j = 0; j < 3; ++j) {
      place(s * (2.198 - j * .044), 0, .653, (j % 2 ? -s : s) * .05, () => {
        box(m.walnut, 0, 1.31, 0, .031, 2.555, .425);
        box(m.bronze, 0, 1.31, .214, .035, 2.56, .011);
        for (const u of both) box(m.linen, u * .0161, 1.31, 0, .0032, 2.464, .351);
      });
    }
    for (const y of [.35, 1.36, 2.294]) disc(m.gold, 2.137 * s, y, .881, .014, .074);
    box(m.wenge, s * 2.111, 1.103, .883, .025, .215, .031, .007);
    for (const z of [-.684, 1.712, 3.589, 6.31]) f.spotlight(s * 1.815, ceiling, z, .72);
    box(m.glow, s * 1.247, 2.71, .4, 1.56, .015, .017);
  }
  // Lintel and a narrow return-air grille above the screens.
  box(m.walnut, 0, 2.772, .627, 4.545, .26, .425);
  box(m.smoke, 0, 2.747, .843, 4.483, .141, .015);
  for (let i = 0; i < 4; ++i) {
    box(m.bronze, 0, 2.692 + .032 * i, .857, 4.456, .011, .022, 0, -.18);
  }
  for (const x of [-1.58, 1.58]) box(m.bronze, x, 2.612, .647, 1.356, .061, .039);
  for (const z of [1.126, 6.011]) {
    disc(m.linen, 0, 2.894, z, .063, .016);
    disc(m.plaster, 0, 2.881, z, .049, .012);
  }
  f.spotlight(0, ceiling, -.503);
  f.spotlight(.274, ceiling, 3.493);
  f.spotlight(.153, ceiling, 5.545, .8);
}

function terraceDoors(k: Studio, f: Furniture) {
  const { box, m, pane, place, rod } = k;
  // Retain the project balcony and both external piers. Only the dummy
  // suiteGlass bay is omitted in the shell. These rails straddle its plane.
  place(0, 0, glazing, 0, () => {
    box(m.wenge, 0, 2.918, -.055, 4.66, .287, .226);
    box(m.smoke, 0, 2.753, .016, 4.684, .052, .195);
    box(m.smoke, 0, .018, .002, 4.68, .036, .187);
    for (const z of [.063, -.041]) {
      box(m.bronze, 0, .041, z, 4.664, .012, .016);
      box(m.gold, 0, 2.721, z, 4.649, .012, .015);
    }
    for (const s of both) {
      box(m.bronze, s * 2.316, 1.392, 0, .046, 2.697, .186);
      // Stack one leaf behind each sidelight, leaving a real central gap.
      for (const j of [0, 1]) {
        const x = (1.746 - .515 * j) * s, z = .063 - .104 * j;
        pane(x, 1.382, z, 1.074, 2.578);
        for (const edge of both) {
          box(m.smoke, x + edge * .547, 1.381, z, .036, 2.656, .055);
          box(m.bronze, x + edge * .556, 1.381, z - .03, .012, 2.652, .007);
          box(m.smoke, x, 1.381 + edge * 1.305, z, 1.064, .048, .057);
        }
      }
      for (const z of [-.129, .047]) {
        rod(m.bronze, [s * .684, .926, z], [s * .684, 1.318, z], .023);
      }
      for (const y of [.958, 1.286]) rod(m.gold, [s * .684, y, -.129], [s * .684, y, .047], .019);
      f.shutter(2.111 * s, -.211, .376, 2.745, m.walnut);
      f.drape(1.752 * s, -.319, .385, 2.78, m.grey, 6);
      f.drape(1.477 * s, -.198, .224, 2.78, m.silk, 5);
    }
    box(m.walnut, 0, 2.822, -.298, 4.577, .165, .257);
    box(m.gold, 0, 2.74, -.42, 4.569, .012, .019);
  });
}

function twinStudio(site: ReturnType<typeof block>): Studio {
  const base = studio(site), p = base.m;
  // Only this room uses these aliases. The guest fixtures and the custom
  // upholstery share finish batches with the architecture of this bay.
  const blush = regentFinish(site.finish('Pink hydrangea', 0xd8889b, .02, .69, .35), 'peony');
  return {
    ...base,
    // A coarse AO grid is enough on walls and narrow applied mouldings.
    // Keep curved edges and close-up fittings at the shared resolution.
    box(mat, x, y, z, w, h, d, edge = 0, tilt = 0, roll = 0) {
      const bevel = edge > .012 ? edge : 0;
      if (bevel || tilt || roll || Math.max(w, h, d) < .42) {
        base.box(mat, x, y, z, w, h, d, bevel, tilt, roll);
        return;
      }
      const step = Math.min(w, h, d) < .04 ? .475 : .363;
      const grid = (dim: number, side: number) => side < .17 ? 1 : Math.ceil(dim / step);
      base.add(mat, new BoxGeometry(w, h, d, grid(w, Math.max(h, d)),
        grid(h, Math.max(w, d)), grid(d, Math.max(w, h))), x, y, z);
    },
    tube(mat, points, radius, segments = points.length * 2, closed = false) {
      if (radius > .006) return base.tube(mat, points, radius, segments, closed);
      const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)), closed);
      base.add(mat, new TubeGeometry(curve, segments, radius, 4, closed));
    },
    m: {
      ...p, washed: p.linen, ink: p.smoke, piano: p.smoke, shale: p.smoke, silver: p.gold,
      maple: p.oak, tea: p.wenge, crystal: p.mirror, aqua: p.olive,
      garnet: blush, petal: blush, cabernet: blush, ochre: p.olive,
    },
  };
}

export function regentTwinRoom(lots: Lot, material: MaterialFactory, _font: Font) {
  const site = block('Regent Bund twin', [-1119.5, 850], lots, material);
  // regentFinish and bakeInterior use the guest band at 39.15 locally.
  // Group translation moves it onto the lowest tower slab, world Y 10.10.
  const guestBand = floorY(8);
  site.g.group.position.y += floorY(0) - guestBand;
  const k = twinStudio(site);
  const f = furniture(k), guest = guestFixtures(k, f);
  k.place((west + east) / 2, guestBand, 0, 0, () => {
    envelope(k, f);
    terraceDoors(k, f);
    entry(k, Math.PI / 2);
    bathroom(k, f, guest);
    beds(k, f);
    lounge(k, f, guest);
  });
  const result = site.group();
  bakeInterior(result, k.sources);
  return result;
}
