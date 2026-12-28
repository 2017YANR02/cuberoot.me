import { front, sides, type Plan, type Point } from './space-shanghai-block';
import { back, grade, hall, pair, pi, span, type CenturyKit } from './space-shanghai-century-finance-kit';
import type { Vec3 } from './space-state';

function northAnnex(k: CenturyKit) {
  const { m, box, tile, slab, band, cylinder } = k;
  const plan: Plan = [[2.36,back], [1.31,-28.44], [76.31,-28.08], [75.83,-12.56], [67.73,-12.64], [67.69,back]];
  const eave = 20.48;
  slab(m.stone, plan, hall, hall-grade+.1);
  slab(m.vent, plan, eave, .412);
  sides(plan, (a,b,i,w) => {
    if (i === 5) return;
    const f = front(a,b), cells = Math.max(2, Math.round(w/1.59));
    band(m.sky, f, -w/2, w/2, hall, eave-.29, 0, 110+i*47, 0, cells, 5);
    for (let j = 0; j <= cells; j++) {
      const u = (j/cells-.5)*w;
      m.seal.strut(f(u,hall,.026), f(u,eave,.026), .08);
      if (j % 5 === 0) tile(m.alabaster, f, u, (hall+eave)/2, .048, .596, eave-hall, .36);
    }
    for (let n = 0; n <= 5; n++) {
      const y = hall + n*(eave-hall)/5;
      tile(m.alabaster, f, 0, y-.07, .124, w+.17, .966, .252);
      m.steel.strut(f(-w/2,y+.392,.284), f(w/2,y+.392,.284), .14);
    }
    tile(m.alloy, f, 0, eave+.534, -.078, w, .322, .51);
    if (i === 1) {
      for (const u of [-25, 25]) {
        tile(m.stone, f, u, 2.486, .272, 6.01, 4.52, .38);
        tile(m.vent, f, u, 2.076, .5, 5.196, 3.74, .195);
        tile(m.steel, f, u, 4.433, .879, 6.204, .267, 1.562);
        m.night.strut(f(u-2.512,4.253,1.3), f(u+2.512,4.253,1.3), .061);
      }
    }
  });
  box(m.alabaster, 66.54, (eave+grade)/2, -7.73, 2.31, eave-grade, .235);
  box(m.seal, 36.25, eave+.227, -17.875, 61.186, .498, 13.231);
  for (const x of [10, 21.45, 32.9, 44.35, 55.8]) {
    box(m.alloy, x, eave+.911, -20.2, 7.714, .944, 3.597);
    for (const s of pair) {
      cylinder(m.vent, x+1.903*s, eave+1.437, -20.2, 1.344, .221, 12);
      cylinder(m.alloy, x+1.903*s, eave+1.58, -20.2, .336, .164, 8);
    }
    m.alloy.strut([x,eave+.689,-18.67], [x,eave+.689,-13.59], .476, 4, .548);
  }
  box(m.alloy, 32.91, eave+.728, -13.73, 46.591, .56, .841);
}

// The circular roof is inset into a rounded extension, not a separate tower.
// The glazed hall connects to the main banking floor through a broad arch.
const centre: Point = [73.61, 6.4], radius = 5.698, rim = 10.238;
const p = (a: number, y: number, r: number): Vec3 =>
  [centre[0]+Math.cos(a)*r, y, centre[1]+Math.sin(a)*r];

function lantern(k: CenturyKit, shape: Plan) {
  const { m, cylinder, g } = k;
  const n = 32;
  const hole: Plan = [];
  for (let i = 0; i < n; i++) {
    const a = i*2*pi/n, b = (i+1)*2*pi/n;
    const [x,,z] = p(a, rim, radius);
    hole.push([x,z]);
    m.canopy.quad(p(a,rim+.32,radius), p(a,rim+2.85,.498), p(b,rim+2.85,.498), p(b,rim+.32,radius));
    m.alloy.strut(p(a,rim+.371,radius), p(a,rim+2.89,.498), i%4 ? .077 : .152);
    m.seal.strut(p(a,rim+1.601,3.061), p(b,rim+1.601,3.061), .123);
    m.steel.strut(p(a,rim+.14,radius), p(b,rim+.14,radius), .492, 4, .476);
    m.bronze.strut(p(a,rim-.431,radius), p(b,rim-.431,radius), .252, 4, .158);
    m.white.strut(p(a,rim-.26,radius+.35), p(b,rim-.26,radius+.35), .638, 4, .539);
    m.bronze.strut(p(a,8.14,4.418), p(b,8.14,4.418), .218, 4, .374);
    m.lamp.strut(p(a,7.946,4.418), p(b,7.946,4.418), .18, 4, .061);
    if (i%4 === 0) m.steel.strut(p(a,8.29,4.418), p(a,rim-.278,radius), .042);
    // Brass joint and two narrow stone borders echo the skylight at foot level.
    for (const r of [3.597, 5.27]) {
      m.bronze.quad(p(a,hall+.006,r), p(a,hall+.006,r-.08), p(b,hall+.006,r-.08), p(b,hall+.006,r));
    }
  }
  g.extrude({ points: shape, holes: [hole] }, rim-.497, .497, m.alabaster.material);
  cylinder(m.seal, centre[0], rim+2.874, centre[1], .58, .212, 24);
  cylinder(m.steel, centre[0], rim+3.02, centre[1], .194, .266, 12);
  cylinder(m.stone, centre[0], hall+.007, centre[1], 3.489, .014, 32);
  cylinder(m.marble, centre[0], hall+.015, centre[1], 3.253, .011, 32);
}

