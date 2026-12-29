import type { Material } from 'three';
import { avenueTree } from './space-shanghai-avenue';
import { block, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Houtan, block 18-1. The three towers and their wings belong to R04/11/12.
// The oblique garden, five round vents and ochre inlay are visible from above.
// Smaller kerbs, light fittings and planting heights are estimates.
// https://www.369qyh.com/project/findById6934.htm
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.46725,31.17242,121.47076,31.17539&bboxSR=4326&size=970,970&imageSR=3857&format=jpg&f=image
const anchor: Point = [-2918.9, 8962.3];
const court = (e: number, n: number): Point => [.9376 * e - .3477 * n, -.3477 * e - .9376 * n];
const grade = .164;
function axis(e: number, n: number, theta = 0): Face {
  const c = Math.cos(theta), s = Math.sin(theta);
  return (u, y, d = 0) => {
    const [x, z] = court(e + c * u + s * d, n + s * u - c * d);
    return [x, y, z];
  };
}

export const bankW01: ShanghaiSite = {
  key: 'bankW01', ways: [], requires: [862247016, 862247015, 865188845],
  build(lots, material) {
    const { g, finish, group } = block('Huantong Plaza garden walk', anchor, lots, material);
    const surface = civicFinishes(finish);
    const paving = exteriorFinish(finish('Honed granite walk', 0xc8c4b9, .06, .76, .053), 'promenade');
    const coping = exteriorFinish(finish('Ivory stone caps', 0xdacfb7, .09, .64, .061), 'ashlar');
    const rust = exteriorFinish(finish('Russet granite inlay', 0xaf7153, .08, .58, .051), 'porphyry');
    const grey = exteriorFinish(finish('Steel grey kerbs', 0x858786, .11, .59, .048), 'square');
    const grate = new Members(g, finish('Graphite vent grilles', 0x414949, .38, .49, .028));
    const light = new Members(g, finish('Inset path lights', 0xffda9b, .1, .41, 1.72));
    const bed = surface('boxwood'), bark = surface('bark'), leaf = surface('camphor-leaves');
    const slab = (plan: Plan, bottom: number, top: number, m: Material) =>
      g.extrude({ points: plan.map(([e, n]) => court(e, n)) }, bottom, top - bottom, m);

    // The paving slips 16 mm under the existing lobby slabs. There is a
    // through route on both sides of the beds to the Tongyao Road entrance.
    slab([
      [78, 10], [195, 10], [204, 17], [204, 52], [191, 57.5], [183.9, 51.15],
      [158, 51.15], [136.1, 69.15], [118.15, 94], [129.15, 118], [131.15, 137],
      [133, 145], [100.8, 145], [100.8, 116], [81.9, 96.1], [47, 94.1],
      [16, 94.1], [16, 88.9], [42, 88.9], [41, 71.8], [27, 60.4], [45, 60.75],
      [66.6, 56.3], [87.1, 43.15], [78.4, 39.4], [89.75, 31.4], [70.6, 26.3],
      [63, 26.95], [63, 14],
    ], -.408, grade, paving);
    const ramps = new Members(g, paving);
    for (const [f, span] of [[axis(130, 10), 23], [axis(115, 145, Math.PI), 16],
      [axis(204, 32, Math.PI / 2), 13]] as const) {
      const r = span / 2;
      ramps.quad(f(-r, grade), f(-r, -.393, 3.6), f(r, -.393, 3.6), f(r, grade), 0, 0, span, 3.6);
      for (const sign of [-1, 1]) {
        const u = sign * r;
        const a = f(u, grade), b = f(u, -.393, 3.6), c = f(u, -.393);
        if (sign > 0) ramps.triangle(a, b, c);
        else ramps.triangle(a, c, b);
      }
    }
    ramps.flush();
    // The plaza is slightly raised. Keep the drops to pavement level
    // outside the three clear ramp openings and out of the traffic lanes.
    for (const [f, span] of [[axis(98, 10), 40], [axis(168.5, 10), 53],
      [axis(204, 45.55, Math.PI / 2), 12.8]] as const) {
      panel(g, f, [span, .421, .422], [0, -.214, .184], grey);
      panel(g, f, [span, .244, .398], [0, -.284, .557], coping);
      panel(g, f, [span, .041, .22], [0, .153, -.126], grey);
      const bays = Math.floor(span / 3.2);
      for (let i = 0; i < bays; i++) {
        const u = span * ((i + .5) / bays - .5);
        grate.strut(f(u - .98, .051, .004), f(u + .98, .051, .004), .046, 4, .095);
        light.strut(f(u - .85, .045, .03), f(u + .85, .045, .03), .032, 4, .066);
      }
    }

    const foliage = new Members(g, leaf);
    function sprigs(f: Face, u: number, y: number, d: number, seed: number) {
      for (let i = 0; i < 3; i++) {
        const angle = seed + i * Math.PI * 2 / 3, c = Math.cos(angle), s = Math.sin(angle);
        const h = .21 + .086 * Math.sin(5 * angle);
        const point = (a: number, t: number) =>
          f(u + a * c + .17 * t * s, y - .091 + h * t, d + a * s - .17 * t * c);
        foliage.quad(point(-.119, 0), point(-.119, 1), point(.119, 1), point(.119, 0));
      }
    }

    // In plan each corner of the entrance knot splits into two unequal
    // diagonal strips, framing a small central octagon and raised beds.
    const centre: Point = [158.8, 31.45];
    const octagon = (r: number): Plan => Array.from({ length: 8 }, (_, i) => {
      const t = (i + .5) * Math.PI / 4;
      return [centre[0] + r * Math.cos(t), centre[1] + r * Math.sin(t)];
    });
    slab(octagon(6.31), .14, .178, coping);
    slab(octagon(4.86), .15, .19, rust);
    slab(octagon(4.13), .16, .2, coping);
    slab(octagon(2.12), .18, .209, rust);
    for (const flip of [-1, 1]) {
      const mirror = (points: Plan): Plan => points.map(([x, y]) => [centre[0] + flip * x, centre[1] + flip * y]);
      slab(mirror([[3.3, 3.5], [8.4, 6.5], [12.7, 6.5], [7.1, 2.4], [4.4, 1.6]]), .12, .187, rust);
      slab(mirror([[5.2, -.95], [11, -5], [7.8, -5], [4.1, -3.35]]), .12, .188, rust);
      slab(mirror([[6.25, .37], [9.65, 2.74], [14.44, 2.74], [13.67, -2.73], [10.53, -2.73]]), .14, .399, grey);
      slab(mirror([[6.74, .36], [9.75, 2.49], [14.15, 2.49], [13.44, -2.46], [10.6, -2.46]]), .385, .79, bed);
      slab(mirror([[-4.2, 4.42], [-10, 8.62], [-4.85, 8.62], [-1.12, 6.45]]), .142, .376, coping);
      slab(mirror([[-4.21, 4.77], [-9.22, 8.34], [-4.92, 8.34], [-1.61, 6.46]]), .35, .86, bed);
      for (const d of [-1, 1]) {
        const f = axis(centre[0] + flip * 2.14, centre[1] + d * 5.22, -flip * d * .4);
        light.strut(f(-.62, .193), f(.62, .193), .058, 4, .042);
      }
      const flower = axis(centre[0], centre[1], flip > 0 ? 0 : Math.PI);
      for (let j = 0; j < 10; j++) {
        sprigs(flower, 9.68 + .38 * j, .79, 1.19 * Math.cos(4 * j), j);
        sprigs(flower, -6.68 + .348 * j, .86, -8 + .149 * j, 3.5 * j);
      }
    }

    function tree(f: Face, u: number, d: number, seed: number) {
      const h = 3.42 + .57 * Math.sin(seed);
      avenueTree(g, [...f(u, .47, d), 2.39, h, h * .615, h * .54, .75 * seed, 6, 3711 + seed], bark, leaf);
    }
    function marker(f: Face, u: number, d: number) {
      panel(g, f, [.265, .662, .191], [u, .486, d], grate.material);
      panel(g, f, [.273, .148, .172], [u, .885, d], light.material);
      panel(g, f, [.296, .078, .216], [u, .991, d], grate.material);
    }

    // Separate the stone seat ledge from its riser with a shadow line.
    // Interrupted runs leave full-width cross passages toward each lobby.
    function garden(f: Face, width: number, depth: number, trees: number, seed: number) {
      const r = width / 2, d = depth / 2;
      panel(g, f, [width, .261, depth], [0, .283, 0], grey);
      panel(g, f, [width - .56, .255, depth - .82], [0, .525, -.107], bed);
      for (const s of [-1, 1]) {
        panel(g, f, [.247, .118, depth - .71], [s * (r - .125), .465, -.14], coping);
        panel(g, f, [width - .081, .08, .208], [0, .45, s * (d - .115)], grate.material);
        panel(g, f, [width, .124, s === 1 ? .56 : .24], [0, .548, s * (d - (s === 1 ? .225 : .105))], coping);
        marker(f, s * (r - .25), d + .403);
      }
      const divisions = Math.round(width / 3.3);
      for (let i = 0; i < divisions; i++) {
        const u = -r + width * (i + .5) / divisions;
        const lift = .077 + .056 * (1 + Math.cos(seed + 2.2 * i));
        panel(g, f, [width / divisions - .21, lift + .04, depth - 1.11],
          [u, .624 + lift / 2, -.113], bed);
        for (const side of [-1, 1]) for (let j = -1; j <= 1; j++) {
          const k = i * 3 + j + side + seed;
          sprigs(f, u + j * .83, .643 + lift, side * (d - .911 + .17 * Math.cos(k)) - .113, k);
        }
        light.strut(f(u - .92, .45, d + .011), f(u + .92, .45, d + .011), .05, 4, .056);
        grate.strut(f(u, .612, d - .482), f(u, .612, d + .046), .024, 4, .015);
      }
      for (let i = 0; i < trees; i++) tree(f, width * ((i + .5) / trees - .5), -.085, i + seed);
    }
    garden(axis(167.4, 14.42), 39.9, 4.53, 6, 21);
    garden(axis(95.5, 14.88), 32.65, 3.16, 4, 41);
    garden(axis(102.65, 49.18, -.734), 33.6, 5.04, 0, 62);
    garden(axis(108.13, 58.35, -.734), 29.3, 4.24, 0, 73);
    garden(axis(116.18, 65.11, -.734), 16.83, 7.64, 0, 82);
    garden(axis(76.16, 79.42, -.734), 16.34, 4.15, 2, 95);
    garden(axis(114.86, 126.38, Math.PI / 2), 19.81, 5.31, 3, 110);

    // Long slatted plenum at the foot of the eastern wing. Model the dark
    // intakes below the silver rims so the slots read at low angles too.
    const plant = axis(133.62, 45.18, .802);
    panel(g, plant, [27.5, 1.257, 6.23], [0, .775, 0], grey);
    panel(g, plant, [27.83, .183, 6.57], [0, 1.49, 0], coping);
    for (const side of [-1, 1]) {
      const d = side * 3.125;
      panel(g, plant, [26.42, .852, .064], [0, .902, d], grate.material);
      for (let j = 0; j < 6; j++) panel(g, plant, [26.48, .047, .129], [0, .545 + j * .139, d + side * .068], grey);
      for (let j = -5; j <= 5; j++) panel(g, plant, [.132, 1.104, .247], [j * 2.61, .854, d], coping);
    }
    const metal = new Members(g, grey);
    for (let j = -2; j <= 2; j++) {
      const u = j * 5.17;
      const ring = (r: number, y: number): Vec3[] => Array.from({ length: 16 }, (_, i) =>
        plant(u + r * Math.cos(i * Math.PI / 8), y, r * Math.sin(i * Math.PI / 8)));
      const inner = ring(1.071, 1.597);
      for (let i = 0; i < inner.length; i++) grate.triangle(plant(u, 1.597), inner[(i + 1) % 16], inner[i]);
      metal.chain(ring(1.126, 1.633), .127, 4, true);
      for (let k = -5; k <= 5; k++) {
        const d = k * .187, r = Math.sqrt(1.14 ** 2 - d * d);
        metal.strut(plant(u - r, 1.656, d), plant(u + r, 1.656, d), .053);
      }
    }
    // Two groups of angled road-edge bays on the approach to the court.
    const approach = axis(102, 20.24);
    for (const start of [-19, 19]) {
      const count = start < 0 ? 11 : 7;
      for (let i = 0; i <= count; i++) {
        const u = start + 2.58 * i;
        metal.strut(approach(u, .174, -2.63), approach(u + .83, .174, 2.17), .121, 4, .027);
        if (i < count) panel(g, approach, [1.34, .138, .176], [u + 2, .23, 1.69], grey);
      }
    }
    for (const m of [metal, grate, light, foliage]) m.flush();
    return group();
  },
};
