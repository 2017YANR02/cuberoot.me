import { bailianjingSite, ferryShore, m2Courts, m2Shore } from './space-shanghai-banks31-nanmatou-docks';
import { pavementBottom } from './space-shanghai-banks31-nanmatou-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf, Plants } from './space-xuhui-botany';
import { offset } from './space-xuhui-kit';
import { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

// Plot takes world heights. Only the quay diagrams are read in the local
// station coordinates, with u running along the river and v going inland.
export function stations(p: Plot, [a, b]: [Point, Point]) {
  const angle = heading(a, b);
  const point = (u: number, v: number) => offset(...a, angle, u, v);
  const box = (key: string, u: number, v: number, y: number, w: number, d: number, h: number) => {
    const [x, z] = point(u, v);
    p.box(key, x, y, z, w, h, d, angle);
  };
  const slab = (key: string, plan: Plan, y: number) => p.slab(key, plan.map(([u,v]) => point(u,v)), pavementBottom, y);
  return { point, box, angle, slab };
}

export function park(p: Plot) {
  // Plants.tree's braces read plank, ink and rope from the standard
  // palette. Only the materials that receive faces become draw calls.
  p.palette();
  p.surface('curb', 'concrete', 0xada99c, .045, .76, .034);
  p.surface('flags', 'pavers', 0xc7c1b7, .061, .69, .053);
  return new Plants(p);
}

// Distant trees share a tapered leader. Vary the branch azimuth, the end
// heights and the sideways sprays so the crown also reads from the water.
export function avenue(p: Plot, plants: Plants, [x, z]: Point, y: number, h: number, r: number, n = 4) {
  const phase = p.random() * Math.PI * 2, tile = [leaf.camphor, leaf.lime, leaf.plane][Math.floor(p.random() * 3)];
  const fork = y + h * .377;
  p.taper('bark-ridge', [x, y - .12, z], [x, fork, z], h * .043, h * .024, 5);
  for (let i = 0; i <= n; i++) {
    const a = phase + i * 2.4, radius = r * (i === n ? .16 : .65);
    const u = x + radius * Math.cos(a), v = z + radius * Math.sin(a);
    const top = y + h * (i === n ? .811 : .533 + p.random() * .142);
    p.taper('bark-ridge', [x, fork, z], [u, top, v], h * .021, .032, 4);
    for (let j = 0; j < 3; j++) {
      const t = a + 1.27 * j;
      plants.spray(tile, 'tree', u, top - r * .38, v, r * (1.32 + p.random() * .57), h * (.294 + p.random() * .151),
        t, r * (j === 2 ? .841 : .463), .6 * p.random() - .3, [.53 * Math.cos(a), .61, .53 * Math.sin(a)]);
    }
  }
}

export const m2GardenSite: ShanghaiSite = {
  key: 'nanmatouCourts', ways: [], requires: bailianjingSite.ways,
  build(_lots, material, font) {
    const p = new Plot(material, font, -636, 6626, 'Bailianjing M2 light courts');
    const plants = park(p), { point, box } = stations(p, m2Shore);
    const soil = -.416;
    for (const [i, [x, v, w]] of m2Courts.entries()) {
      for (const sign of [-1, 1]) {
        box('curb', x, v + sign * 3.5, -.453, w - .568, .13, .203);
        box('curb', x + sign * (w / 2 - .313), v, -.454, .147, 6.87, .201);
        // Transverse frames continue the structural grid across the wells.
        const [x0, z0] = point(x - w / 2, v + 4.16 * sign);
        const [x1, z1] = point(x + w / 2, v + 4.16 * sign);
        p.beam('zinc', [x0, 3.82, z0], [x1, 3.82, z1], .071);
      }
      for (let j = 0; j < 3; j++) {
        const u = x + (j - 1) * 7.26, z0 = v + (.5 - p.random()) * .43;
        const [a, b] = point(u, z0);
        const hero = i === 1 && j === 0;
        plants.tree(j === 2 ? 'camphor' : 'plane', a, soil, b,
          8.53 + p.random() * 1.36, 2.18 + p.random() * .38, true, hero);
      }
      // Leave open grass in the centre of each bed. Fine blades and low shrubs
      // sit along the concrete edge, without occupying the adjoining arcade.
      for (let j = 0; j < 38; j++) {
        const t = (j + .23 * p.random()) / 38;
        const [a, b] = point(x + (w - 2.46) * (t - .5), v + (j % 2 ? -1 : 1) * (1.83 + p.random()));
        const grass = j % 5 !== 0;
        plants.tuft(grass ? (j % 3 ? leaf.blade : leaf.silver) : leaf.privet, a, soil, b,
          grass ? 1.19 : 1.63, (grass ? .31 : .73) + p.random() * .24, 4, .18);
      }
    }
    // Joints in the polished floor, drain covers and darker stone around each
    // planter. Stop before the ramp to the east bank cycle path.
    for (let i = 0; i <= 32; i++) {
      const u = 59.1 + i * 4.49;
      box('curb', u, 15.49, -.517, .024, 16.7, .019);
      if (i % 4 === 0) box('ink', u + .87, 33.7, -.508, .42, .42, .018);
    }
    for (const v of [7.09, 15.41, 23.82, 32.31, 35.54])
      box('ink', 130.91, v, -.517, 144.79, v < 10 || v > 34 ? .098 : .028, .021);
    for (const x of [109.38, 154.27]) {
      for (const z of [22.71, 33.33]) {
        box('curb', x, z, -.267, 4.77, .74, .473);
        for (let i = 0; i < 5; i++) box('plank', x, z + (i - 2) * .142, -.014, 4.89, .122, .079);
      }
    }
    for (const v of [16.81, 21.84]) {
      for (const [a, b] of [[80.46, 102.73], [106.36, 127.13], [131.36, 151.12], [156.61, 182.8]]) {
        box('curb', (a + b) / 2, v, 5.62, b - a + .26, 1.89, .312);
        for (let u = a + 1; u < b; u += 1.68) {
          const [x, z] = point(u, v);
          plants.tuft(u % 3 < 1 ? leaf.spiraea : leaf.privet, x, 5.765, z, 1.82, .58 + p.random() * .34, 3, .151);
        }
      }
    }
    // Stair noses are kept clear, the roof shoulder is part of the walking strip.
    for (let i = 0; i < 16; i++) {
      const x = 63.59 + 8.98 * i;
      for (const v of [15.4, 32.2]) box('light', x, v, 3.794, 2.86, .1, .071);
    }
    plants.flush();
    return p.finish();
  },
};

export const ferryGardenSite: ShanghaiSite = {
  key: 'nanmatouForecourt', ways: [],
  build(_lots, material, font) {
    const p = new Plot(material, font, 226, 5454, 'Nanmatou ferry approach');
    const plants = park(p), { point, angle, box, slab } = stations(p, ferryShore);
    p.surface('drive', 'asphalt', 0x66696d, .018, .82, .059);
    p.paint('ochre', 0xe1b66d, .15, .67, .092);
    // Keep the mapped drive to the pier and its service branch. The first
    // stretch is a shared hard forecourt with a low, sloping kerb.
    slab('drive', [[-10.3, 16.54], [10.03, 16.54], [10.03, 12.99], [25.9, 12.99],
      [26.91, 21.78], [14.87, 34.27], [-4.83, 34.31], [.57, 26.09], [4.81, 18.95],
      [-3.21, 18.94], [-7.36, 24.39], [-14.45, 19.51], [-14.5, 15.73], [-10.3, 15.73]], -.603);
    box('ink', -.41, 17.78, -.591, 18.92, .184, .036);
    for (let i = 0; i < 36; i++)
      box('zinc', -9.48 + i * .52, 17.78, -.57, .044, .181, .022);
    // The yellow ribs stop at the gate. No posts sit across the branch
    // from the road end to the ferry (way/914661638).
    for (let i = -2; i <= 2; i++)
      box('ochre', .66 + .079 * i, 17.92, -.497, .046, 1.91, .028);
    const ends: Plan = [[-14.53, 24.97], [-10.48, 28.18], [-21.75, 43.33], [-23.84, 42.4]];
    const north: Plan = [[7.14, 35.61], [13.73, 35.61], [.56, 51.68], [-10.48, 45.08], [-4.21, 35.72]];
    const edge: Plan = [[28.33, 8.04], [35.38, 7.92], [34.8, 20.51], [31.65, 22.38], [28.56, 21.83]];
    const south: Plan = [[-41.5, 17.42], [-29.39, 14.91], [-27.68, 28.5], [-43.72, 34.86]];
    const verge: Plan = [[-24.88, 19.6], [-21.41, 18.1], [-15, 24.91], [-21.16, 35.31], [-24.33, 36.2]];
    for (const plot of [north, edge, south, verge]) {
      slab('turf', plot, -.563);
      p.line('curb', plot.map(([u,v]) => point(u, v)), -.571, .205, .17, true);
    }
    slab('flags', ends, -.537);
    slab('flags', [[-21.78, 5.97], [-38.3, 7.6], [-35.58, 4.15], [-23.49, 1.92]], -.56);
    const row = [[-31, 19.9, 8.64], [-37.4, 22.8, 8.22], [-33.11, 28.72, 7.87],
      [31.48, 10.46, 8.44], [32.16, 18.84, 9.37], [-3.67, 41.75, 8.36],
      [3.52, 39.01, 7.83], [9.64, 37.55, 8.61], [1.09, 46.44, 6.87],
      [-18.45, 25.23, 8.75], [-22.27, 31.61, 7.32], [-22.8, 20.79, 6.81]];
    for (const [i, [u, v, h]] of row.entries()) {
      const [x, z] = point(u,v);
      if (i === 0 || i === 4 || i === 5 || i === 9) plants.tree(i === 4 ? 'plane' : 'camphor', x, -.56, z, h, 2.86);
      else avenue(p, plants, [x,z], -.56, h, h * .4, 5);
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4;
        const [tx,tz] = point(u + 1.36 * Math.cos(a), v + 1.41 * Math.sin(a));
        plants.tuft(j % 4 ? leaf.privet : leaf.silver, tx, -.56, tz, 1.6, .57 + .66 * p.random(), 3);
      }
    }
    // Southern raised pavement, queue rails along the edge of the side
    // entrance, and a retractable metal gate folded back against the wing.
    const southA = point(-10.53, 28.27), southB = point(-21.56, 43.13);
    p.stick('curb', southA, southB, -.572, .21, .179);
    for (let i = 0; i < 3; i++) {
      const [x,z] = point(-11.66 - i * 4.01, 28.72 + i * 5.41);
      p.pole('ink', x, z, -.536, .311, .168);
      p.pole('zinc', x, z, .217, .269, .184);
    }
    for (let j = 0; j < 2; j++) {
      const v = 14.32 + j * 1.14;
      for (const u of [12.06, 20.64]) {
        box('zinc', u, v, .004, .093, .093, 1.23);
        box('ink', u, v, -.54, .31, .34, .191);
      }
      for (const y of [-.35, .16, .551]) box('zinc', 16.35, v, y, 8.61, .068, .061);
      for (let i = 0; i < 16; i++) {
        const [x,z] = point(12.08 + i * .532,v);
        const [xx,zz] = point(12.61 + i * .532,v);
        p.beam('zinc', [x, i % 2 ? .546 : -.35, z], [xx, i % 2 ? -.35 : .546, zz], .044);
      }
    }
    // Short tactile run and kerb on the northeast pavement, parallel to
    // the final car approach but clear of its six-metre wide surface.
    const a = point(-7.28, 37.93), b = point(-24.16, 60.37);
    p.stick('curb', a, b, -.57, .194, .182);
    p.stick('flags', point(-6.23, 38.57), point(-23.11, 61.03), -.608, .135, 2.29);
    p.stick('ochre', point(-6.11, 38.73), point(-22.99, 61.19), -.533, .024, .34);
    for (const [u,v] of [[-13.76, 27.39], [24.8, 19.22], [-28.5, 24.9]]) {
      const [x,z] = point(u,v);
      p.taper('ink', [x,-.62,z], [x,4.55,z], .148, .076, 7);
      p.box('zinc', x, 4.55, z, .866, .109, .265, angle);
      p.box('light', x, 4.48, z, .768, .056, .179, angle);
    }
    plants.flush();
    return p.finish();
  },
};
