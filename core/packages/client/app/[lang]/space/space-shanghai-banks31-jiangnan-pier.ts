import { DoubleSide } from 'three';
import { between, front, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

// Three separate 2-row tensile roofs are visible between the museum
// and the river. Each keeps its own surveyed edge, rather than forcing
// all 26 cells into one orientation across the bend.
function waitingRoof(k: Landscape, id: number, n: number, sail: Members, white: Members) {
  const [a, b, c, d] = k.plan(id);
  const { fill, strip, light, granite, steel, bench } = k;
  const at = (i: number, j: number, h: number): Vec3 => {
    const [x, z] = between(between(a, b, i / n), between(d, c, i / n), j / 2);
    return [x, h, z];
  };
  const corner = (p: Vec3): Point => [p[0], p[2]];
  fill(granite, [a, b, c, d], .023);
  strip(steel, [a, b, c, d, a], .273, .052);
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= 2; j++) {
      const root = at(i, j, .012), hip = at(i, j, 6.556), mast = at(i, j, 9.928);
      white.strut(root, hip, .193, 6);
      white.strut(hip, mast, .119);
      steel.strut(root, at(i, j, .641), .252);
      light.strut(at(i, j, 5.537), at(i, j, 5.821), .225);
      if (i !== n) {
        const mid = at(i + .5, j, 7.461);
        white.strut(mast, at(i + .5, j, 7.632), .094);
        white.strut(at(i + 1, j, 9.928), at(i + .5, j, 7.632), .094);
        white.strut(hip, mid, .124);
        white.strut(mid, at(i + 1, j, 6.556), .124);
        if (j === 1) bench(corner(at(i + .24, j, 0)), corner(at(i + .76, j, 0)));
      }
      if (j === 2) continue;
      const mid = at(i, j + .5, 7.461);
      white.strut(hip, mid, .121);
      white.strut(mid, at(i, j + 1, 6.556), .121);
      white.strut(mast, at(i, j + .5, 7.632), .083);
      white.strut(at(i, j + 1, 9.928), at(i, j + .5, 7.632), .083);
      if (i === n) continue;
      const centre = at(i + .5, j + .5, 7.968);
      const membrane = (u: number, v: number) => {
        const x = 2 * u - 1, z = 2 * v - 1;
        const h = 7.968 - .511 * (x * x + z * z) - .393 * x * x * z * z;
        return at(i + u, j + v, h);
      };
      for (const s of signs) {
        const a = at(i + .5 + s / 2, j, 9.928), b = at(i + .5 - s / 2, j + 1, 9.928);
        const tie = at(i + .5, j + .5, 8.141);
        white.strut(a, tie, .069);
        white.strut(b, tie, .069);
      }
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const u = i / 4, v = j / 4;
        sail.quad(membrane(u, v), membrane(u, v + .25), membrane(u + .25, v + .25), membrane(u + .25, v));
      }
      white.strut(centre, at(i + .5, j + .5, 8.362), .138, 6);
      light.strut(at(i + .5, j + .5, 7.634), at(i + .5, j + .5, 7.933), .315);
    }
  }
}

// Lightly cambered boarding covers meet a continuous pontoon. Keep all
// work inside the mapped quay. The dark insets indicate the shadow below
// the boarding bridges without changing the Huangpu water polygon.
function landing(k: Landscape, sail: Members, white: Members, length: number) {
  const { fill, strip, box, paving, steel, granite, bark, light } = k;
  const deck = .345, back = -9.646;
  fill(steel, [[4.71, -28.532], [length, -28.91], [length, -8.081], [4.61, -8.31]], -.028);
  box(granite, length / 2, -.537, -4.87, length - .124, 1.541, 9.573);
  const seams = [0, 75.62, 136.73, 197.81, length];
  for (let i = 1; i < seams.length; i++) {
    const a = seams[i - 1], b = seams[i], w = b - a, x = (a + b) / 2;
    box(paving, x, .277, -4.886, w - .286, .136, 9.519);
    box(steel, x, -.561, -.102, w - .273, .672, .189);
    box(bark, x, .156, -.095, w - .329, .249, .177);
    box(steel, x, -.157, -.051, w - .364, .105, .096);
    const n = Math.round(w / 6.82);
    for (let j = 0; j < n; j++) {
      const u = a + (j + .512) * w / n;
      box(steel, u, .556, -.961, .285, .472, .317);
      box(steel, u, .811, -.962, .649, .146, .319);
      if (j % 2 === 1) box(light, u, .642, -.787, .178, .129, .107);
    }
    if (i === 1) continue;
    box(steel, a, .028, -.34, 1.251, 1.968, .635);
    box(granite, a, .963, -.32, 1.363, .157, .663);
  }
  const p: Plan = [[-31.7, -29.4], [4.7, -28.6], [244.1, -29.1]];
  strip(granite, p, 6.741, .045, 3.384);
  strip(k.track, p, 3.068, .087, 3.907);
  strip(paving, p, .167, .105, 2.473);
  for (let i = 0; i < 16; i++) {
    const x = 8.281 + i * 15.069;
    const edge = -28.594 - x * .0017;
    const point = (s: number, t: number, h: number): Vec3 =>
      [x + s * 2.716, h, edge + t * (back - edge)];
    const surface = (t: number) => .056 + (deck + .046 - .056) * t;
    const eave = (u: number, t: number) =>
      point(u, t, 3.842 - .257 * u * u + .267 * Math.sin(Math.PI * t));
    const start = point(0, 0, surface(0)), end = point(0, 1, surface(1));
    granite.strut(start, end, 5.435, 4, .389);
    for (const s of signs) {
      for (let j = 0; j <= 2; j++) {
        const t = j * .5;
        white.strut(point(s * .87, t, surface(t)), eave(s * .87, t), .131);
        if (j === 1) light.strut(point(s * .87, t, 2.75), point(s * .87, t, 3.11), .161);
      }
      for (const y of [.602, 1.131])
        steel.strut(point(s * .871, 0, surface(0) + y), point(s * .871, 1, surface(1) + y), .069);
      for (let j = 0; j < 4; j++)
        white.strut(eave(s, j / 4), eave(s, (j + 1) / 4), .128);
    }
    for (let r = 0; r < 4; r++) {
      const t = r / 4, v = (r + 1) / 4;
      for (let n = -1; n < 1; n++)
        sail.quad(eave(n, t), eave(n, v), eave(n + 1, v), eave(n + 1, t));
    }
  }
}

