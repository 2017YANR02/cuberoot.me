import { doors, palette } from './space-shanghai-banks31-dongjiadu-fuxin-base';
import { rowFirst, rowHeight, rowKey, rowPitch, rowWay } from './space-shanghai-banks31-dongjiadu-fuxin-plan';
import { cooler, type Paint } from './space-shanghai-banks31-dongjiadu-fuxin-windows';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { block, front, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, post, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The Maojiayuan Road houses share a bent plan. The gardens look
// onto the enclosed projecting balconies, not the entrance stairs.
// https://img1.soufunimg.com/viewimage/agents2/2012_11/11/10/84/6/sh/houseinfo/000163515700/1400x1050.jpg
function aperture(m: Paint, f: Face, x: number, w: number, doors = false, units = false) {
  const a = turn(f, x, 0, 0);
  for (let i = doors ? 1 : 0; i <= 6; i++) {
    const y = i ? rowFirst + rowPitch * (i - 1) : .161;
    const y0 = y + .854, y1 = y + (i ? 2.541 : 2.994);
    sheet(m.window, a, y0, y1, -w / 2, w / 2, .069, 0, 0, w > 2.251 ? 4 : 3, 1);
    box(m.white, 0, y0 - .076, .143, w + .291, .163, .317, a);
    box(m.sill, 0, y1 + .081, .113, w + .149, .126, .239, a);
    for (const s of both)
      panel(m.dark, s * w * .177, (y0 + y1) / 2, .103, .054, y1 - y0, a);
    if (units && i > 0 && (i * 3 + Math.abs(x)) % 5 > .735)
      cooler(m, a, Math.sign(x) * w * .397, y + .317, .029);
  }
}

function loggia(m: Paint, face: Face, x: number, w: number, index: number) {
  const f = turn(face, x, 0, 0), a = w / 2;
  const u = [-a, -a, -a + .731, a - .731, a, a], z = [0, .93, 1.465, 1.465, .93, 0];
  const at = (j: number, y: number, r = 1) => f(u[j] * r, y, z[j] * r);
  sheet(m.window, f, .712, rowHeight, -a, a, .066, 0, 0, 4, 7);
  for (let i = 1; i <= 7; i++) {
    const y = rowFirst + rowPitch * (i - 1);
    for (let j = 0; j < 5; j++) {
      const band = (layer: Paint['pink'], lo: number, hi: number, r: number, count = 1) =>
        layer.quad(at(j + 1, lo, r), at(j + 1, hi, r), at(j, hi, r), at(j, lo, r), count, i, 0, i + 1);
      band(m.white, y - .153, y + .119, 1);
      m.sill.triangle(f(0, y - .149, -.057), at(j + 1, y - .149), at(j, y - .149));
      m.sill.triangle(f(0, y + .119, -.057), at(j, y + .119), at(j + 1, y + .119));
      if (i === 7) continue;
      band(m.door, y + .116, y + 1.137, .978, j === 2 ? 4 : 1);
      band(m.dark, y + 1.127, y + 1.215, .992);
      const closed = (index * 7 + i * 3) % 11 < 9;
      if (closed) band(m.window, y + 1.211, y + rowPitch - .112, .974, j === 2 ? 4 : 1);
      if (j === 2) for (let b = -1; b <= 1; b++) {
        const x = b * (a - .778) / 2;
        const height = closed ? rowPitch - .162 : 1.114;
        panel(m.dark, x, y + height / 2, 1.446, .057, height, f);
      }
      m.dark.strut(at(j, y + .087, .988), at(j, y + (closed ? rowPitch - .096 : 1.179), .988), .081);
    }
  }
  for (const s of both) {
    const q = s * (a - .077);
    jamb(m.pink, f, q, .514, rowHeight, .182, .281);
    box(m.white, q, 1.886, .216, .265, 3.829, .496, f);
  }
  panel(m.dark, 0, 1.939, .094, w - .055, .081, f);
}

function south(m: Paint, f: Face) {
  for (const s of both) {
    loggia(m, f, s * 12.561, 4.569, s + 2);
    loggia(m, f, s * 4.726, 4.444, s + 4);
    aperture(m, f, s * 16.857, 2.279, false, true);
    aperture(m, f, s * 8.574, 2.303, false, true);
    aperture(m, f, s * 1.244, 1.886);
    for (const x of [9.981, 15.061]) box(m.white, s * x, rowHeight / 2, .083, .096, rowHeight, .114, f);
  }
}

// Later aerials show blue modules across most of the flat terrace
// and a slatted roof at its western end.
// https://p7.itc.cn/images01/20220403/227466116b8647778107bd671a6dd8a1.jpeg
function roofLights(m: Paint, f: Face) {
  const h = rowHeight;
  const stack = (x: number, z: number, w: number, d: number, rise: number) => {
    box(m.pink, x, h + rise / 2, z, w, rise, d, f);
    box(m.white, x, h + rise, z, w + .271, .169, d + .219, f);
    box(m.roof, x, h + rise + .112, z, w - .387, .081, d - .383, f);
    panel(m.vent, x, h + rise * .513, z + d / 2 + .034, w * .525, rise * .487, f);
  };
  stack(13.664, -13.579, 4.069, 3.642, 2.614);
  stack(-2.424, -7.879, 2.316, 2.644, 1.373);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) {
    if (j < 2 && (i === 3 || i === 4)) continue;
    const x = -9.652 + i * 1.984, z = -9.438 + j * 2.293;
    const a = turn(f, x, z, 0);
    const pv = (u: number, v: number) => a(u, h + .587 - v * .162, v);
    m.bay.quad(pv(-.941, 1.042), pv(.941, 1.042), pv(.941, -1.042), pv(-.941, -1.042));
    for (const s of both) {
      m.steel.strut(pv(s * .948, -1.066), pv(s * .948, 1.066), .054);
      m.steel.strut(pv(-.978, s * 1.032), pv(.978, s * 1.032), .051);
      m.steel.strut(a(s * .733, h, -.722), pv(s * .733, -.722), .071);
      m.steel.strut(a(s * .733, h, .723), pv(s * .733, .723), .071);
    }
    m.steel.strut(pv(0, -1.061), pv(0, 1.062), .041);
  }
  const a = turn(f, -14.678, -5.634, 0);
  for (const s of both) {
    const x = s * 3.293;
    box(m.pink, x, h + .796, 0, .219, 1.577, 10.368, a);
    const side = turn(a, x, 0, -s * Math.PI / 2);
    for (let j = 0; j < 4; j++) panel(m.vent, -4.163 + j * 2.619, h + .937, .129, .836, .472, side);
    const end = turn(a, 0, s * 5.214, s === 1 ? 0 : Math.PI);
    box(m.pink, 0, h + .764, -.123, 6.724, 1.472, .274, end);
    m.sill.triangle(end(-3.357, h + 1.48), end(3.357, h + 1.48), end(0, h + 2.714));
    for (const t of both) {
      const left = (t < 0 ? -3.357 : 0), right = t < 0 ? 0 : 3.357;
      const edge = (u: number, v: number) => end(u, h + 2.714 - Math.abs(u) * .367, v);
      m.pink.quad(edge(left, .083), edge(right, .083), edge(right, -3.318), edge(left, -3.318));
      m.white.strut(edge(left, -.026), edge(right, -.026), .121);
    }
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * .849;
    box(m.white, x, h + 2.147, 0, .119, .131, 4.773, a);
    box(m.sill, x, h + 1.121, 1.916, .113, 2.201, .103, a);
    box(m.sill, x, h + 1.118, -1.911, .113, 2.197, .104, a);
  }
}

