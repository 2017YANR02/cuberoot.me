import { block, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The lawn just south of Wangjiang Station 15, between Houtan and Yaohua.
// The north panorama shows the open middle, scattered young trees, paired
// red/grey paths and denser trees where the low waterside walk turns.
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_l.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214319/439038
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214320/439038
// OSM contributors, water 71118319, footway 1038601340, East Bank
// Greenway 441860473. Offsets here are eastings at constant world z.
const anchor: Point = [-3350, 8675];
const north = 8640, south = 8710;
const bank = (z: number) => -3385.3 + (z - 8626.1) * 35.5 / 129.8;
const walk = (z: number) => z < 8641.3 ? -3366 - 5.6 * (z - 8641.3) / 4
  : z < 8647.7 ? -3374.8 - 8.8 * (z - 8647.7) / 6.4 : -3374.8 + 23.5 * (z - 8647.7) / 94.6;
const cycle = (z: number) => z < 8663.4 ? -3344.2 + (z - 8663.4) * 16.2 / 26.1
  : z < 8689.5 ? -3344.2 + (z - 8663.4) * 19.7 / 26.1 : -3324.5 + (z - 8689.5) * 22.6 / 28.1;
const run = (z: number) => -3310.07 + (z - 8721.33) * 55.96 / 79.82;
const track = (z: number) => z < 8654
  ? bank(north) + 19.55 + (z - north) * (run(8654) - 1.425 - bank(north) - 19.55) / 14
  : run(z) - 1.425;
const at = (x: number, y: number, z: number): Vec3 => [x - anchor[0], y, z - anchor[1]];
const edge = (z: number, d: number, y: number): Vec3 => at(bank(z) + d, y, z);
const tau = Math.PI * 2;

export const bankAH08: ShanghaiSite = {
  key: 'bankAH08',
  ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Station 15 riverside meadow', anchor, lots, material);
    const stone = new Members(g, exteriorFinish(finish('Pale coping', 0xbab5a9, .038, .84, .049), 'ashlar'));
    const bark = new Members(g, finish('Wet stone and bark', 0x625449, .052, .88, .028));
    const steel = new Members(g, finish('Dark metalwork', 0x414844, .24, .66, .042));
    const rubber = new Members(g, exteriorFinish(finish('Red running lane', 0xaa5a55, .021, .87, .043), 'tarmac'));
    const grass = new Members(g, bedding(finish('Mown meadow', 0x829e48, .012, .93, .051)));
    const deep = new Members(g, bedding(finish('Shaded green', 0x244932, .004, .94, .026)));
    const mid = new Members(g, bedding(finish('Tree canopy', 0x47743c, .006, .92, .036)));
    const high = new Members(g, bedding(finish('New growth', 0x72953f, .007, .94, .044)));
    const sprays = new Members(g, plantMaterial(finish('Leaf sprays', 0xc4dd91, .002, .91, .019)));
    let seed = 864071;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const jitter = () => random() * 2 - 1;

    // The water mesh finishes at x=bank(z). Retain a small setback even
    // on the wet face. Keep every rail end inside this 70 m reach.
    const cuts = [north, 8641.3, 8643, 8645.25, 8647.7, 8649, 8654, 8663.4, 8675, 8689.5, 8700, south];
    // The path turns onto the embankment at 8647.7. Ease from the
    // station apron to the raised walk in the adjoining southern reach.
    const rise = (z: number) => Math.max(0, (z - 8647.7) / (south - 8647.7));
    const crest = (z: number) => .46 + 2.525 * rise(z);
    const top = (z: number) => .006 + 2.714 * rise(z);
    const lip = (z: number) => z < 8647.7 ? Math.min(4.6, walk(z) - bank(z) - 1.88)
      : 6.66 - 2.23 * rise(z);
    const toe = (z: number) => 6.71 + 4.79 * rise(z);
    const post = (z: number, h: number) => edge(z, .424 - .312 * rise(z), crest(z) + h);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      const section = (z: number) => {
        const west = .176 - .145 * rise(z), east = .85 - .486 * rise(z);
        const p = (d: number, y: number) => edge(z, d, y);
        return [p(west, -.427), p(west, crest(z) - .253), p(west - .016, crest(z) - .253),
          p(west - .016, crest(z)), p(east, crest(z)), p(east, top(z)), p(lip(z), top(z)),
          p(toe(z), -.185), p(toe(z), -.396)];
      };
      const left = section(a), right = section(b);
      for (let j = 0; j < (a < 8647.7 ? 6 : 8); j++) {
        const m = j < 1 ? bark : j < 6 ? stone : grass;
        m.quad(left[j], right[j], right[j + 1], left[j + 1], 0, a - north, 1, b - north);
      }
      if (a < 8647.7)
        stone.quad(left[6], right[6], edge(b, lip(b), -.393), edge(a, lip(a), -.393));
    }
    for (let i = 0; i < 28; i++) {
      const z = north + 1.25 + i * 2.5;
      steel.strut(post(z, -.04), post(z, .975), .071);
      steel.strut(post(z, -.036), post(z, .101), .142);
      if (i % 2 === 0)
        bark.strut(edge(z, .19 - .147 * rise(z), crest(z) - .002),
          edge(z, .824 - .486 * rise(z), crest(z) - .002), .021);
    }
    for (const h of [.282, .589, .93]) {
      steel.strut(post(north + .047, h), post(8647.67, h), h > .9 ? .073 : .033);
      steel.strut(post(8647.73, h), post(south - .047, h), h > .9 ? .073 : .033);
    }

    // Existing paths are at local .01 above ground at -.35. Add the
    // separate jog lane and its verge, narrowing at the station crossing.
    type Side = (z: number) => number;
    function strip(m: Members, a: number, b: number, left: Side, right: Side, low: number, top: number) {
      const level = (z: number, h: number) => h > 0 ? h - .022 * (z - north) / (south - north) : h;
      m.quad(at(left(a), level(a, low), a), at(left(b), level(b, low), b),
        at(right(b), level(b, top), b), at(right(a), level(a, top), a),
        0, a - north, Math.hypot(right(a) - left(a), top - low), b - north);
    }
    const laneRight = (z: number) => Math.min(cycle(z) - 1.426, track(z) + 2.85);
    const lawnLeft = (z: number) => z < 8647.71 ? walk(z) + 1.88 : bank(z) + toe(z);
    const lawnRight = (z: number) => track(z) - .126;
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      strip(rubber, a, b, track, laneRight, .058, .058);
      strip(stone, a, b, z => track(z) - .105, track, .059, .058);
      strip(stone, a, b, laneRight, z => laneRight(z) + .064, .058, .056);
      strip(bark, a, b, track, track, -.389, .058);
      strip(bark, a, b, laneRight, laneRight, .058, -.39);
      strip(grass, a, b, lawnLeft, lawnRight, -.084, -.061);
      strip(grass, a, b, lawnLeft, lawnLeft, a >= 8649 ? -.185 : -.399, -.084);
      strip(grass, a, b, lawnRight, lawnRight, -.061, -.4);
      if (a >= 8647.7) {
        const verge = (z: number) => cycle(z) - 1.415;
        strip(grass, a, b, laneRight, verge, -.063, -.091);
        strip(grass, a, b, verge, verge, -.091, -.388);
      }
      if (b < 8690) {
        const east = (z: number) => cycle(z) + 1.46;
        const fence = (z: number) => bank(z) + 48.85;
        if (a > 8643) {
          strip(grass, a, b, east, fence, -.147, -.244);
          strip(grass, a, b, east, east, -.404, -.147);
          strip(grass, a, b, fence, fence, -.244, -.388);
        }
      }
    }
    for (let i = 1; i < 4; i++) {
      const a = cuts[i - 1], b = cuts[i];
      strip(grass, a, b, z => bank(z) + 4.6, z => walk(z) - 1.94, -.275, -.288);
      strip(grass, a, b, z => walk(z) - 1.94, z => walk(z) - 1.94, -.288, -.391);
    }

    // A fan of branches carries individual, asymmetric sprays. Broad
    // low crowns face the lawn, and upright trees close the southern bend.
    const normals = new Map<string, Vec3>();
    const id = ([x, y, z]: Vec3) => [x, y, z].map(Math.fround).join(',');
    function clump(x: number, z: number, bottom: number, h: number, r: number,
      lit: Members, n: number, twigs: number) {
      const spin = random() * tau;
      const p = (angle: number, width: number, y: number) => at(
        x + Math.cos(angle) * width * r, bottom + y * h, z + Math.sin(angle) * width * r * .89);
      const base = at(x, bottom, z), tip = p(spin, .28, 1);
      const lo: Vec3[] = [], hi: Vec3[] = [];
      for (let i = 0; i < n; i++) {
        const a = spin + tau * i / n;
        lo.push(p(a, .77 + .19 * jitter(), .242 + .091 * jitter()));
        hi.push(p(a + .31, .84 + .158 * jitter(), .633 + .148 * jitter()));
      }
      for (const v of [base, ...lo, ...hi, tip]) {
        const u = (v[0] - base[0]) / r;
        const w = (v[2] - base[2]) / r;
        const t = 1.9 * ((v[1] - bottom) / h - .46);
        const l = Math.hypot(u, t, w);
        normals.set(id(v), [u / l, t / l, w / l]);
      }
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        deep.triangle(base, lo[i], lo[k]);
        (random() < .4 ? deep : mid).quad(lo[i], hi[i], hi[k], lo[k]);
        (i % 4 ? lit : mid).triangle(hi[i], tip, hi[k]);
      }
      for (let j = 0; j < twigs; j++) {
        const a = spin + j * 2.4, c = Math.cos(a), s = Math.sin(a);
        const start = .29 + random() * .34;
        const spray = (u: number, v: number): Vec3 =>
          at(x + r * (c * (.264 + .82 * v) - s * u * .36),
            bottom + h * (start + .376 * v + .071 * u),
            z + r * (s * (.264 + .82 * v) + c * u * .36));
        sprays.quad(spray(-1, 0), spray(-1, 1), spray(1, 1), spray(1, 0), .002, .995, .445, .005);
      }
    }

    function tree(z: number, offset: number, h: number, r: number, upright = false) {
      const x = bank(z) + offset, spin = random() * tau;
      const root = at(x, -.423, z);
      const fork = at(x + jitter() * .18, h * .331, z + jitter() * .184);
      bark.strut(root, fork, h * .037, 5);
      const centre = at(x + jitter() * .33, h * .674, z + jitter() * .262);
      bark.strut(fork, centre, h * .024);
      const n = upright ? 7 : 5;
      for (let j = 0; j < n; j++) {
        const angle = spin + 2.4 * j;
        const v = j / n;
        const reach = r * (.521 + .086 * jitter() - (upright ? v * .34 : 0));
        const u = x + reach * Math.cos(angle), w = z + reach * Math.sin(angle);
        const y = h * ((upright ? .243 : .324) + v * (upright ? .514 : .27) + jitter() * .038);
        bark.strut(fork, at(u, y + .147 * h, w), h * .0147, 3);
        const height = upright ? .235 : .315;
        clump(u, w, y, height * h, r * (.603 + jitter() * .104 - (upright ? v * .16 : 0)),
          j > 2 && random() > .28 ? high : mid, 6, 5);
      }
      clump(centre[0] + anchor[0], centre[2] + anchor[1], h * .639, h * .361,
        r * (upright ? .386 : .637), high, 7, 7);
    }

    // Ground positions are grouped from the aerial photograph. Keep
    // a sightline over the meadow between the two rows of young trees.
    for (const [z, d, h, r] of [
      // Low planting between the station and the river keeps its
      // orange roof and glazing visible across the lawn.
      [8648.6, 12.9, 1.21, 1.04], [8651.8, 16.2, 1.18, .93],
      [8655.3, 10.8, 1.43, 1.13], [8659.4, 17.3, 1.36, 1.18],
      [8662.6, 13.6, 1.49, 1.21], [8667.8, 10.91, 1.84, 1.32],
      [8670.9, 22.8, 5.96, 2.53], [8674.9, 12.92, 6.89, 2.91],
      [8678.1, 19.76, 5.62, 2.25], [8684.9, 26.81, 4.62, 1.86],
      [8689.9, 17.51, 4.97, 2.32], [8694.4, 33.18, 5.63, 2.53],
      [8699.5, 15.56, 6.14, 3.1], [8702.8, 25.11, 7.22, 3.28],
      [8704.8, 18.69, 8.94, 3.46], [8705.6, 35.88, 7.06, 3.1],
      [8650.6, 32.69, 7.48, 3.06], [8659.8, 36.9, 7.96, 3.33],
      [8669.4, 39.89, 6.44, 3.03], [8677.8, 43.18, 7.69, 2.79],
    ]) tree(z, d, h, r);
    for (const [z, d, h, r] of [
      [8655.2, 39, 9.25, 2.84], [8665.4, 42.7, 8.03, 2.86],
      [8682.85, 44.92, 8.67, 2.55], [8698.4, 21.72, 7.52, 1.97],
      [8703.1, 13.88, 9.46, 2.05], [8706.57, 23.06, 9.38, 2.17],
      [8706.33, 29.99, 8.57, 2.46],
    ]) tree(z, d, h, r, true);

    // Irregular low drifts and tussocks taper into the mown areas.
    for (const [row, d, count] of [
      [8651, 10.9, 6], [8657, 14.3, 5], [8666, 10.93, 6], [8671, 21, 4],
      [8678, 16.6, 5], [8692, 16, 4], [8701, 14.6, 6], [8705, 26, 7],
      [8652, 34, 4], [8666, 39, 4], [8679, 44, 4],
    ]) {
      for (let k = 0; k < count; k++) {
        const z = row + (k - count / 2) * .932 + jitter() * .41;
        const x = bank(z) + d + jitter() * .963;
        const r = .61 + random() * .7;
        clump(x, z, -.421, .82 + random() * .891, r, k % 3 ? mid : high, 5, 4);
      }
    }
    for (let j = 0; j < 58; j++) {
      const z = 8649.8 + j;
      const x = j % 2 ? track(z) - 1.56 - random() * .67 : bank(z) + 12.8 + random() * 1.79;
      for (let k = 0; k < 8; k++) {
        const a = k * 2.398 + j, u = Math.cos(a), w = Math.sin(a);
        const h = .25 + .53 * random(), d = .187 + random() * .353;
        const foot = at(x + .076 * u, -.39, z + .076 * w);
        const tip = at(x + d * u, h, z + d * w);
        const m = k % 3 ? high : mid;
        m.triangle(foot, at(x + d * u * .53 - w * .091, h * .69, z + d * w * .53 + u * .091), tip);
        m.triangle(foot, tip, at(x + d * u * .53 + w * .091, h * .69, z + d * w * .53 - u * .091));
      }
    }
    for (const m of [stone, bark, steel, rubber, grass, sprays]) m.flush();
    for (const m of [deep, mid, high]) m.flush(geo => {
      const p = geo.getAttribute('position'), n = geo.getAttribute('normal');
      for (let i = 0; i < p.count; i++) {
        const smooth = normals.get(id([p.getX(i), p.getY(i), p.getZ(i)]));
        if (smooth) n.setXYZ(i, ...smooth);
      }
    });
    return group();
  },
};
