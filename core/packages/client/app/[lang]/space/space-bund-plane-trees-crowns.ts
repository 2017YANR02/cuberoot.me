import { DoubleSide, Vector3 } from 'three';
import { avenueFinish } from './space-bund-plane-trees-finish';
import type { Specimen } from './space-bund-plane-trees-sites';
import type { Vec3 } from './space-state';
import { Plants, leaf } from './space-xuhui-botany';
import { tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { Sheet } from './space-xuhui-sheet';

type Joint = [center: Vector3, radius: number];
const polar = (point: Vector3, radius: number, angle: number, rise: number) =>
  new Vector3(point.x + radius * Math.cos(angle), point.y + rise, point.z + radius * Math.sin(angle));

// Use the existing packed West Bund atlas and crown lighting. The plane
// trees in the open paving also need the low forks, mottled bark, flared
// roots and the young tree braces visible from the adjacent crossing.
export class AvenueTrees {
  private plants: Plants;
  private limbs: Sheet;
  private ridges: Sheet;

  constructor(private p: Plot, private hardware: Plot) {
    this.plants = new Plants(p);
    this.limbs = new Sheet(p, 'trunks');
    this.ridges = new Sheet(p, 'bark-ridge');
    avenueFinish(p.paint('trunks', 0x655c49, .016, .915, .017), 'bark');
    avenueFinish(p.paint('bark-ridge', 0x544a38, .016, .934, .017), 'ridge');
    avenueFinish(p.paint('exfoliating bark', 0x736b54, .02, .938, .023), 'bark');
    p.paint('fan leaves', 0x96a852, .004, .881, .019).side = DoubleSide;
  }

  finish() {
    this.limbs.flush();
    this.ridges.flush();
    this.plants.flush();
    return this.p.finish();
  }

  shrub(x: number, y: number, z: number, height: number) {
    this.plants.bush(x, y, z, .382 + this.p.random() * .066, height);
  }

  // The frame follows the direction of growth. Each collar shares a
  // ring with its neighbours even through a sharply bent branch.
  private bough(nodes: Joint[], sides: number, surface: 'plane' | 'scales' | 'ridge' = 'plane') {
    const mottled = surface === 'scales';
    const batch = surface === 'ridge' ? this.ridges : this.limbs;
    const first = nodes[0][0];
    let basis = new Vector3(1, 0, 0);
    let arc = 0;
    const rings = nodes.map(([center, r], i) => {
      const [before, lo] = nodes[i - 1] ?? nodes[i], [after, hi] = nodes[i + 1] ?? nodes[i];
      const axis = after.clone().sub(before);
      const taper = (lo - hi) / axis.length();
      axis.normalize();
      if (Math.abs(axis.dot(basis)) > .95) basis = new Vector3(0, 0, 1);
      basis.addScaledVector(axis, -axis.dot(basis)).normalize();
      const cross = axis.clone().cross(basis);
      arc += center.distanceTo(before);
      return Array.from({ length: sides }, (_, j) => {
        const a = j * tau / sides;
        const radial = basis.clone().multiplyScalar(Math.cos(a)).addScaledVector(cross, Math.sin(a));
        const flute = Math.cos(5 * a + first.z + .354 * arc) * (mottled && i < 2 ? .138 : .041);
        const point = center.clone().addScaledVector(radial, r * (1 + flute));
        const normal = radial.addScaledVector(axis, taper).normalize();
        return { point, normal, arc };
      });
    });
    for (let i = 1; i < rings.length; ++i) for (let j = 0; j < sides; ++j) {
      const k = (j + 1) % sides, du = nodes[0][1] * tau / sides;
      const a = rings[i - 1][j], b = rings[i - 1][k], c = rings[i][k], d = rings[i][j];
      batch.quad(a.point.toArray(), b.point.toArray(), c.point.toArray(), d.point.toArray(),
        a.normal.toArray(), b.normal.toArray(), c.normal.toArray(), d.normal.toArray(),
        [a.arc, j * du], [b.arc, (j + 1) * du], [c.arc, (j + 1) * du], [d.arc, j * du]);
      if (!mottled || i < 2 || this.p.random() > .237) continue;
      // Raised, irregular patches of old bark follow the actual triangular
      // surface of the stem, including the swollen joints near the fork.
      const patch = (u: number, v: number): Vec3 => {
        const q = u >= v
          ? a.point.clone().multiplyScalar(1 - u).addScaledVector(b.point, u - v).addScaledVector(c.point, v)
          : a.point.clone().multiplyScalar(1 - v).addScaledVector(c.point, u).addScaledVector(d.point, v - u);
        return q.addScaledVector(a.normal, .0025).toArray();
      };
      const u = .43 + .15 * this.p.random(), v = .38 + .24 * this.p.random();
      const border = Array.from({ length: 7 }, (_, n) => {
        const a = n * tau / 7, s = .139 + .174 * this.p.random();
        return patch(u + s * Math.cos(a), v + .65 * s * Math.sin(a));
      });
      const heart = patch(u, v);
      border.forEach((pt, n) => this.p.tri('exfoliating bark', heart, pt, border[(n + 1) % border.length]));
    }
  }

  private brace(foot: Vector3, trunk: Vector3, diameter: number, phase: number) {
    const p = this.hardware;
    const band = (a: number, h: number, extra = 0) => polar(trunk, diameter * .562 + extra, a, h);
    for (let i = 0; i < 12; ++i) {
      const a = tau * i / 12, b = tau * (i + 1) / 12;
      p.quad('ties', band(a, -.08).toArray(), band(a, .078).toArray(),
        band(b, .078).toArray(), band(b, -.08).toArray());
      for (const h of [-.043, .041]) {
        p.quad('iron', band(a, h - .007, .004).toArray(), band(a, h + .007, .004).toArray(),
          band(b, h + .007, .004).toArray(), band(b, h - .007, .004).toArray());
      }
      p.quad('ties', band(a, .078).toArray(), band(a, .078, -.022).toArray(),
        band(b, .078, -.022).toArray(), band(b, .078).toArray());
    }
    for (let i = 0; i < 3; ++i) {
      const a = phase + i * tau / 3;
      const toe = polar(foot, .713, a, -.041), tip = band(a, .139);
      p.taper('stakes', toe.toArray(), tip.toArray(), .077, .056, 7);
      const wrap = (t: number) => toe.clone().lerp(tip, t).toArray();
      p.taper('ties', wrap(.012), wrap(.081), .083, .082, 7);
      p.taper('ties', wrap(.909), wrap(.966), .072, .07, 7);
      p.beam('ties', wrap(.942), band(a + .672, .029).toArray(), .032, 5);
      // Close the sawn end using the same radial basis as Plot.taper.
      const axis = tip.clone().sub(toe).normalize();
      const x = new Vector3(0, 0, 1).cross(axis).normalize(), y = axis.clone().cross(x);
      const cap = (j: number) => tip.clone().addScaledVector(x, .028 * Math.cos(j * tau / 7))
        .addScaledVector(y, .028 * Math.sin(j * tau / 7)).toArray();
      for (let j = 0; j < 7; ++j) p.tri('stakes', tip.toArray(), cap(j), cap(j + 1));
    }
  }

  private spray(root: Vector3, from: Vector3, at: Vector3, azimuth: number,
    width: number, height: number, count: number, tile: number = leaf.plane) {
    const outward = at.clone().sub(root);
    outward.y -= height * .56;
    outward.normalize();
    for (let i = 0; i < count; ++i) {
      // All the cutout twigs sprout along a real branch. Stagger both the
      // points of origin and the inclination of the upper and lower leaves.
      const angle = azimuth + tau * i / count + .87 * (this.p.random() - .5);
      const q = at.clone().lerp(from, i === 0 ? 0 : .075 + .723 * this.p.random());
      const across = i % 3 === 1;
      const tilt = (across ? .496 : .084) + .336 * this.p.random();
      const size = width * (.811 + .394 * this.p.random());
      const normal = polar(outward, tilt * .429, angle, .14).normalize();
      const reach = size * tilt, rise = size * ((across ? .325 : .681) + .414 * this.p.random());
      // The atlas contains a clear margin under each stem.
      const origin = polar(q, -.14 * reach, angle, -.14 * rise);
      this.plants.spray(tile, 'tree', origin.x, origin.y, origin.z, size * (1.06 + .266 * this.p.random()),
        rise, angle - Math.PI / 2, reach,
        .904 * this.p.random() - .452, normal.toArray());
    }
  }

  private plane(t: Specimen, foot: Vector3, phase: number) {
    const { h, r, staked } = t;
    const p = this.p;
    const trunk = h * (staked ? .0132 : .0159 + .0036 * p.random());
    const rise = h * .129 + 1.563;
    const ankle = polar(foot, .019, phase, .139);
    const waist = polar(foot, .056, phase + .2, .541);
    const collar = polar(foot, .094, phase, 2.037);
    const fork = polar(foot, .145, phase + .44, rise);
    this.bough([[polar(foot, 0, 0, -.057), trunk * 1.49], [ankle, trunk * 1.25],
      [waist, trunk * 1.07], [polar(foot, .09, phase - .12, 1.22), trunk * .963],
      [collar, trunk * .847], [fork, trunk * .884]], 12, 'scales');
    if (staked) this.brace(foot, collar, 1.734 * trunk, phase);
    for (let i = 0; i < 5; ++i) {
      const a = i * tau / 5 - phase;
      const reach = .291 + .045 * p.random();
      this.bough([[polar(foot, trunk * .49, a, .32), trunk * .47],
        [polar(foot, trunk, a, .137), trunk * .56],
        [polar(foot, reach * .76, a + .061, .037), trunk * .341],
        [polar(foot, reach, a - .053, -.031), .023]], 5);
    }
    const count = staked ? 5 : 6;
    for (let i = 0; i < count; ++i) {
      const a = phase + i * 2.4 + .33 * p.random(), fraction = i / (count - 1);
      const d = trunk * (.643 - .264 * fraction);
      const base = fork.clone().lerp(collar, .338 * (1 - fraction));
      const joint = polar(foot, r * (.536 + .123 * p.random() - .365 * fraction), a + .19,
        Math.max(rise + .84, h * (.442 + .188 * fraction + .053 * p.random())));
      // The lowest joint on a sapling can be below an adult's elbow.
      // Interpolate between its own fork and joint to keep the sweep open.
      const mid = polar(fork, r * (.215 + .127 * p.random()) * (1 - .64 * fraction), a,
        (joint.y - fork.y) * (.412 + .164 * p.random()));
      const tip = polar(foot, r * (.743 - .562 * fraction), a, h * (.621 + .226 * fraction + .033 * p.random()));
      this.bough([[base, d], [mid, d * .822], [joint, d * .549], [tip, .016]], 6);
      for (const side of [-1, 1]) {
        const angle = a + side * (.298 + .445 * p.random());
        const twig = polar(foot, r * (.837 - .231 * fraction), angle, h * (.499 + .215 * fraction + .098 * p.random()));
        p.taper('bark-ridge', joint.toArray(), twig.toArray(), d * .817, .026, 4);
        this.spray(foot, joint, twig, angle, r * (.479 + .179 * p.random()), h, 6);
      }
      const lateral = polar(joint, r * (.26 + .19 * p.random()), a + .831, r * (.35 + .38 * p.random()));
      p.taper('bark-ridge', mid.toArray(), lateral.toArray(), d * .696, .017, 4);
      this.spray(foot, mid, lateral, a + .831, r * (.44 + .151 * p.random()), h, 5);
      this.spray(foot, joint, tip, a, r * (.563 + .139 * p.random()), h, 7);
      this.spray(foot, mid, joint, a - .34, r * .512, h, 4);
    }
  }

  // In the grass beds the older trees retain their central leader. A
  // continuous sweep keeps the trunk closed even at a pronounced elbow.
  private mature(t: Specimen, foot: Vector3, phase: number) {
    const { h, r } = t;
    const p = this.p, camphor = t.species === 'camphor';
    const tile = camphor ? leaf.camphor : leaf.plane;
    const trunk = h * (.0163 + .0047 * p.random());
    const fork = polar(foot, h * (.014 + .031 * p.random()), phase, h * (.249 + .091 * p.random()));
    const stem = polar(fork, .17 * r, phase - .71, .188 * h);
    const top = polar(stem, .22 * r, phase + 2.4, .275 * h);
    this.bough([[polar(foot, 0, 0, -.082), trunk * 1.56],
      [polar(foot, .018, phase, .142), trunk * 1.13],
      [foot.clone().lerp(fork, .48), trunk * .96],
      [fork, trunk * .83], [stem, trunk * .53], [top, .026]], 9, camphor ? 'ridge' : 'plane');
    const count = camphor ? 8 : 7;
    for (let i = 0; i < count; ++i) {
      const a = phase + i * 2.39996 + .623 * p.random(), f = i / count;
      const base = f < .51 ? fork.clone().lerp(stem, f) : stem.clone().lerp(top, f - .475);
      const elbow = polar(base, r * (.33 + .25 * p.random()), a + .16, h * (.082 + .068 * p.random()));
      const tip = polar(elbow, r * (.472 - .215 * f), a - .29, h * (.049 + .087 * p.random()));
      const d = trunk * (.424 - .164 * f);
      this.bough([[base, d], [elbow, d * .601], [tip, .012]], 5, camphor ? 'ridge' : 'plane');
      const lateral = polar(elbow, .329 * r, a + 1.87, .147 * h);
      p.taper('bark-ridge', elbow.toArray(), lateral.toArray(), d * .88, .012, 4);
      this.spray(foot, base, elbow, a, r * .591, h, 3, tile);
      this.spray(foot, elbow, tip, a, r * (.59 + .184 * p.random()), h, 6, tile);
      this.spray(foot, elbow, lateral, a + 1.87, r * .665, h, 5, tile);
    }
    this.spray(foot, stem, top, phase, r * .893, h, 8, tile);
  }

  private ginkgo(t: Specimen, foot: Vector3, phase: number) {
    // A fine upright leader with short alternating sprays distinguishes
    // these trees from the pollarded planes. Use summer foliage throughout.
    const { h, r } = t;
    const stem = (f: number) => polar(foot, .173 * f, phase + .81 * f, f * h);
    this.bough([[stem(-.011), .141], [stem(.068), .099], [stem(.329), .077],
      [stem(.615), .043], [stem(.914), .012]], 8, 'ridge');
    for (let i = 0; i < 15; ++i) {
      const f = i / 15, a = phase + i * 2.401, start = stem(.314 + f * .53);
      const tip = polar(start, r * (.757 - .544 * f), a, h * (.14 + .054 * this.p.random()));
      this.p.taper('bark-ridge', start.toArray(), tip.toArray(), .065 - f * .033, .016, 5);
      this.spray(foot, start, tip, a, r * (.591 - .244 * f), h, 6, leaf.lime);
      // Resolved fan blades at the outer ends of the lower shoots.
      if (i >= 8) continue;
      for (let j = 0; j < 5; ++j) {
        const base = start.clone().lerp(tip, .715 + j * .068);
        const angle = a + j * 2.381;
        const fan = (u: number) => polar(base, .132, angle + u, .081 - .069 * u * u);
        for (let k = -2; k < 2; ++k) this.p.tri('fan leaves', base.toArray(), fan(.34 * k).toArray(), fan(.34 * (k + 1)).toArray());
      }
    }
  }

  grow(t: Specimen, y: number, inGrate: boolean) {
    const foot = new Vector3(t.x, y, t.z), phase = t.x * .689 + t.z * .413;
    if (t.species === 'ginkgo') this.ginkgo(t, foot, phase);
    else if (inGrate || t.staked) this.plane(t, foot, phase);
    else this.mature(t, foot, phase);
  }
}
