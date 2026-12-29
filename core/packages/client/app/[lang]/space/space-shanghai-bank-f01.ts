import { CylinderGeometry, DoubleSide, type Material } from 'three';
import { between, block, front, length, localFace, panel, planPoint, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Qiantan 56-01. Fit the two tangents and the nose to the OSM survey.
// The western grass bank, window colours, twin louvre screens and recessed
// crown follow the west and southeast photographs. Heights and spacing estimated.
// https://www.openstreetmap.org/way/1317174191
// https://paper.people.com.cn/zgnyb/html/2020-11/16/content_2019051.htm
// https://www.sohu.com/a/735010918_121123910
// https://sheitc.sh.gov.cn/dsxxjyzl/20220623/0da0ebed16254f238aac1621072fe913.html
export const bankF01: ShanghaiSite = {
  key: 'bankF01',
  ways: [1317174191],
  build(lots, material) {
    const { g, group, outline, finish } = block('Qiantan Integrated Energy Centre', [-2278.1, 11595.5], lots, material);
    const points = outline(1317174191);
    const [nw, sw] = points.slice().sort((a, b) => a[0] - b[0]);
    const west = between(nw, sw, .5);
    const radius = length(nw, sw) / 2;
    const axis = localFace(...west, Math.atan2(nw[0] - sw[0], sw[1] - nw[1]));
    const nose = Math.max(...points.map(([x, z]) => {
      const [dx, dz] = planPoint(axis, 1);
      return (x - west[0]) * (dx - west[0]) + (z - west[1]) * (dz - west[1]);
    })) - radius;
    const point = (u: number, v: number): Point => planPoint(axis, u, v);
    const box = (m: Material, at: Vec3, size: Vec3) => panel(g, axis, size, at, m);
    const alloy = finish('warm anodised blades', 0xbbb6ae, .51, .43, .042);
    const stone = finish('ivory enamel fascia', 0xe3dfd4, .17, .55, .047);
    const deep = finish('shadow core and deck grilles', 0x353c43, .37, .52, .013);
    const cobalt = finish('blue reveals', 0x77bce1, .21, .5, .11);
    const citrus = finish('tangerine reveals', 0xe97b29, .18, .53, .13);
    const lime = finish('pistachio reveals', 0x9dcc86, .2, .5, .1);
    const glass = architecturalGlass(finish('entrance glazing', 0x507485, .24, .22));
    const glow = finish('occupied bays and soffit strips', 0xffdfad, .04, .44, .74);
    const turf = finish('west embankment', 0x758553, .01, .91, .018);
    const blades = new Members(g, alloy), uprights = new Members(g, stone);
    const ribs = new Members(g, deep), lamps = new Members(g, glow);
    alloy.side = turf.side = stone.side = DoubleSide;

    // One outline per reveal depth. The two short returns at the waist
    // separate the tall western box from the lower semicircular stair.
    const arcSteps = 20;
    function perimeter(offset: number, crown = false): Plan {
      const r = radius + offset - (crown ? 3.5 : 0);
      const end = nose - (crown ? 6.5 : 0);
      const start = (crown ? 6.5 : 0) - offset;
      const a = (crown ? 61 : 68) + offset, b = (crown ? 68 : 76) - offset;
      const shoulder: Plan = [[start, -r], [a, -r], [a, -r + 2.25], [b, -r + 2.25], [b, -r]];
      const bow: Plan = Array.from({ length: arcSteps + 1 }, (_, i) => {
        const t = Math.PI * (i / arcSteps - .5);
        return [end + r * Math.cos(t), r * Math.sin(t)];
      });
      const south: Plan = shoulder.slice().reverse().map(([x, z]) => [x, -z]);
      return [...shoulder, ...bow, ...south].map(([x, z]) => point(x, z));
    }
    const plate = (m: Material, d: number, y: number, h: number, crown = false) =>
      g.extrude({ points: perimeter(d, crown) }, y, h, m);
    plate(stone, -1.45, -.46, .85);
    plate(deep, -3.45, .39, 10.08);
    plate(stone, -1.73, 5.34, .64);
    plate(stone, -.09, 10.47, .34);
    plate(deep, -1.58, 10.81, 13.31);
    plate(stone, .035, 17.18, .36);
    plate(stone, -.06, 24.12, .28);
    plate(deep, -1.21, 24.4, 8.89, true);
    plate(stone, .03, 28.54, .32, true);
    plate(alloy, -.02, 33.29, .21, true);

    // The drum has an opaque base. The office strip continues around the
    // west end behind a concrete apron and two storeys of set-back glass.
    const lower = perimeter(-2.1);
    lower.forEach((a, side) => {
      const b = lower[(side + 1) % lower.length], w = length(a, b), f = front(a, b);
      const drum = side >= 4 && side <= 25;
      const count = Math.max(1, Math.round(w / (drum ? 2.1 : 2.55)));
      for (const [bottom, top] of [[.39, 5.34], [5.98, 10.47]]) {
        const band = new Members(g, drum ? stone : glass);
        band.quad(f(-w / 2, bottom), f(w / 2, bottom), f(w / 2, top), f(-w / 2, top));
        band.flush();
        for (let i = 0; i < count; i++) {
          const u = w * (i / count - .5);
          if (drum) {
            ribs.quad(f(u, bottom, .015), f(u + .029, bottom, .015), f(u + .029, top, .015), f(u, top, .015));
            continue;
          }
          ribs.strut(f(u, bottom, -.006), f(u, top, -.006), .078);
          const mid = u + .5 * w / count;
          const occupied = (i + side * 5 + (bottom > 1 ? 1 : 4)) % 11;
          if (occupied < 5) {
            const h = top - (occupied === 2 ? 2.15 : 1.09), half = .41 * w / count;
            lamps.quad(f(mid - half, h, -.95), f(mid + half, h, -.95),
              f(mid + half, top - .56, -.95), f(mid - half, top - .56, -.95));
          }
          if (i % 3 === 1) uprights.strut(f(u, bottom, -.84), f(u, top, -.84), .29);
        }
        if (!drum) ribs.strut(f(-w / 2, top - .84), f(w / 2, top - .84), .085);
      }
    });

    // A window interrupts the actual horizontal blades. The trim runs
    // through the full reveal, with a finer grille visible on its back.
    type Reveal = [centre: number, width: number, colour: Material];
    function openings(side: number, upper: boolean): Reveal[] {
      if (side === 30) return upper ? [[.42, 8.7, citrus]] : [[.12, 4.2, cobalt], [.8, 6.1, lime]];
      if (side === 29) return upper ? [[.24, 4.4, citrus], [.56, 4.9, lime], [.75, 5.1, cobalt]]
        : [[.11, 5.4, cobalt], [.41, 7.5, lime], [.68, 3.9, citrus], [.9, 4.8, lime]];
      if (side === 0) return upper ? [[.19, 5.2, lime], [.51, 4.6, cobalt], [.84, 5.3, citrus]]
        : [[.08, 4.2, cobalt], [.35, 7.7, citrus], [.68, 5.4, lime]];
      if (side === 25) return upper ? [[.58, 4.7, cobalt]] : [[.87, 4.6, citrus]];
      if (side === 4) return upper ? [] : [[.52, 4.9, cobalt]];
      if (!upper && (side === 21 || side === 22)) return [[.5, 3.04, lime]];
      return [];
    }
    function screen(bottom: number, top: number, rows: number, crown: boolean, upper: boolean) {
      const ring = perimeter(0, crown), rear = perimeter(-.33, crown);
      ring.forEach((a, side) => {
        const next = (side + 1) % ring.length, b = ring[next], w = length(a, b), f = front(a, b);
        const gap = crown ? [] : openings(side, upper);
        const cutLow = bottom + .98, cutHigh = top - .91;
        const inset = (u: number, y: number): Vec3 => {
          const [x, z] = between(rear[side], rear[next], .5 - u / w);
          return [x, y, z];
        };
        const centres = gap.map(([t, width, colour]) => {
          const u = (.5 - t) * w;
          const left = u - width / 2, right = u + width / 2;
          const lining = new Members(g, colour);
          colour.side = DoubleSide;
          for (const h of [cutLow, cutHigh]) {
            lining.quad(f(left, h, .04), f(right, h, .04), f(right, h, -1.15), f(left, h, -1.15));
            uprights.strut(f(left, h, .04), f(right, h, .04), .094);
          }
          for (const x of [left, right]) {
            lining.quad(f(x, cutLow, .04), f(x, cutHigh, .04), f(x, cutHigh, -1.15), f(x, cutLow, -1.15));
            uprights.strut(f(x, cutLow, .04), f(x, cutHigh, .04), .094);
          }
          for (let k = 0; k < 9; k++) {
            const y = cutLow + (k + .5) * (cutHigh - cutLow) / 9;
            lining.quad(f(left, y, -1.12), f(right, y, -1.12), f(right, y + .15, -1.1), f(left, y + .15, -1.1));
          }
          lining.flush();
          return { left, right };
        }).reverse();
        const pitch = (top - bottom) / rows;
        for (let row = 0; row < rows; row++) {
          const y = bottom + (row + .21) * pitch;
          const slat = (l: number, r: number) => {
            if (r - l < .009) return;
            const h = y + pitch * .36;
            blades.quad(f(l, y), f(r, y), f(r, h), f(l, h));
            blades.quad(f(l, h), f(r, h), inset(r, h + .087), inset(l, h + .087));
          };
          let l = -w / 2;
          if (y >= cutLow - pitch * .36 && y < cutHigh) {
            for (const hole of centres) { slat(l, hole.left); l = hole.right; }
          }
          slat(l, w / 2);
        }
        const bays = Math.max(1, Math.round(w / 3.11));
        for (let i = 0; i < bays; i++) {
          const u = w * (i / bays - .5);
          const interrupted = centres.some(({ left, right }) => u > left && u < right);
          // Folded angle sections carry the outer edge of the blades.
          const support = (y: number, h: number) => {
            const l = u - .053, r = u + .053;
            uprights.quad(f(l, y, .02), f(r, y, .02), f(r, h, .02), f(l, h, .02));
            uprights.quad(f(r, y, .02), f(r, y, -.18), f(r, h, -.18), f(r, h, .02));
          };
          support(bottom, interrupted ? cutLow : top);
          if (interrupted) support(cutHigh, top);
        }
      });
    }
    screen(10.81, 17.18, 15, false, false);
    screen(17.54, 24.12, 16, false, true);
    screen(24.4, 28.54, 10, true, false);
    screen(28.86, 33.29, 11, true, true);

    // Chuntiao Road portico, recessed service doors and stepped apron.
    box(stone, [39, -.04, -20.25], [20, .84, 6.1]);
    box(alloy, [39, 4.25, -20.2], [15.8, .31, 5.1]);
    for (const x of [32.3, 45.7]) box(stone, [x, 2.24, -22.05], [.55, 3.77, .55]);
    for (let i = 0; i < 6; i++) {
      const top = .38 - .104 * (i + 1);
      box(stone, [39, (top - .46) / 2, -23.495 - .39 * i], [13.7, top + .46, .39]);
    }
    for (let i = 0; i < 4; i++) {
      box(glow, [34.5 + i * 3, 4.071, -21], [1.46, .036, .12]);
    }
    for (const x of [36, 39, 42]) {
      box(deep, [x, 2.12, -18.21], [2.94, 3.48, .17]);
      box(glass, [x, 2.01, -18.34], [2.74, 3.16, .03]);
      box(glow, [x, 3.43, -18.31], [2.65, .29, .016]);
      for (const off of [-.15, .15]) box(alloy, [x + off, 1.8, -18.43], [.05, .92, .09]);
    }
    const bank = new Members(g, turf);
    const embankment = [[-13, -.41, 19], [-3.6, 4.42, 15.2], [3.45, 4.42, 15.2]];
    for (let i = 1; i < embankment.length; i++) {
      const [x, y, w] = embankment[i - 1], [a, b, c] = embankment[i];
      bank.quad(axis(x, y, -w), axis(x, y, w), axis(a, b, c), axis(a, b, -c));
      for (const sign of [-1, 1]) bank.quad(axis(x, y, w * sign), axis(a, b, c * sign),
        axis(a, -.44, 20.75 * sign), axis(x, -.44, 20.75 * sign));
    }
    bank.flush();

    // Top view has a pale centre aisle, two long decks, one round vent,
    // and the two shorter combs set back from the end of the curved roof.
    for (const sign of [-1, 1]) {
      box(deep, [33, 33.59, sign * 9.3], [49, .18, 10.5]);
      box(deep, [83.5, 33.59, sign * 9.1], [26, .18, 8.6]);
      for (let j = 0; j <= 24; j++)
        blades.strut(axis(8.8 + j * 2, 33.72, sign * 4.05), axis(8.8 + j * 2, 33.72, sign * 14.55), .112);
      for (let j = 0; j <= 13; j++)
        blades.strut(axis(70.7 + j * 1.97, 33.74, sign * 4.8), axis(70.7 + j * 1.97, 33.74, sign * 13.4), .13);
    }
    box(stone, [61.2, 33.91, 0], [7.1, .82, 30.9]);
    box(stone, [99.3, 33.85, 0], [5.4, .7, 5.6]);
    g.add(new CylinderGeometry(3.85, 3.92, 1.52, 20), alloy, axis(49, 34.45, 9.3));
    g.add(new CylinderGeometry(3.61, 3.61, .09, 20), deep, axis(49, 35.23, 9.3));
    for (let j = 0; j < 12; j++) {
      const t = j * Math.PI / 6;
      blades.strut(axis(49, 35.31, 9.3), axis(49 + 3.6 * Math.cos(t), 35.31, 9.3 + 3.6 * Math.sin(t)), .103);
    }
    blades.flush();
    ribs.flush();
    lamps.flush();
    uprights.flush();
    return group();
  },
};
