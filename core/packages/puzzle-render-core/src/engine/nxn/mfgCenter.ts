import { type Mold, PAD, POM, turn, Z } from './speedMold';
import { boss, printDial, radial, relief } from './gan16';
import type { MovePart } from './hardwareMold';
import { camLevel } from './maglevMechanism';

export const center = {
  gear: 70, numerals: 71, cup: 72, lower: 73, upper: 74, lock: 75, bore: 76, pointer: 77, window: 84,
} as const;

const step = Math.PI / 6;
const datum = -2 * step;

// An open socket with a flared bearing skirt. The shorter sleeve terminates
// just above the larger ball. Four through-windows capture the cap barbs.
function body(m: Mold, compact: boolean) {
  const seat = compact ? 10.32 : 12.67;
  turn(m, Z, POM, [[19.18, 9.15], [19.18, 1.91], [seat, 1.91], [seat, 2.16],
    [seat + .12, 2.29], [14.27, 2.29], [14.62, 4.97], [14.8, 5.42], [14.92, 5.42],
    [14.98, 4.82], [15.79, 4.82], [16.07, 5.37], [16.42, 6.64]], 48);
  turn(m, Z, POM, [[15.14, 4.82], [15.2, 5.29], [15.47, 5.29], [15.56, 4.82]], 44);
  // Broad anti-stick pad with a saddle between adjacent edge stems.
  const skirt = [[16.42, 6.64], [16.71, 8.1], [17.12, 9.41], [17.69, 10.29],
    [18.41, 10.93], [18.92, 11.03], [19.21, 10.95], [19.3, 10.75], [19.19, 9.4], [19.12, 8]];
  let prev: number[] = [];
  skirt.forEach(([height, r], i) => {
    const [h0, r0] = skirt[Math.max(0, i - 1)];
    const [h1, r1] = skirt[Math.min(i + 1, skirt.length - 1)];
    const row = Array.from({ length: 80 }, (_, j) => {
      const a = j * Math.PI / 40;
      const rise = .157 * (1 + Math.cos(4 * a));
      const tangent = radial(a + Math.PI / 2, 1);
      const n = radial(a, h1 - h0 + rise * (r1 - r0), r0 - r1)
        .addScaledVector(tangent, (r0 - r1) * .628 * (r - 6.64) * Math.sin(4 * a) / r);
      return m.vertex(radial(a, r, height + rise * (r - 6.64)), n.normalize(), PAD, .7);
    });
    if (i) m.link(prev, row);
    prev = row;
  });

  const wall = Array.from({ length: 80 }, (_, i) => {
    const a = i * Math.PI / 40;
    return radial(a, 8.66 + 1.44 * Math.sin(2 * a) ** 4);
  });
  const skip = (z: number, i: number) => z === 25.72 && (i + 2) % 20 < 4;
  const top = relief(m, POM, wall, [[17.62, -.93, -.82], [19.26, -.63, 0], [24.92, -.11, 0],
    [25.72, -.08, 0], [26.37, 0, 0], [26.54, -.09, .95], [26.61, -.24, 1.57]], false, skip);
  const inner = relief(m, POM, wall, [[19.17, -1.12, Math.PI], [24.92, -.74, Math.PI],
    [25.72, -.71, Math.PI], [26.42, -.68, Math.PI], [26.61, -.52, 1.57]], false, skip);
  m.link(top, inner);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    // Catches lift with the ABS lid, not with the white spindle cap.
    const latch = [[-.122, 7.58], [-.122, 8.45], [-.1, 8.57], [.1, 8.57],
      [.122, 8.45], [.122, 7.58]].map(([da, r]) => radial(a + da, r));
    boss(m, 2, latch, [[24.96, -.08, -1.15], [25.16, 0, 0],
      [25.56, 0, 0], [25.69, -.09, 1.57]]);
    const stem = [[-.116, 7.56], [-.116, 7.86], [.116, 7.86], [.116, 7.56]]
      .map(([da, r]) => radial(a + da, r));
    boss(m, 2, stem, [[25.39, 0, 0], [26.84, 0, 0], [26.88, -.03, 1.57]]);
    const socket = radial(a + Math.PI / 4, 8.32);
    turn(m, Z, POM, [[19.14, .93], [20.48, .93], [20.57, .81], [20.57, .7],
      [20.48, .58], [19.19, .58]], 20, socket, .65);
    const slot = (j: number, z: number, r: number) => {
      const k = (20 * i + 80 + j) % 80;
      return wall[k].clone().addScaledVector(radial(k * Math.PI / 40, 1), r).setZ(z);
    };
    const perimeter = [
      ...[-2, -1, 0, 1, 2].map(j => [j, 24.92, -.11, -.74]),
      ...[2, 1, 0, -1, -2].map(j => [j, 25.72, -.08, -.71]),
    ];
    const ring = (side: number) => perimeter.map(([j, z, outside, inside]) => {
      const p = slot(j, z, side ? inside : outside);
      const n = radial(a, 8.33, 25.32).sub(p).projectOnPlane(radial(a, 1)).normalize();
      return m.vertex(p, n, POM, .5);
    });
    m.link(ring(0), ring(1));
  }
  for (const a of [datum, datum + Math.PI]) {
    const pointer = [[-.102, 8.91], [.102, 8.91], [0, 7.52]].map(([t, r]) => radial(a + t, r));
    boss(m, center.pointer, pointer, [[24.48, 0, 0], [26.39, 0, 0], [26.51, -.04, 1.57]]);
  }
}