function pavilion(k: CenturyKit) {
  const { m, band, slab, tile, box, pot } = k;
  const shape: Plan = [[span,-7.47], [66.76,-7.48], [75.06,-8.22], [78.43,-6.6], [80.98,-4.74],
    [82.65,-1.77], [83.07,8.32], [82.4,11.18], [80.49,13.52], [77.39,15.48], [74.38,16.04], [span,15.05]];
  slab(m.marble, shape, hall, hall-grade+.17);
  lantern(k, shape);
  sides(shape, (a,b,i,w) => {
    if (i === shape.length-1) return;
    const f = front(a,b);
    const n = Math.max(2,Math.round(w/1.62));
    band(m.clear, f, -w/2, w/2, hall, rim-.39);
    for (let j = 0; j < n; j++) {
      const u = w*(j/n-.5);
      m.seal.strut(f(u,hall), f(u,rim-.31), .131);
      if (!j || j%4 === 0) tile(m.alloy, f, u, (hall+rim)/2, -.021, .314, rim-hall, .503);
    }
    for (let n = 1; n <= 5; n++) {
      const h = hall + n*(rim-hall)/6;
      m.seal.strut(f(-w/2,h,.012), f(w/2,h,.012), .111, 4, n === 3 ? .293 : .071);
      m.steel.strut(f(-w/2,h,.073), f(w/2,h,.073), .061, 4, .041);
    }
    tile(m.stone, f, 0, .572, .025, w+.03, .751, .393);
    tile(m.alabaster, f, 0, rim-.099, .032, w+.17, 1.017, .497);
    tile(m.steel, f, 0, rim+.389, .069, w+.218, .127, .644);
  });
  // Two deep nibs and a bridge leave a real passage from z=2.1 to 8.4.
  for (const [a,b] of [[-7.59,2.1], [8.4,15.02]]) {
    box(m.marble, span, 5.349, (a+b)/2, .464, 9.363, b-a);
    for (const side of pair) {
      box(m.bronze, span+side*.241, 5.129, (a+b)/2, .048, 8.844, .075);
    }
  }
  box(m.marble, span, 8.438, 5.25, .467, 3.672, 6.337);
  box(m.lamp, span, 6.583, 5.25, .249, .047, 6.331);
  // The east counter bends around the oculus. The taller back wall
  // conceals the junction between the north wing and the banking hall.
  box(m.walnut, 69.396, 5.296, -5.14, 18.277, 9.332, .53);
  box(m.bronze, 69.396, 1.004, -4.823, 18.301, .716, .125);
  for (let i = 0; i < 10; i++) {
    const a = -.89 + i*.179, b = a+.18;
    const u = p(a, hall, 4.631), v = p(b, hall, 4.631);
    const f = front([u[0],u[2]], [v[0],v[2]]);
    tile(m.walnut, f, 0, hall+.449, .02, .859, .898, .722);
    tile(m.marble, f, 0, hall+.917, 0, .91, .084, .914);
    tile(m.bronze, f, 0, hall+.741, -.357, .839, .104, .07);
    if (i%3 === 2) {
      tile(m.seal, f, 0, hall+1.211, .113, .531, .326, .069);
      tile(m.seal, f, 0, hall+1, .113, .146, .202, .093);
    }
  }
  for (const z of [-.572, 11.07]) {
    box(m.walnut, 63.62, hall+.197, z, 4.641, .396, .833);
    box(m.carpet, 63.62, hall+.446, z, 4.71, .099, .881);
    for (const x of [60.44, 66.872]) pot(x, hall, z, 1.54);
  }
  for (const x of [60.134, 63.487, 66.84]) box(m.lamp, x, rim-.564, 5.124, .19, .141, 8.441);
}
export function centuryPavilion(k: CenturyKit) {
  northAnnex(k);
  pavilion(k);
}
