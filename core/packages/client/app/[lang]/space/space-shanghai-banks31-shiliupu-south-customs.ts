import { between, front, length, planPoint, sides, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { grade, office, type Office } from './space-shanghai-banks31-shiliupu-kit';

const customs = 781767761;
const annex = 781767762;

// All three volumes have separate eaves. On the transverse wing the hips
// run north/south. The low relief lines follow the pitch of each roof face.
function hip(k: Office, tiles: Members, ridge: Members, f: Face, w: number, depth: number, y: number, rise: number) {
  const { dark, pier } = k;
  box(f, pier, 0, y - .34, 0, w - .36, .37, depth - .36);
  box(f, dark, 0, y - .127, 0, w + .096, .155, depth + .096);
  const a = w / 2, b = depth / 2, end = Math.min(a * .76, b);
  const outer: Plan = [[-a, b], [a, b], [a, -b], [-a, -b]];
  const inner: Plan = [[end - a, 0], [a - end, 0], [a - end, 0], [end - a, 0]];
  const pt = (j: number, t: number) => {
    const [x, z] = between(outer[j], inner[j], t);
    return f(x, y - .056 + rise * t, z);
  };
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    if (i % 2) tiles.triangle(pt(i, 0), pt(next, 0), pt(i, 1));
    else tiles.quad(pt(i, 0), pt(next, 0), pt(next, 1), pt(i, 1));
    ridge.strut(pt(i, 0), pt(i, 1), .176, 6);
    for (let j = 1; j < 13; j++) ridge.strut(pt(i, j / 13), pt(next, j / 13), .044);
  }
  ridge.strut(pt(0, 1), pt(1, 1), .236, 8);
}

function sash(k: Office, red: Members, f: Face, u: number, sill: number, w: number, h: number) {
  const { dark, pier } = k;
  sheet(dark, f, sill, sill + h, u - w / 2, u + w / 2, .021);
  for (const j of [-1, 0, 1]) cap(f, red, u + j * w / 2, sill + h / 2, .049, j ? .085 : .052, h, .077);
  for (const dy of [0, h * .68, h]) box(f, red, u, sill + dy, .056, w + .09, .09, .094);
  box(f, pier, u, sill - .099, .105, w + .23, .126, .247);
}

function stair(k: Office, red: Members, f: Face) {
  // The upper entrance stands above the partially exposed basement.
  // The flight stays inside the recess between the two wings.
  const { pier, frame, dark, roof } = k;
  const set = 1.85, n = 13, run = .281, rise = (2.373 - grade) / n;
  k.pavingBlock(f, roof, 0, 2.363, set / 2, 3.78, set);
  for (let j = 0; j < n; j++) {
    const h = grade + rise * (n - j);
    k.pavingBlock(f, pier, 0, h, set + (j + .5) * run, 3.33, run + .006);
  }
  for (const s of [-1, 1]) {
    const u = 1.636 * s;
    const post = (d: number, level: number, w: number) => {
      box(f, pier, u, level + .456, d, w, 1.012, w);
      box(f, frame, u, level + .965, d, w + .108, .117, w + .108);
    };
    post(set, 2.37, .294);
    post(set + n * run, grade, .324);
    for (let j = 1; j < n; j++) {
      const v = j / n;
      box(f, pier, u, 2.853 - n * rise * v, set + n * run * v, .104, 1.106, .125);
    }
    pier.strut(f(u, 3.287, .13), f(u, 3.287, set), .156);
    pier.strut(f(u, 3.287, set), f(u, grade + .923, set + n * run), .156);
  }
  sheet(dark, f, 2.37, 4.74, -1.13, 1.13, .026);
  const p = (j: number) => f(1.13 * Math.cos(j * Math.PI / 14), 4.74 + 1.13 * Math.sin(j * Math.PI / 14), .026);
  for (let j = 0; j < 14; j++) {
    dark.triangle(f(0, 4.74, .026), p(j), p(j + 1));
    red.strut(p(j), p(j + 1), .131);
    if (j % 3 === 1) red.strut(f(0, 4.74, .055), p(j), .05);
  }
  for (const t of [-1, 0, 1]) box(f, red, t * 1.124, 3.559, .054, .131, 2.37, .115);
  box(f, red, 0, 4.74, .056, 2.294, .124, .131);
  for (const s of [-1, 1]) {
    box(f, red, s * .567, 2.856, .046, 1.077, .974, .082);
    box(f, frame, s * .129, 3.433, .122, .047, .432, .047);
    for (const y of [3.237, 3.626]) box(f, frame, s * .129, y, .084, .056, .046, .089);
  }
}

function balcony(k: Office, f: Face) {
  const { pier, dark, frame } = k;
  box(f, pier, 0, 6.163, .812, 12.138, .395, 1.848);
  box(f, frame, 0, 6.285, .825, 12.258, .093, 1.924);
  const rail = (side: Face, span: number, segments: number, end = false) => {
    for (const y of [6.49, 7.193]) dark.strut(side(-span / 2, y), side(span / 2, y), .067);
    // The long rail owns both corner posts.
    for (let i = end ? 1 : 0; i <= segments - (end ? 1 : 0); i++) {
      const x = (i / segments - .5) * span;
      dark.strut(side(x, 6.358), side(x, 7.202), i % 6 === 0 ? .076 : .032);
    }
  };
  rail(shift(f, 0, 1.62), 11.9, 50);
  for (const s of [-1, 1]) rail(shift(f, s * 5.95, .81, s * Math.PI / 2), 1.62, 7, true);
  for (const u of [-5.68, -2, 2, 5.68]) {
    box(f, pier, u, 5.827, .74, .239, .299, 1.59);
    pier.strut(f(u, 5.176), f(u, 5.862, 1.165), .206);
  }
}

