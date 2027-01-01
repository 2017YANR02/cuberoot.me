import { front, length, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { highSash, laneDoor, sash } from './space-shanghai-banks31-shiliupu-danfeng-lane-sash';
import { neighbourhood, type Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { casement, drain } from './space-shanghai-banks31-shiliupu-lane-windows';
import { strips, type Home } from './space-shanghai-banks31-shiliupu-lujiazhai-plan';
import { roofline } from './space-shanghai-banks31-shiliupu-lujiazhai-roof';

function wallBands(k: Lane, f: Face, w: number, h: number, n: number, doorWidth: (i: number) => number) {
  // Stop both bands inside the jamb. A full-width band would cover
  // the kick panel of the door, especially at grazing angles.
  let start = -w / 2;
  function plinth(end: number) {
    if (end - start < .071) return;
    const x = (end + start) / 2;
    box(f, k.brick, x, .274, .029, end - start, .896, .126);
    box(f, k.shutter, x, .747, .064, end - start + .014, .084, .143);
  }
  for (let i = 0; i < n; i++) {
    const width = doorWidth(i);
    if (!width) continue;
    const x = ((i + .5) / n - .5) * w;
    plinth(x - width / 2 - .103);
    start = x + width / 2 + .103;
  }
  plinth(w / 2);
  box(f, k.lime, 0, 3.164, .043, w + .055, .166, .118);
  box(f, k.stain, 0, h - .128, .113, w + .058, .126, .277);
  if (h > 8) box(f, k.shutter, 0, 6.213, .029, w, .133, .194);
}

function faceLane(k: Lane, f: Face, w: number, home: Home) {
  const { bays, eave, way } = home;
  const seed = way % 11;
  const step = w / bays;
  const door = (i: number) => i % 3 === 0 || i === bays - 1 ? 1.419 : 0;
  wallBands(k, f, w, eave, bays, door);
  for (let i = 0; i < bays; i++) {
    const g = shift(f, step * (i + .5 - bays / 2), 0);
    const j = i + seed;
    if (door(i)) {
      laneDoor(k, g, door(i), false);
      for (const s of [-1, 1]) {
        const u = s * .926;
        cap(g, k.lime, u, 1.357, .088, .171, 2.597, .239);
        box(g, k.shutter, u, .276, .114, .261, .527, .266);
        box(g, k.shutter, u, 2.471, .103, .279, .118, .313);
      }
    } else sash(k, g, i % 2 ? 1.576 : 1.844, .913, 1.528, j + 2);
    highSash(k, g, 1.648, 4.113, j + 1);
    if (eave > 8) highSash(k, g, 1.506, 7.301, j + 2);
    for (const s of [-1, 1]) {
      const u = step * s * .363;
      k.stain.strut(g(u, eave - .474, .041), g(u, eave - .142, .262), .067);
    }
    if (i % 3 === 1) drain(k, g, step * .438, eave - .081, .284);
  }
}

function back(k: Lane, f: Face, w: number, home: Home) {
  const { eave, way, bays } = home;
  const step = w / bays;
  const door = (i: number) => i % 3 === 1 ? 1.002 : 0;
  wallBands(k, f, w, eave, bays, door);
  for (let i = 0; i < bays; i++) {
    const g = shift(f, step * (i + .5 - bays / 2), 0), seed = i + way % 7;
    if (door(i)) laneDoor(k, g, door(i), seed % 6 === 2);
    else casement(k, g, 1.193, 1.127, 1.201, seed % 7 === 2 ? 'blank' : 'bars');
    casement(k, g, 1.261, 4.551, 1.104, seed % 6 ? 'glass' : 'blank');
    if (eave > 8) casement(k, g, 1.328, 7.344, 1.517, 'glass');
    if (i % 2 === 1) {
      const x = .361 * step;
      box(g, k.roof, x, 1.917, .091, .331, .453, .202);
      sheet(k.iron, g, 1.912, 1.988, x - .106, x + .094, .197);
      k.iron.strut(g(x + .044, .217, .144), g(x + .044, 1.81, .144), .046);
    }
  }
}

function gable(k: Lane, f: Face, w: number, home: Home, east: boolean) {
  const { way, eave, rise } = home;
  const n = w > 5.258 ? 2 : 1;
  const door = (i: number) => east && i === 0 && w > 3.21 && way % 3 === 0 ? 1.372 : 0;
  wallBands(k, f, w, eave, n, door);
  for (let i = 0; i < n; i++) {
    const g = shift(f, w * ((i + .5) / n - .5), 0);
    if (door(i)) laneDoor(k, g, door(i), false);
    else if (east) sash(k, g, 1.251, .972, 1.456, way % 7 + i);
    else casement(k, g, 1.07, 1.617, .804, 'bars');
    highSash(k, g, 1.337, 4.189, way % 8 + i);
    if (eave > 8) highSash(k, g, 1.262, 7.2, way % 6);
  }
  const y = eave + .348 * rise;
  box(f, k.iron, 0, y, .061, .772, .589, .139);
  for (let j = -2; j <= 2; j++)
    box(f, k.roof, 0, y + .102 * j, .147, .686, .059, .061);
  for (const s of [-1, 1]) {
    const u = s * w * .5;
    k.lime.strut(f(u, eave, .021), f(0, eave + rise, .021), .142, 4);
  }
}

function buildRow(k: Lane, p: Plan, h: Home) {
  const [sw, nw, ne, se] = p;
  const skin = h.way % 4 === 1 ? k.shutter : h.way % 4 === 2 ? k.lime : k.brick;
  k.foundation(p, h.eave, skin);
  roofline(k, p, h);
  faceLane(k, front(se, sw), length(se, sw), h);
  back(k, front(nw, ne), length(nw, ne), h);
  gable(k, front(ne, se), length(ne, se), h, true);
  gable(k, front(sw, nw), length(sw, nw), h, false);
}

export const shiliupuLujiazhaiSites: ShanghaiSite[] = strips.map(({ key, pin, homes }) => ({
  key, ways: homes.map(h => h.way),
  build(lots, material, font) {
    const k = neighbourhood(key, [0, 0, 0], pin, lots, material, font);
    for (const h of homes) buildRow(k, h.ring.map(([x, z]) => [x - pin[0], z - pin[1]]), h);
    return k.complete();
  },
}));
