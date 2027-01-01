import { at, both, bracket, frame, rail, right, windowStrip, type JcKit } from './space-shanghai-banks31-laobaidu-jingcheng-kit';
import { jingcheng } from './space-shanghai-banks31-laobaidu-jingcheng-plan';
import { cooler, windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { sheet } from './space-shanghai-residential';

// Eight storeys of flats above the three commercial floors. On the end
// facing Pucheng Road, the lower balconies still have open metal rails.
// https://img1.soufunimg.com/viewimage/agents/2009_09/09/sh/project/1252487290266_000/800x600.jpg
const { north, link } = jingcheng;
const { ring, height } = north;
const base = link.height, pitch = (height - base) / 8;
const centre = (ring[0][0] + ring[7][0]) / 2;
const front = at(centre, ring[3][1]), rear = at(centre, ring[0][1], Math.PI);
const west = at(ring[0][0], -19.123, -right), westWing = at(ring[3][0], -11.843, -right);

function podium(k: JcKit) {
  const { box, charcoal, paint, slab, trim, aluminium, lamp } = k;
  slab(k.stone, ring, -.382, base);
  for (let j = 0; j < 3; j++) {
    const y = j * 4.15;
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 4.141;
      const ground = j === 0 && i === 4;
      windowBay(k, rear, x, y + (ground ? .192 : 1.057), 2.743, ground ? 3.237 : 2.325,
        i % 3 ? 3 : 2, j * 6 + i, charcoal, true);
    }
    windowBay(k, west, .118, y + 1.037, 2.321, 2.264, 3, j + 4, charcoal, true);
    windowBay(k, westWing, -.346, y + .958, 2.161, 2.471, 3, j + 8, charcoal);
    windowBay(k, front, -10.127, y + 1.171, 1.423, 1.955, 2, j + 7, charcoal);
    for (const x of [-10.923, 10.923]) cooler(k, rear, x, y + .194, 3 * j + x + 12, .938);
    cooler(k, westWing, 1.886, y + 1.633, j + 3, .918);
    for (const s of both) cooler(k, westWing, 2.363 + s * .488, y + .668, j + 4, .913);
    box(trim, rear, 0, y + 3.831, .092, 26.663, .178, .227);
  }
  box(paint, rear, 6.229, 3.497, .981, 4.818, .486, 2.142);
  box(aluminium, rear, 6.229, 3.888, 1.041, 4.942, .156, 2.239);
  box(lamp, rear, 6.229, 3.425, 1.719, 4.265, .124, .071);
  for (const f of [west, westWing]) {
    for (let i = 0; i < 18; i++) sheet(aluminium, f, .194 + i * .703, .214 + i * .703, -3.38, 3.38, .017);
  }
}

function drums(k: JcKit, s: number) {
  const { paint, charcoal, pane, ivory, slab, stone, box } = k;
  const x = s < 0 ? ring[0][0] : ring[7][0], z = -17.476, r = 1.792;
  const f = at(x, z, s * right);
  const steps = 10, angle = (i: number) => Math.PI * (i / steps - .5);
  const outline = Array.from({ length: steps + 1 }, (_, j): [number, number] =>
    [x + s * r * Math.cos(angle(j)), z - s * r * Math.sin(angle(j))]);
  // The open lower balconies have a recessed window at the straight edge.
  for (let i = 0; i < 8; i++) {
    const y = base + i * pitch;
    slab(paint, outline, y, y + .348);
    const point = (j: number, h: number, d: number) => f(d * Math.sin(angle(j)), h, d * Math.cos(angle(j)));
    const enclosed = s > 0 ? i >= 3 : i !== 1 && i !== 5;
    if (!enclosed) windowBay(k, f, 0, y + .353, 2.071, 2.174, 3, i * 8, charcoal);
    for (let j = 0; j < steps; j++) {
      const a = (v: number, d: number) => point(j, v, d), b = (v: number, d: number) => point(j + 1, v, d);
      for (const h of [y + .413, y + 1.171])
        charcoal.quad(a(h, r), b(h, r), b(h + .079, r), a(h + .079, r));
      for (const t of [0, .5]) charcoal.strut(point(j + t, y + .33, r - .034),
        point(j + t, y + 1.218, r - .034), .036);
      if (enclosed) {
        const d = r - .155, y0 = y + .341, y1 = y + pitch + .01;
        pane.quad(a(y0, d), b(y0, d), b(y1, d), a(y1, d), i + .087 + j, 0, i + 1.087 + j, 1);
        if (!(j % 2)) charcoal.strut(a(y0, d), a(y1, d), .087);
        charcoal.quad(a(y1 - .523, d + .042), b(y1 - .523, d + .042),
          b(y1 - .439, d + .042), a(y1 - .439, d + .042));
      }
    }
  }
  slab(paint, outline, height - .011, height + 1.46);
  slab(ivory, outline, height + 1.46, height + 1.551);
  box(stone, f, 0, height + .12, -.582, 3.394, 1.107, 1.24);
}

