import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { grade } from './space-shanghai-banks31-dongjiadu-haiqi-court-plan';
import { garage, parkingColumns } from './space-shanghai-banks31-dongjiadu-haiqi-gate-plan';
import { gardenFloor } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace } from './space-shanghai-block';
import { box, panel } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';

export type Driveway = Record<'roof' | 'stone' | 'curtain' | 'dark' | 'brass' | 'blue' | 'white' |
  'iron' | 'light' | 'red' | 'louvre', Members>;

// Shallow parking bays and the overhead pipe runs visible from the
// entry. https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/7e3be2c3-a468-43e1-a023-3fc5d6be914d/730x440.jpg?t=1
export function parking(k: Landscape, font: Font, m: Driveway) {
  const { iron, white, light, roof, stone, dark, blue, red, louvre } = m;
  const { x, z, w, d } = garage;
  const [u, v] = k.project([x, z]);
  const f = localFace(u, v, Math.PI);
  const top = gardenFloor, edge = d / 2;
  box(roof, 0, grade - .237, 0, w, .474, d, f);
  box(roof, 0, top - .39, 0, w, .78, d, f);
  box(stone, 0, top / 2, -edge - .084, w, top + .252, .186, f);
  const soffit = top - .881;
  for (const s of both) {
    box(stone, s * (w / 2 - .111), top - .331, 0, .265, 1.19, d, f);
    box(stone, 0, top - .319, edge * s, w + .071, 1.181, .313, f);
  }
  for (const p of parkingColumns) {
    const [a, b] = k.project(p);
    k.box(roof, a, soffit * .5, b, .474, soffit + .435, .474);
    k.box(dark, a, .327, b, .497, .678, .506);
    for (let j = 0; j < 3; j++) k.box(m.brass, a, .624 + .238 * j, b, .503, .101, .528);
  }
  for (let j = 0; j < 5; j++) {
    const q = (j - 2) * 2.686;
    box(roof, 0, soffit - .131, q, w, .552, .348, f);
    for (const s of both) {
      const c = 2.927 * s;
      box(iron, c, soffit - .437, q, 1.93, .107, .347, f);
      box(light, c, soffit - .519, q, 1.727, .113, .227, f);
      box(iron, 1.378 * s, soffit - .729, q, 1.251, .07, .084, f);
      for (const t of both)
        box(iron, 1.378 * s + .561 * t, soffit - .547, q, .056, .389, .072, f);
    }
  }
  for (const s of both) {
    for (const j of [-1, 0, 1]) {
      const x0 = (1.376 + j * .316) * s;
      (j === 0 ? red : iron).strut(f(x0, soffit - .591, -edge + .168), f(x0, soffit - .591, edge - .176),
        j === 0 ? .183 : .124, 7);
    }
    const bay = s * 2.967;
    box(dark, bay, 2.357, -edge + .055, 5.413, 4.816, .179, f);
    panel(louvre, bay, 1.822, -edge + .171, 4.999, 3.617, f);
    for (const t of both) box(iron, bay + 2.548 * t, 1.86, -edge + .14, .172, 3.692, .317, f);
    for (const t of both)
      box(white, bay + t * 2.181, grade + .005, .03, .116, .017, d - .188, f);
    for (let j = -7; j <= 7; j++)
      box(j % 2 ? dark : m.brass, bay + j * .25, grade + .041, edge - 1.647, .246, .099, .286, f);
    // Keep the signs above the vehicles and below the exposed pipes.
    box(blue, bay, 3.745, edge - .048, 3.272, .676, .139, f);
    printSign(k.g, f, font, s > 0 ? '出口 EXIT' : '车库入口',
      [bay, 3.743, edge + .044], 2.594, .412, white.material);
    for (const t of both) box(iron, bay + t * 1.147, 4.381, edge - .05, .062, .761, .081, f);
  }
}