export const fuxinRow: ShanghaiSite = {
  key: rowKey, ways: [rowWay],
  build(lots, material) {
    const k = block('Fuxin garden apartments', [-240.25, 3552.75], lots, material);
    const p = ring(k.outline(rowWay)), m = palette(k, true);
    k.g.extrude({ points: p }, -.413, rowHeight + .413, m.pink.material);
    k.g.extrude({ points: p }, rowHeight - .048, .081, m.roof.material);
    sides(p, (a, b, i, w) => {
      const f = front(a, b);
      if (i === 3) {
        south(m, f);
        roofLights(m, f);
      } else if (i === 5) {
        for (const s of both) for (const x of [1.971, 6.331, 10.943])
          aperture(m, f, x * s, x > 6 && x < 7 ? 1.618 : 2.441, x === 6.331, x > 9);
      } else if (i === 0) {
        aperture(m, f, .41, 1.294);
      } else {
        const n = i === 2 ? 4 : 2;
        for (let j = 0; j < n; j++) {
          const x = w * ((j + .5) / n - .5);
          if (i === 4 && !j) loggia(m, f, x, 3.951, 7);
          else aperture(m, f, x, Math.min(2.611, w / n * .573), false, i !== 1);
        }
      }
      box(m.grey, 0, .097, .061, w + .143, .924, .177, f);
      box(m.white, 0, rowHeight - .071, .065, w + .258, .231, .273, f);
      box(m.pink, 0, rowHeight + .317, -.132, w + .111, .649, .316, f);
      box(m.white, 0, rowHeight + .675, -.116, w + .222, .174, .391, f);
      if (i === 4) for (const y of [5.711, 11.854, 14.817, 17.737]) {
        box(m.steel, -.551, y, .298, .084, .074, .691, f);
        post(m.white, -.551, y + .071, .632, .334, .131, 10, .182, f);
      }
    });
    doors(m, rowWay, p);
    for (const batch of Object.values(m)) batch.flush();
    return k.group();
  },
};