// Each 180-degree cam has six landings. Opposite ramps let the same
// four-lobed knob advance the whole assembly or only its inner follower.
function detents(m: Mold, id: number, floor: number, inner: number, outer: number, sign: number) {
  for (let j = 0; j < 12; j++) {
    const z = floor + .062 + (j % 6) * .065;
    const arc = [0, .1, .19, .94, 1].map((phase, i) => {
      const a = sign * (j + phase) * step;
      const h = z + (i === 1 ? .06 : i < 3 ? .02 : 0);
      const point = (r: number, high: number, n: number, top: number) =>
        m.vertex(radial(a, r, high), radial(a, n, top).normalize(), id, .69);
      return [point(inner, floor - .05, -1, 0), point(inner, h, -.65, 1),
        point(outer, h, .65, 1), point(outer, floor - .05, 1, 0)];
    });
    arc.slice(1).forEach((row, i) => m.link(arc[i], row, [false, false, false, true]));
    for (const side of [arc[0], arc[4]]) {
      m.triangle(side[0], side[1], side[2]);
      m.triangle(side[2], side[3], side[0]);
    }
  }
}

export function mfgCenter(m: Mold, compact: boolean) {
  body(m, compact);
  detents(m, POM, 19.18, 3.65, 6.16, -1);
  turn(m, Z, center.gear, [[19.64, 1.99], [19.64, 5.85], [19.81, 6.04],
    [21.83, 6.04], [21.98, 5.91], [21.98, 5.44], [20.09, 5.44],
    [20.09, 1.99], [19.64, 1.99]], 60);
  detents(m, center.gear, 20.08, 2.16, 5.06, 1);
  // Raised numerals are moulded on the 12 teeth, not on the white knob.
  for (let i = 0; i < 12; i++) {
    const a = i * step;
    const outline = [[-.225, 5.8], [-.164, 6.07], [-.15, 7.01], [-.128, 7.32], [-.09, 7.45],
      [.09, 7.45], [.128, 7.32], [.15, 7.01], [.164, 6.07], [.225, 5.8]].map(([t, r]) => radial(a + t, r));
    boss(m, center.gear, outline, [[20.87, -.1, -1.1], [21.02, 0, 0],
      [21.9, 0, 0], [21.99, -.08, 1.57]]);
    printDial(m, center.numerals, String(i % 6 || 6), a, 6.66, 22.025, 1.06);
  }
  turn(m, Z, center.cup, [[20.57, 1.92], [20.57, 4.99], [20.76, 5.21],
    [24.9, 5.21], [25.03, 5.09], [25.09, 4.79], [25.09, 4.52], [24.96, 4.39],
    [21.18, 4.39], [21.08, 4.25], [21.08, 1.92], [20.57, 1.92]], 60);
  // The four wings nest between teeth. The two opposing notches line
  // up with the same tension number (G3 guide, diagrams 2 and 4).
  for (let k = 0; k < 4; k++) {
    const a = (k + .5) * Math.PI / 2;
    const wing = [[-.24, 4.93], [-.185, 5.67], [-.15, 6.25], [-.105, 6.55], [-.055, 6.67],
      [.055, 6.67], [.105, 6.55], [.15, 6.25], [.185, 5.67], [.24, 4.93]].map(([u, r]) => radial(a + u, r));
    boss(m, center.cup, wing, [[22.24, -.13, -1.48], [22.43, 0, 0],
      [24.92, 0, 0], [25.03, -.04, .58], [25.09, -.16, 1.57]]);
    const tab = [[-.11, 4.52], [-.11, 5.05], [-.078, 5.17], [.078, 5.17],
      [.11, 5.05], [.11, 4.52]].map(([da, r]) => radial(a + da, r));
    boss(m, center.cup, tab, [[25.02, 0, 0], [25.29, 0, 0], [25.35, -.05, 1.57]]);
  }
  for (const a of [0, Math.PI]) {
    // Leave a slot in each of the two raised scales. Tint only the
    // floor of the slot so both numbers remain legible in flat lighting.
    const arc = (start: number, end: number, r: number) =>
      Array.from({ length: 8 }, (_, i) => radial(a + start + i * (end - start) / 7, r));
    const band: [number, number, number][] = [[25.02, 0, 0], [25.21, 0, 0], [25.25, -.036, 1.57]];
    for (const [from, to] of [[-.53, -.118], [.118, .53]]) {
      boss(m, center.cup, [...arc(from, to, 5.09), ...arc(to, from, 4.6)], band);
    }
    const index = [[-.116, 4.55], [-.116, 5.09], [0, 5.35], [.116, 5.09], [.116, 4.55]]
      .map(([t, r]) => radial(a + t, r));
    boss(m, center.window, index, [[24.97, 0, 0], [25.12, 0, 1.57]]);
  }
  for (const [id, z] of [[center.lower, 21.09], [center.upper, 23.5]]) {
    turn(m, Z, id, [[z, 2.03], [z, 4.15], [z + .09, 4.24], [z + .76, 4.24],
      [z + .84, 4.15], [z + .84, 2.03], [z + .76, 1.94], [z + .09, 1.94], [z, 2.03]], 56);
  }
  // Eight rectangular lugs surround the keyed spindle opening. The
  // narrow, opposed keyways are part of the bore itself (QiYi plate 05).
  turn(m, Z, center.lock, [[24.35, 1.95], [24.35, 4.1], [24.45, 4.21], [25.04, 4.21],
    [25.14, 4.07], [25.22, 3.83], [25.22, 2.04], [25.13, 1.95], [24.35, 1.95]], 56);
  for (let i = 0; i < 8; i++) {
    const key = [[-.179, 3.36], [-.155, 4.12], [-.13, 4.23], [.13, 4.23],
      [.155, 4.12], [.179, 3.36], [.156, 3.25], [-.156, 3.25]]
      .map(([a, r]) => radial(a + i * Math.PI / 4, r));
    boss(m, center.lock, key, [[25.07, 0, 0], [25.39, 0, 0], [25.45, -.056, 1.57]]);
  }
  const bore = Array.from({ length: 72 }, (_, i) => {
    const k = Math.abs((i + 18) % 36 - 18);
    return radial(i * Math.PI / 36, k <= 3 ? 1.74 : k === 4 ? 1.62 : 1.36);
  });
  const inside = relief(m, center.bore, bore, [[24.91, -.04, Math.PI],
    [25.14, 0, Math.PI], [25.21, .09, 1.57]]);
  const outside = bore.map(p => m.vertex(p.clone().setLength(2).setZ(25.21), Z, center.bore, .75));
  m.link(inside, outside);
  turn(m, Z, center.bore, [[24.86, 1.95], [24.92, 1.95], [24.92, 0]], 36);
}

export function poseMfgCenter(travel: number, tension: number, spread: number, gap: number, move: MovePart) {
  const open = Math.max(0, (spread - .24) / .76);
  const distance = camLevel(travel, 6) * .065;
  const preload = camLevel(tension, 6) * .106;
  const rotation = datum - travel * step;
  for (const id of [center.gear, center.numerals]) move(id, distance + 3.68 * open + .13 * gap, rotation);
  for (const id of [center.cup, center.window]) {
    move(id, distance + preload + 7.97 * open + .28 * gap, rotation + tension * step);
  }
  move(center.lower, distance + preload + 10.85 * open + .43 * gap);
  move(center.upper, distance + 13.86 * open + .64 * gap);
  for (const id of [center.lock, center.bore]) move(id, distance + 17.02 * open + .85 * gap);
}
