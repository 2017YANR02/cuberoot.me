import { ShapeUtils, Vector2 } from 'three';
import { between, block, counterclockwise, front, length, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { inset, up } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// The north-facing panorama shows dark breaks in the metal covering,
// pale rainwater pipes across the deep grey band and a planted edge.
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_l.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214320/439039
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214320/439040
// Fold profiles, drainage, entrance linings and planting sizes are estimates. The building,
// canopy and steps belong to bankG08, the front path to bankAJ08.
const way = 865188855;
const anchor: Point = [-3249, 8690];

export const yaohuaAngledDetails: ShanghaiSite = {
  key: 'yaohuaAngledDetails',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, group, finish, outline } = block('Yaohua folded eaves and verge', anchor, lots, material);
    const edge = counterclockwise(outline(way));
    if (edge.length !== 8 || Math.abs(edge[4][1] - 15.9) > .09 || Math.abs(edge[1][0] - 15.9) > .09 ||
        Math.abs(length(edge[3], edge[4]) - 27.147) > .08)
      throw new Error('Recheck the folds and approach of way 865188855');
    const facade = inset(edge, .44);
    const entry = front(facade[3], facade[4]), span = length(facade[3], facade[4]);
    const ash = new Members(g, finish('Oxidised bronze and bark', 0x414742, .126, .69, .044));
    const zinc = new Members(g, finish('Folded zinc', 0xaab6ba, .492, .381, .061));
    const lining = new Members(g, finish('Matt grey reveal lining', 0xb5bdb8, .071, .69, .184));
    const stone = new Members(g, exteriorFinish(finish('Granite aggregate', 0xaea99f, .027, .834, .047), 'tarmac'));
    const turf = new Members(g, bedding(finish('Verge grass', 0x728c47, .011, .922, .041)));
    const sprays = new Members(g, plantMaterial(finish('South verge foliage', 0xb7d89d, .008, .918, .021)));

    // Crown the two existing seams without covering the sheets or vents.
    for (const [back, lip] of [[7, 4], [0, 3]]) {
      const axis = front(edge[back], edge[lip]), run = length(edge[back], edge[lip]);
      const cap = (t: number, u: number, dy: number) => axis((t - .5) * run, 7.26 + .45 * t + dy, u);
      const profile = [[-.217, .018], [-.068, .093], [.063, .093], [.207, .018]];
      for (let j = 1; j < profile.length; j++) {
        const [a, b] = profile[j - 1], [c, d] = profile[j];
        const sheet = j === 2 ? zinc : ash;
        sheet.quad(cap(.004, a, b), cap(.004, c, d), cap(.996, c, d), cap(.996, a, b));
      }
    }

    // Mitre a single open channel around all three river-facing edges.
    // Offset the full outline at each fold to keep adjacent ends identical.
    const section = [[.046, 7.197], [.091, 7.064], [.226, 7.064], [.256, 7.224],
      [.225, 7.231], [.198, 7.095], [.111, 7.095], [.071, 7.208]]
      .map(([d, y]) => inset(edge, -d).map(p => up(p, y)));
    for (const i of [4, 3, 2]) {
      for (let j = 1; j < section.length; j++) {
        const a = section[j - 1], b = section[j];
        const member = j === 3 || j === 4 ? zinc : ash;
        member.quad(a[i + 1], a[i], b[i], b[i + 1]);
      }
      const f = front(facade[i], facade[i + 1]), w = length(facade[i], facade[i + 1]);
      for (const s of [-1, 1]) {
        const u = s * (w / 2 - .417);
        solid(ash, f, [u, 7.049, .581], [.237, .159, .291]);
        zinc.chain([f(u, 7.03, .581), f(u, 6.821, .581), f(u, 6.594, .223),
          f(u, .19, .223), f(u, -.133, .426)], .114, 6);
        for (const y of [.49, 3.51, 6.436])
          solid(ash, f, [u, y, .14], [.143, .052, .292]);
        solid(ash, f, [u, -.167, .482], [.312, .118, .347]);
      }
    }

    // G08 puts the door 1.5 percent left of centre. AJ08 centres the
    // pavement on the entire facade. Join their actual ends, including
    // the projecting graphite nosing, then grade the far end into the yard.
    const centre = -.015 * span, half = .125 * span + 1.04;
    const shoulder = (p: Vec3, q: Vec3) =>
      stone.quad(p, [p[0], -.245, p[2]], [q[0], -.245, q[2]], q);
    for (const [left, right, height, start, width, level, end] of [
      [centre - half, centre + half, -.1875, 4.1125, 4.461, -.196, 4.221],
      [-5.84, 5.84, -.16, 17.3, 5.853, -.227, 18.53],
    ]) {
      const a = entry(left, height, start), b = entry(-width, level, end);
      const c = entry(width, level, end), d = entry(right, height, start);
      stone.quad(a, b, c, d);
      shoulder(a, b);
      shoulder(c, d);
    }

    // The awning has a turned edge. Keep the original braces, recessed
    // sliding doors and lights underneath the canopy unobstructed.
    const lip = .125 * span + .77;
    solid(zinc, entry, [centre, 2.829, 2.968], [2 * lip + .094, .026, .023]);
    for (const s of [-1, 1]) {
      const u = centre + s * (lip + .047);
      zinc.strut(entry(u, 3.236, .054), entry(u, 2.954, 2.917), .024, 4, .044);
      solid(zinc, entry, [u, 2.902, 2.951], [.044, .133, .079]);
    }

    // Close the bright returns at the sidelights without boxing in the
    // existing desk. The dark reveals stop short of both vertical lamps.
    const door = span / 4;
    for (const s of [-1, 1]) {
      const u = centre + s * (door / 2 - .007);
      const a = entry(u, .12, -.204), b = entry(u, .12, -2.34);
      const c = entry(u, 3.31, -2.34), d = entry(u, 3.31, -.204);
      if (s < 0) lining.quad(a, b, c, d);
      else lining.quad(d, c, b, a);
      solid(ash, entry, [u - s * .012, 1.711, -2.34], [.037, 3.16, .104]);
      solid(zinc, entry, [centre + s * (door * .275 - .079), .7145, -1.959], [.052, .777, .036]);
    }
    for (let i = -2; i <= 2; i++)
      solid(lining, entry, [centre + i * .688, 2.043, -3.128], [.659, 1.424, .083]);
    solid(ash, entry, [centre, .223, -1.958], [door * .55 - .087, .178, .038]);

    // The western part of the southern boundary opens onto mature
    // planting. Keep the lighter paved area to the east and road clear.
    const bend: Point = [-14.44, 36.47];
    const verge: Point[] = [[-39.54, 24.83], bend, between(bend, [18.73, 29.75], .49),
      [2.86, 41.94], [-7.15, 49.86], [-20.74, 53.06], [-31.55, 49.65], [-36.31, 43]];
    const rim = verge.map((p, i) => up(p, i < 3 ? -.227 : -.178));
    for (const [i, j, k] of ShapeUtils.triangulateShape(verge.map(([x, z]) => new Vector2(x, z)), []))
      turf.triangle(rim[k], rim[j], rim[i]);
    // AJ08 already closes the two edges against its terrace.
    for (let i = 2; i < verge.length; i++) {
      const j = (i + 1) % verge.length;
      turf.quad(rim[j], up(verge[j], -.417), up(verge[i], -.417), rim[i]);
    }
    for (const [i, [x, z, h, r]] of [
      [-29.3, 41.6, 5.64, 2.51], [-20.7, 44.8, 4.13, 1.72],
      [-15.1, 41.2, 5.22, 2.05], [-7.8, 40.2, 4.66, 1.97], [-2.9, 37.9, 3.42, 1.51],
    ].entries()) {
      const fork: Vec3 = [x + .163 * Math.sin(i), h * .36, z + .176 * Math.cos(i)];
      ash.strut([x, -.243, z], fork, .147, 5);
      for (let j = 0; j < 5; j++) {
        const angle = i * 3.61 + j * 2.4, cs = Math.cos(angle), sn = Math.sin(angle);
        const reach = r * (.58 - .077 * j);
        const u = fork[0] + reach * cs, v = fork[2] + reach * sn, y = h * (.49 + .081 * j);
        ash.strut(fork, [u, y, v], .067, 3);
        const top: Vec3 = [u + .223 * cs, y + h * .153, v + .203 * sn];
        const bottom: Vec3 = [u - .128 * cs, y - h * .112, v - .114 * sn];
        const ring = Array.from({ length: 5 }, (_, n): Vec3 => {
          const phi = angle + n * Math.PI * .4, radius = r * (.353 + .056 * Math.sin(phi * 3));
          return [u + radius * Math.cos(phi), y + .121 * Math.sin(phi), v + radius * Math.sin(phi)];
        });
        for (let k = 0; k < ring.length; k++) {
          const a = ring[k], b = ring[(k + 1) % ring.length];
          turf.triangle(a, top, b);
          turf.triangle(a, b, bottom);
        }
        for (let k = 0; k < 4; k++) {
          const t = angle + k * 1.649, c = Math.cos(t), s = Math.sin(t);
          const spread = r * (.713 + .116 * Math.sin(3.72 * t));
          const rise = h * (.173 + .078 * Math.cos(t * 2.18));
          const shoot = (w: number, a: number): Vec3 => [
            u + c * spread * a - s * w * r * .291,
            y + rise * a + w * .114, v + s * spread * a + c * w * r * .291];
          sprays.quad(shoot(-1, 0), shoot(-1, 1), shoot(1, 1), shoot(1, 0), .002, .995, .445, .005);
        }
      }
    }

    for (const batch of [ash, zinc, lining, stone, turf, sprays]) batch.flush();
    return group();
  },
};