function storeys(k: JcKit) {
  const { box, paint, trim, charcoal } = k;
  k.slab(paint, ring, base, height);
  for (const s of both) drums(k, s);
  for (let j = 0; j < 8; j++) {
    const y = base + j * pitch;
    for (const s of both) {
      const x = s * 5.413, n = j * 14 + 5 + s;
      for (const u of [1.853, 9.193]) {
        windowBay(k, front, s * u, y + .94, 1.642, 1.561, 2, u + n, charcoal);
        windowBay(k, rear, s * u, y + .94, 1.656, 1.54, 2, n + u + 4, charcoal);
      }
      for (const f of [front, rear]) {
        box(paint, f, x, y, .439, 4.474, .265, 1.035);
        windowStrip(k, f, x, y + .261, 4.344, pitch - .279, 4, n, .763);
        box(charcoal, f, x, y + 1.079, .914, 4.528, .076, .088);
        rail(k, f, x, y + .282, .929, 4.419, 16);
        for (const sign of both) box(charcoal, f, x + 2.169 * sign, y + .247, .397, .162, 2.716, .819);
        if ((n + (f === rear ? 1 : 0)) % 3) bracket(k, f, x - 2.679 * s, y + .201, .085, n);
      }
      const end = at(s > 0 ? ring[4][0] : ring[3][0], -11.838, s * right);
      for (const u of [-.131, 2.582]) windowBay(k, end, s * u, y + .947, u > 0 ? 1.163 : .934,
        1.654, 2, n + 3, charcoal);
      if (j % 3 !== 1) bracket(k, end, s * 2.669, y + .192, .018, j + s);
      const corner = at(s > 0 ? ring[7][0] : ring[0][0], -19.131, s * right);
      if (!(j % 3)) bracket(k, corner, s * 1.193, y + 1.486, .022, j + 2);
      if (j % 2) {
        box(trim, end, 0, y + .036, .011, 7.669, .347, .061);
        box(trim, corner, 0, y + .036, .011, 6.915, .347, .061);
      }
    }
  }
}

export function northFlats(k: JcKit) {
  const { box, trim, charcoal, ivory, stone, aluminium } = k;
  podium(k);
  storeys(k);
  k.slab(trim, ring, height, height + .641);
  k.slab(stone, ring, height + .641, height + .734);
  box(k.paint, frame, centre, height + .722, -18.74, 6.326, 2.77, 5.21);
  box(ivory, frame, centre, height + 3.476, -18.74, 6.549, .188, 5.451);
  box(charcoal, rear, -.144, height + 1.119, -.996, 2.912, 1.885, .491);
  for (let i = 0; i < 9; i++) box(aluminium, rear, -.144, height + 1.189 + i * .194, -.747, 2.904, .064, .107);
  for (const s of both) {
    box(ivory, front, s * 5.411, height + .316, .53, 4.657, .863, 1.284);
    box(stone, frame, centre + s * 7.377, height + .713, -13.591, 2.211, .879, 3.147);
    for (let i = 0; i < 5; i++)
      box(aluminium, frame, centre + s * 7.377, height + 1.583, -14.721 + i * .537, 2.236, .129, .221);
  }
}