function baiduAnnex(k: Office) {
  const { roof, pier, frame, plant, dark, glass } = k;
  const lot = k.outline(annex);
  k.foundation(lot, 11.64, pier);
  k.slab(lot, 11.625, .23, roof);
  sides(lot, (a, b, i, span) => {
    const f = front(a, b), n = span > 15 ? 5 : 2;
    for (const y of [.56, 4.035, 7.817, 11.861]) box(f, frame, 0, y, .024, span + .12, .212, .196);
    for (let j = 0; j < n; j++) {
      const x = (j + .5 - n / 2) * span / n;
      const door = i === 0 && j === 1;
      if (door) {
        sheet(dark, f, grade, 3.36, x - 1.18, x + 1.18, .13);
        box(f, pier, x, 3.453, .754, 2.964, .222, 1.676);
        for (const dx of [-1.18, 0, 1.18]) cap(f, frame, x + dx, 1.856, .178, .096, 3.213, .12);
      }
      for (let floor = door ? 1 : 0; floor < 3; floor++) {
        const y = 1.422 + floor * 3.765;
        sheet(glass, f, y, y + 1.916, x - 1.066, x + 1.066, .019, 0, 0, 2, 1);
        box(f, pier, x, y - .079, .084, 2.34, .161, .218);
        cap(f, frame, x, y + .934, .05, .069, 1.91, .084);
      }
    }
    box(f, pier, 0, 12.039, -.099, span, .497, .213);
  });
  const f = front(lot[0], lot[1]);
  box(f, plant, 2.5, 12.499, -4.54, 4.98, 1.329, 3.823);
  box(f, pier, 2.5, 13.199, -4.54, 5.276, .175, 4.024);
}

export const customsHouse: ShanghaiSite = {
  key: 'shiliupuCustoms', ways: [customs, annex],
  build(lots, material, font) {
    const k = office('Waima Road 348 Southern Customs', [121.1, 3332.7], lots, material, font, 0xd3d1c9, 0x5c6971);
    const { dark, pier, frame, roof } = k;
    const red = k.add(k.finish('Painted timber sash', 0x76372c, .063, .62, .068));
    const tile = k.add(k.finish('Terracotta field', 0xb76143, .054, .78, .076));
    const ridge = k.add(k.finish('Clay cover rolls', 0x934328, .083, .66, .051));
    const ring = k.outline(customs);
    const f = shift(front(ring[8], ring[7]), -length(ring[7], ring[8]) / 2, 0);
    // Baidu Road clips the old NW corner. Retract both sidewalk faces
    // 0.85 m, with a deeper setback between them for the raised entry.
    const draw = (loop: Plan) => loop.map(([u, d]) => planPoint(f, u, d));
    const wall = draw([[0, -.85], [14.18, -.85], [14.18, -8.18], [22.21, -8.18],
      [22.21, -3.12], [31.31, -3.12], [31.4, -16.1], [25.39, -16.1], [22.2, -18.53],
      [6.61, -16.98], [5.34, -14.14], [0, -14.1]]);
    k.foundation(wall, 2.329, roof);
    k.slab(wall, 2.289, 7.64, pier);
    wall.forEach((a, i) => {
      const b = wall[(i + 1) % wall.length];
      const face = front(b, a), span = length(a, b);
      box(face, pier, 0, 2.288, .092, span + .115, .233, .254);
      box(face, frame, 0, 9.631, .073, span + .112, .132, .197);
      if (span < 3.8 || i === 2) return;
      const count = Math.max(1, Math.floor(span / 3.11));
      const street = i === 0 || i === 4 || i === 11;
      for (let j = 0; j < count; j++) {
        const x = span * ((j + .5) / count - .5);
        sheet(dark, face, 1.071, 1.951, x - .53, x + .53, .028);
        box(face, pier, x, 1.035, .043, 1.145, .121, .176);
        if (street) {
          const small = i === 0 && j === 1;
          sash(k, red, face, x, small ? 3.644 : 3.281, small ? .68 : 1.23, small ? 1.144 : 2.417);
          if (!small) sash(k, red, face, x, i === 11 ? 6.411 : 6.986, 1.18, i === 11 ? 2.756 : 2.13);
        } else for (const y of [3.297, 6.978]) {
          sheet(dark, face, y, y + 2.135, x - .643, x + .643, .027);
          cap(face, red, x, y + 1.055, .037, .081, 2.141, .063);
          box(face, pier, x, y - .061, .071, 1.424, .139, .195);
        }
      }
      if (street) {
        for (const s of [-1, 1]) dark.strut(face((span / 2 - .241) * s, grade, .089),
          face((span / 2 - .241) * s, 9.92, .089), .09, 6);
        box(face, frame, span * .345, 6.582, .245, .914, .574, .423);
        sheet(k.plant, face, 6.362, 6.852, span * .345 - .335, span * .345 + .335, .466);
      }
    });
    const porch = shift(f, 18.195, -8.18);
    stair(k, red, porch);
    for (const x of [-2.42, 0, 2.42]) sash(k, red, porch, x, 6.934, 1.187, 2.26);
    balcony(k, shift(f, 0, -7.475, Math.PI / 2));
    hip(k, tile, ridge, shift(f, 7.09, -7.462), 15.139, 14.207, 10.328, 1.793);
    hip(k, tile, ridge, shift(f, 26.78, -9.575, Math.PI / 2), 14.1, 10.181, 10.328, 1.793);
    hip(k, tile, ridge, shift(f, 15.63, -13.428, -.052), 19.184, 10.926, 10.09, 1.713);
    baiduAnnex(k);
    return k.complete();
  },
};
