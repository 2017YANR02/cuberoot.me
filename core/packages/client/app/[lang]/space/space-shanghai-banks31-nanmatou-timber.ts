import type { Plan, Point } from './space-shanghai-block';
import { crane, pavementBottom, pavilionCurve, timberSteps } from './space-shanghai-banks31-nanmatou-plan';
import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Retained timber-handling equipment at Bailianjing. OSM 4681521520
// places a tower here, the aerial shows a red-orange arm above the court.
// Horizontal reach, leg spacing, cabin and the mechanism are estimates.
// Keep the northeast path 914661636 clear of the crescent's outer wall.
export const timberSite: ShanghaiSite = {
  key: 'nanmatouTimber', ways: [],
  build(_lots, material, font) {
    const p = new Plot(material, font, ...crane[0], 'Bailianjing timber crane');
    const plants = park(p);
    p.surface('oxide', 'enamel', 0xd6502b, .243, .51, .043);
    const { point, box, slab } = stations(p, crane);
    const xy = ([u, y, v]: Vec3): Vec3 => {
      const [x, z] = point(u, v);
      return [x, y, z];
    };
    const bar = (key: string, a: Vec3, b: Vec3, w: number, h = w) => p.beam(key, xy(a), xy(b), w, 4, h);
    function hub(u: number, y: number, v: number, r: number, d: number) {
      const section = (k: string, shift: number, w: number, dia: number) =>
        p.beam(k, xy([u + shift - w / 2, y, v]), xy([u + shift + w / 2, y, v]), dia, 9);
      section('ink', 0, d + .34, 2 * r);
      for (const s of [-1,1]) section('oxide', (d / 2 + .26) * s, .221, 1.37 * r);
    }
    // Concrete apron and two rail beams. The base is still legible beneath
    // the machinery room. Sloping legs are paired across both rail beds.
    slab('flags', [[-37.23, 23.17], [-43.7, 17.04], [-43.41, 7.79], [-36.83, -5.91],
      [-27.1, -16.63], [-17.03, -22.74], [-5.36, -24.45], [21.6, -24.38], [82, 3.7],
      [80.35, 23.21], [65.42, 28.01], [48.21, 27.31], [45.52, 23.24]], -.553);
    for (const s of [-1, 1]) {
      box('ink', -.51, s * 5.11, -.497, 23.07, .316, .161);
      box('zinc', -.51, s * 5.11, -.397, 22.33, .183, .087);
      for (const t of [-1, 1]) {
        const u = t * 5.91, v = s * 5.11;
        box('ink', u, v, .081, 3.7, 1.32, .866);
        box('oxide', u, v, .71, 3.86, 1.61, .66);
        bar('oxide', [u,.9,v], [t * 2.32,8.35,s * 2.14], 1.23, 1.64);
        bar('rust', [u,.88,v + .31], [t * 2.32,8.3,s * 2.14 + .31], .66, 1.64);
        bar('oxide', [u,.92,v], [t * .54,6.43,s * 3.04], .317);
      }
      box('oxide', 0, s * 3.02, 6.28, 8.79, .717, .953);
      box('oxide', s * 3.6, 0, 6.53, .64, 6.36, .611);
    }
    p.pole('oxide', ...crane[0], 8.12, 8.97, 7.74, 16);
    p.pole('ink', ...crane[0], 8.95, 9.42, 6.27, 16);
    box('oxide', 0, 1.04, 9.75, 9.22, 11.35, .826);
    box('shell', 0, 2.14, 11.94, 7.17, 7.72, 3.66);
    box('oxide', 0, 2.14, 13.89, 7.44, 7.98, .345);
    for (const s of [-1,1]) {
      for (let j = 0; j < 5; j++) box('pane', s * 3.61, .37 + .903 * j, 12.33, .14, .72, 1.23);
      for (const v of [-4.28, 6.42]) box('zinc', s * 4.43, v, 10.64, .081, .096, 1.12);
      box('zinc', s * 4.42, 1.06, 11.15, .106, 10.93, .086);
      for (let i = 0; i < 4; i++) box('zinc', s * 4.43, -2.17 + i * 2.11, 10.62, .08, .091, 1.11);
    }
    box('oxide', -3.23, -3.49, 11.71, 2.57, 2.68, 3.36);
    box('pane', -3.23, -4.89, 11.99, 2.32, .165, 1.94);
    box('pane', -4.55, -3.63, 12, .15, 2.17, 1.91);
    box('shell', -3.24, -3.51, 13.53, 2.86, 2.89, .269);
    // Access stair and maintenance rail on the shore side.
    for (let j = 0; j <= 13; j++) {
      box('zinc', 6.38, j * .4 - 3.38, j * .245 - .26, 1.2, .439, .134);
      box('zinc', 5.14, 1.87 - j * .4, 3.17 + j * .243, 1.19, .435, .119);
    }
    for (const s of [-1,1]) {
      for (const [u, a, b, lo] of [[6.38, -3.53, 2.06, -.32], [5.14, 2.06, -3.53, 3.07]]) {
        bar('oxide',[u + s * .574,lo,a],[u + s * .574,lo + 3.32,b], .18);
        bar('oxide',[u + s * .574,lo + 1,a],[u + s * .574,lo + 4.35,b], .074);
        for (let j = 0; j <= 3; j++)
          box('oxide', u + s * .575, a + j * (b - a) / 3, lo + .51 + 1.11 * j, .079, .073, 1.04);
      }
    }
    box('zinc', 5.81, 2.53, 3.016, 2.81, 1.22, .226);
    box('zinc', 4.63,-3.91, 6.349, 2.46, 1.09, .243);
    for (const s of [-1,1]) {
      box('oxide', 4.25 + s * .341, -3.81, 8.68, .085, .1, 4.31);
      bar('rust', [4.91,6.3,-3.94 + s * .331],[3.63,5.58,-3.94 + s * .331],.291);
    }
    for (let i = 0; i < 11; i++) box('zinc', 4.25, -3.81, 6.54 + .283 * i, .717, .116, .053);

    // Box boom, elevated A-frame, backstay and folded counterweight link.
    // The dropped tip and suspended pulley are visible in HPP's photograph
    // from the opposite bank of Bailianjing Creek.
    const joint = [0, 31.57, -12.78] as Vec3;
    const head = [0, 22.91, -22.37] as Vec3;
    const ankle = [0, 11.09, -3.33] as Vec3;
    const elbow = [0, 22.61, 1.54] as Vec3;
    const foot = [0, 15.83, 11.78] as Vec3;
    const side = ([x, y, z]: Vec3, offset: number): Vec3 => [x + offset, y, z];
    for (const s of [-1,1]) {
      const a = side(ankle, 2.11 * s), b = side(joint, .676 * s), c = side(head, .576 * s);
      bar('oxide', a, b, 1.01, 1.352);
      bar('oxide', b, c, .717, 1.27);
      bar('oxide', [2.803 * s,10.07,-2.53], side(elbow, 1.21 * s), .723);
      bar('oxide', [2.718 * s,10.11,5.26], side(elbow, 1.21 * s), .876);
      bar('rust', side(elbow, 1.21 * s), [1.43 * s,19.39,-7.25], .529);
      bar('ink', side(elbow, .76 * s), side(joint, .71 * s), .13);
      bar('oxide', side(elbow, 1.03 * s), side(foot, 2.64 * s), .575);
      bar('oxide', [2.43 * s,10.54,5.44], side(foot, 2.64 * s), .639);
      bar('ink', [1.18 * s,13.9,4.75], side(joint, .573 * s), .089);
      bar('ink', side(joint, .351 * s), side(head, .326 * s), .091);
    }
    for (let j = 0; j < 6; j++) {
      const jointAt = (k: number, s: number): Vec3 => [
        (2.11 - 1.434 * k / 6) * s, 11.09 + 20.48 * k / 6, -3.33 - 9.45 * k / 6];
      const s = j % 2 ? -1 : 1;
      bar('rust', jointAt(j,s), jointAt(j + 1,-s), .217);
    }
    for (const x of [-.196,.196]) bar('ink',[x,22.9,-22.37],[x,20.38,-22.37],.053);
    box('ink',0,-22.37,20.21,.534,.512,.71);
    bar('oxide',[0,19.89,-22.37],[0,19.34,-22.39],.133);
    bar('oxide',[0,19.34,-22.39],[0,19.4,-22.12],.119);
    box('oxide', 0, 11.82, 15.46, 6.48, 2.75, 2.79);
    for (const [i, v] of [ankle, joint, head, elbow].entries()) hub(...v, i === 0 ? 1.05 : .734, [5.2,2.3,1.94,3.26][i]);

    // Low curved pavilion, timber roof and concentric terraces seen beside
    // the crane. Recess the glass behind the roof lip and keep the long
    // opening towards the inland court.
    const curve = (a: number, b: number, v: number): Point[] =>
      pavilionCurve(a,b,v).map(([u,z]) => point(u,z));
    const ring = (a: number, b: number, v: number, w: number) =>
      [...curve(a,b,v), ...curve(a,b,v + w).reverse()];
    p.slab('flags', ring(21.61,82.88,-31.08,16.71), pavementBottom, -.522);
    const wall = ring(24.8,80.83,-30.18,9.22);
    p.slab('pane', wall, -.534, 3.467);
    p.slab('plank', ring(23.86,81.76,-31.17,11.35), 3.29, 3.83);
    p.line('zinc', curve(23.9,81.65,-19.83), 3.496, .31, .245);
    for (const [x, z] of wall) p.pole('zinc', x, z, -.537, 3.56, .154, 4);
    for (const [a, b] of [[53.11, 60.73], [67.02, 75.04]])
      p.slab('shell', ring(a,b,-28.11,4.19), 3.81, 4.49);
    for (const {a,b,v,y,d} of timberSteps) {
      p.slab('flags', ring(a,b,v,d), pavementBottom, y);
      p.slab('plank', ring(20.39, 64.75, v + .71, .722), y - .017, y + .128);
    }
    // White shelter, parking apron and paths beside the street. Stop the
    // bays before the foot of the stairs and leave a gap at the forecourt.
    box('shell', 28.77, 15.37, 3.21, 32.69, 5.07, .343);
    for (let i = 0; i < 7; i++) {
      const u = 13.92 + 4.97 * i;
      box('zinc', u, 16.79, 1.29, .262, .34, 3.73);
      bar('zinc',[u,2.29,16.79],[u,3.07,13.33],.18);
    }
    for (const [a, b, count] of [[-32.67, -12.77, 7], [13.42, 44.1, 11]]) {
      box('ink', (a + b) / 2, 16.44, -.52, b - a + 1.729, 6.17, .113);
      for (let j = 0; j <= count; j++)
        box('shell', a + (b - a) * j / count, 16.47, -.454, .101, 5.24, .025);
    }
    for (const [a, b] of [[-37.13, -9.68], [10.74, 41.38]]) {
      p.stick('zinc', point(a,11.51), point(b,11.51), -.506, .138, .18);
      for (let j = a + 1.54; j < b; j += 3.32) {
        const [x,z] = point(j,11.36);
        p.pole('ink', x, z, -.54, .314, .155, 5);
        p.pole('shell', x, z, .23, .29, .175, 5);
      }
    }
    for (const [u,v] of [[13.46,-16.9],[-14.03,-17.72],[-28.17,-7.64],[69.1,11.2]]) {
      box('flags', u,v,-.348,4.31,.72,.471);
      for (let j = 0; j < 4; j++) box('plank', u,v + (j - 1.5) * .171,-.092,4.46,.146,.079);
    }
    // Remnant green belt between the service yard and the cycle path.
    slab('verge', [[-54.6,-2.6],[-43.7,-9.7],[-36.1,-26.7],[-18.7,-33.47],
      [19.71,-34.13],[20.11,-25.24],[-4.92,-25.16],[-15.82,-24.03],[-26.2,-18.22],
      [-34.91,-7.91],[-43.21,4.68]], -.571);
    slab('verge', [[80.93,-11.1],[94.76,-7.22],[102.97,-2.74],[121.7,5.9],
      [121.18,22.48],[84.28,22.56],[86.77,7.23]], -.563);
    const groves: Plan = [[-49.2, .29], [-41.3, -8.87], [-34.6, -14.21], [-35.26,-22.15],
      [-27.7,-27.3], [-20.66,-29.31], [-15.77,-23.42], [-7.98,-30.59],
      [.63,-27.87], [9.69,-31.68], [16.16,-29.58], [82.98,-11.76], [91.1,-6.79],
      [94,2.39], [102.42,2.16], [104.2,12.96], [113.67,9.17], [117.1,17.87]];
    for (const [u,v] of groves) {
      const size = 7.23 + 4.19 * p.random();
      avenue(p, plants, point(u,v), -.616, size, size * .404, 4);
      for (let i = 0; i < 7; i++) {
        const [x, z] = point(u + 2.38 * Math.cos(i), v + 2.38 * Math.sin(i));
        plants.tuft(i % 3 ? leaf.privet : leaf.spiraea, x, -.621, z, 2.37, .66 + .63 * p.random(), 3);
      }
    }
    plants.flush();
    return p.finish();
  },
};