function grove(k: Landscape) {
  const { pad, fill, strip, paving, granite, steel, lawn, shrubs, alley, lamp } = k;
  const shore = ([[-589.4, 5983.3], [-573.9, 5993.9], [-575.2, 5996], [-567.1, 6001.6],
    [-553.3, 5981.6], [-561.6, 5976.1], [-562.9, 5977.7], [-578.1, 5967.1],
    [-568.5, 5953.5], [-553.5, 5963.7], [-556.2, 5967.8], [-547.3, 5973.3]] as Plan).map(k.project);
  const tip = k.project([-411.8, 5770.9]), base = k.project([-436, 5754.9]);
  pad(paving, [[-33.21, -102.91], [-14.09, -104.42], [48.63, -101.13], [112.61, -93.07],
    [182.41, -84.51], [229.4, -76.93], [241.13, -77.22], base, tip, ...shore.slice().reverse()], -.056);
  for (let i = 1; i <= shore.length; i++) {
    const a = i === shore.length ? tip : shore[i - 1], b = i === shore.length ? base : shore[i];
    const f = front(a, b), w = length(a, b);
    k.box(granite, 0, -.409, .267, w + .049, 1.613, .704, f);
    k.box(paving, 0, .466, .313, w + .089, .161, .765, f);
    steel.strut(f(-w / 2, 1.321, .259), f(w / 2, 1.321, .259), .088);
    const n = Math.ceil(w / 3.171);
    for (let j = 0; j < n; j++) {
      const u = w * (j / n - .5);
      steel.strut(f(u, .416, .298), f(u, 1.37, .298), .103);
    }
  }
  // Large and small planting courts are separated by the mapped public
  // walking routes. The inner row follows Miaojiang Road's taper.
  fill(lawn, [[-28.83, -98.39], [39.16, -98.78], [41.72, -83.46], [-25.66, -82.49]], .016);
  alley([-28.32, -95.72], [39.36, -94.48], 10, 8.667, 1.71);
  alley([-27.68, -87.18], [39.21, -87.14], 9, 7.925, 1.116);
  fill(lawn, [[51.72, -96.89], [94.39, -90.28], [103.43, -82.83], [55.01, -82.17]], .031);
  alley([53.72, -90.42], [97.04, -86.69], 6, 8.411);
  fill(lawn, [[122.45, -90.45], [215.61, -78.34], [213.97, -70.17], [121.64, -78.01]], .021);
  alley([124.41, -85.74], [215.91, -74.56], 13, 8.823);
  shrubs([126.99, -82.01], [173.75, -77.62], 1.847);
  fill(lawn, [[48.18, -68.77], [60.79, -68.88], [59.03, -38.63], [46.82, -38.73]], .017);
  fill(lawn, [[71.51, -70.05], [84.4, -68.97], [83.82, -39.36], [69.53, -39.06]], .019);
  alley([55.66, -67.78], [54.46, -41.17], 4, 8.046);
  alley([79.06, -67.63], [78.05, -40.2], 4, 8.217);
  shrubs([73.81, -64.3], [73.24, -40.79], 1.519);
  fill(lawn, [[158.83, -62.9], [174.32, -61.91], [174.45, -40.59], [159.28, -44.78]], .022);
  alley([160.89, -59.31], [160.94, -44.03], 3, 6.85);
  alley([170.39, -59.16], [169.91, -42.04], 3, 7.725);
  fill(lawn, [[229.36, -62.32], [240.63, -67.36], [241.09, -37.08], [230.37, -36.75]], .013);
  alley([235.46, -63.74], [236.04, -39.51], 4, 7.752);
  strip(paving, [[-29.49, -79.56], [65.1, -79.84], [114.31, -75.14], [226.49, -67.64]], .357, .045);
  for (let x = -26; x < 240; x += 19.756) lamp([x, -35.01], 4.62);
  return length(shore[shore.length - 1], tip);
}

export const pier: ShanghaiSite = {
  key: 'bansongPier', ways: [793731900, 793731901, 793731902],
  build(lots, material, _font, roads) {
    const k = landscape('Bansongyuan Passenger Pier', [-547.3, 5973.3],
      Math.atan2(5770.9 - 5973.3, -411.8 + 547.3), lots, material, roads);
    const sail = k.paint('Canopy membrane', 0xf4f0e4, .056, .627, .229);
    const white = k.paint('White lacquered steel', 0xd8d9d7, .349, .421, .169);
    sail.material.side = DoubleSide;
    const length = grove(k);
    for (const id of [793731900, 793731901, 793731902])
      waitingRoof(k, id, id === 793731900 ? 3 : 5, sail, white);
    landing(k, sail, white, length);
    return k.build();
  },
};
