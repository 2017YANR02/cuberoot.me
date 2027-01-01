import { Path, Vector2 } from 'three';
import type { Face } from './space-shanghai-block';
import { bfcSite, cap, floorPitch, level, s1, s2, signs, type Bfc } from './space-shanghai-bund-bfc-kit';
import { fosunKit } from './space-shanghai-fosun-art-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

type Detail = ShanghaiSite & { maxDistance: number; baseSite: string };

// Match the three frozen tracks in space-shanghai-fosun-art-veil. The
// additional metal is just the turned-out hem of each exposed pendant.
// The existing lacquer on the underside, the wires, collars, and the weave
// 345 mm above the lowest sleeves in fosunStreet all remain visible.
const tracks = [
  { count: 230, inset: .76, head: 20.64, phase: .098, short: 3.83, long: 15.65, r: .185, sides: 8 },
  { count: 225, inset: 1.43, head: 19.83, phase: .033, short: 2.10, long: 15.47, r: .168, sides: 7 },
  { count: 220, inset: 2.10, head: 19.02, phase: -.051, short: 3.47, long: 16.00, r: .153, sides: 7 },
];

function bottom(layer: number, t: number) {
  const { head, phase, long, short } = tracks[layer];
  return head - short - (long - short) * .5 * (1 - Math.cos((t - phase) * 4 * Math.PI));
}

export const veil: Detail = {
  key: 'shiliupuVeil', ways: [], requires: [520214798],
  baseSite: 'fosunArt', maxDistance: 172,
  build(lots, material, font) {
    const { g, m, plan, complete } = fosunKit(lots, material, font);
    const name = 'Fosun Foundation turned hems';
    g.group.name = name;
    m.gold.name = name + ' polished lip';
    m.bronze.name = name + ' rolled edge';
    m.coupler.name = name + ' shadow return';
    const metal = new Members(g, m.gold), bronze = new Members(g, m.bronze);
    const returnFace = new Members(g, m.coupler);
    tracks.forEach(({ count, inset, phase, short, long, r, sides }, layer) => {
      const path = new Path(plan(inset).map(([x, z]) => new Vector2(x, z)));
      path.closePath();
      const perimeter = path.getLength();
      for (let i = 0; i < count; i++) {
        const t = (i + .373 * layer) / count;
        const y = bottom(layer, t);
        // Skip the two interior runs where another curtain hides their
        // bottom edge. Keep the arc facing the street continuous.
        if (layer && y >= Math.min(bottom(0, t), bottom(layer - 1, t))) continue;
        const angle = (t - phase) * 4 * Math.PI;
        const radius = r + .012 * Math.sin(i * 2.72) + .007 * Math.cos(3 * angle);
        const slope = -2 * Math.PI * (long - short) * Math.sin(angle) / perimeter;
        const p = path.getPoint(t);
        const tangent = path.getPoint((t + .0006) % 1).sub(path.getPoint((t + .9994) % 1)).normalize();
        const sample = (j: number, radial: number, lift: number): Vec3 => {
          const a = j * Math.PI * 2 / sides;
          const x = Math.cos(a), z = Math.sin(a);
          const cut = slope * radius * (tangent.x * x + tangent.y * z);
          return [p.x + x * radial, y + cut + lift, p.y + z * radial];
        };
        const surface = layer ? bronze : metal;
        for (let j = 0; j < sides; j++) {
          const a = sample(j, radius + .029, .052), b = sample(j + 1, radius + .029, .052);
          surface.quad(a, sample(j, radius - .002, .139), sample(j + 1, radius - .002, .139), b);
          returnFace.quad(sample(j, radius - .002, .009), a, b, sample(j + 1, radius - .002, .009));
        }
      }
    });
    for (const m of [metal, bronze, returnFace]) m.flush();
    return complete();
  },
};

// S1 and S2 use staggered parapets and a continuous service zone. Cover
// only the existing vent backing, without covering the glazed floors, the
// central 2.64 m slot, or the transparent meeting room on S2.
function louvres({ m }: Bfc, f: Face, top: number) {
  const shoulders = [top - 28 * floorPitch, top - 20 * floorPitch, top - 12 * floorPitch, top];
  for (const y of [level(14), level(27)]) {
    const tier = shoulders.findIndex(c => c > y);
    const half = 11.34 - [1.885, 1.422, .887, .471][tier] - .058;
    for (let j = 0; j < 6; j++) {
      const h = y + (j - 2.5) * .298;
      const p = (s: number, v: number, d: number) => f(s * half, h + v, d);
      // Fold a full-length blade so that the silver edge projects beyond
      // the dark recessed throat. Its back lands on the current grille.
      m.frame.quad(p(1, -.026, -.078), p(1, .067, -.218), p(-1, .067, -.218), p(-1, -.026, -.078));
      m.shade.quad(p(1, -.078, -.077), p(-1, -.078, -.077), p(-1, -.038, -.214), p(1, -.038, -.214));
      sheet(m.copper, f, h - .078, h - .026, -half, half, -.077);
    }
    for (const s of signs) {
      cap(f, m.frame, s * half, y, -.136, .109, 1.92, .182);
      const a = s * half;
      sheet(m.gold, f, y - .939, y + .939, a - .018, a + .018, -.038);
    }
    for (let j = -3; j <= 3; j++) {
      const u = j * 2 * half / 7;
      sheet(m.frame, f, y - .951, y + .951, u - .047, u + .047, -.062);
    }
  }
}

export const bfcTrim: Detail = {
  key: 'shiliupuBfcTrim', ways: [], requires: [447024817, 447024809, 520214805, 520214806],
  baseSite: 'bundBfc', maxDistance: 390,
  build(lots, material, font) {
    const k = bfcSite(lots, material, font);
    const name = 'BFC S1 and S2 service louvers';
    k.g.group.name = name;
    for (const id of ['copper', 'frame', 'shade', 'gold'] as const) k.m[id].material.name = name + ' ' + id;
    for (const centre of [s1, s2]) {
      const [x, z] = centre;
      const leading = centre === s1 ? 1 : -1;
      for (const sx of signs) for (const sz of signs) {
        const tier = Number(sx !== leading) + Number(sz === leading);
        const top = [180, level(42), level(40)][tier];
        louvres(k, k.frame(x + sx * 12.66, z + sz * 24, sz === 1 ? 0 : Math.PI), top);
        louvres(k, k.frame(x + sx * 24, z + sz * 12.66, -sx * Math.PI / 2), top);
      }
    }
    return k.build();
  },
};
