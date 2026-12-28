import { SphereGeometry } from 'three';
import { bankKit, east, floor, frontPlane, pair, type BankKit } from './space-bund-bank-china-kit';
import { stroke } from './space-bund-bank-china-ornament';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The three continuous east-facing slots have pressed, raised centres.
// https://commons.wikimedia.org/wiki/File:Bank_of_China_Building,_Shanghai_20250501.jpg
// https://commons.wikimedia.org/wiki/File:Bank_of_China_Building,_Shanghai_20250503.jpg
// Match strip()'s 1.167 m apron and the two existing steel hems. Widths
// and relief are estimates from the oblique day view, in metres.
function apron(k: BankKit, x: number, level: number) {
  const mid = (floor(level) + floor(level + 1)) / 2;
  const face = frontPlane - .322 - .256 + .139 / 2;
  const half = .74 - .041 / 2;
  const bottom = mid - half, top = mid + half;
  const v = .5 - half / 1.57;
  // Preserve the panel UVs through each bevel so the patina crosses it.
  // The original hems close the two ends and the panel closes the back.
  function fold(a: number, z0: number, b: number, z1: number) {
    const u0 = .5 + a / 1.167, u1 = .5 + b / 1.167;
    k.quad(east(x + a, bottom, face + z0), east(x + b, bottom, face + z1),
      east(x + b, top, face + z1), east(x + a, top, face + z0), k.m.spandrel,
      [[u0, v], [u1, v], [u1, 1 - v], [u0, 1 - v]]);
  }
  for (const offset of [-.108, 0, .108]) {
    const rise = offset === 0 ? .024 : .018;
    fold(offset - .039, 0, offset - .019, rise);
    fold(offset - .019, rise, offset + .019, rise);
    fold(offset + .019, rise, offset + .039, 0);
  }
}

// The restored stone piers have an outer scallop around each pointed
// ruyi. Join its ends into the original scrolls, retaining the two half
// motifs at the head and foot. Profile estimated from the entrance photo.
// https://m.thepaper.cn/newsDetail_forward_7828344
function pendants(k: BankKit) {
  const arc: Plan = [[.25,.236], [.282,.298], [.269,.355], [.22,.38],
    [.156,.374], [.137,.431], [.086,.484], [0,.501]];
  const crown: Plan = [...arc, ...arc.slice(0,-1).reverse().map(([x,y]): [number,number] => [-x,y])];
  for (const side of pair) for (let i = 0; i < 3; ++i) {
    const foot = 1.673 + i * 2.181;
    for (const sign of pair) {
      const y = sign > 0 ? foot : foot + 2.181;
      stroke(k, east, crown.map(([u,v]) => [side*2.994+u, y+sign*v]),
        .027, -.253, .024, k.m.carving);
    }
  }
}

// The brass caps stand clear of the polished plaque on its four existing
// square studs. Their diameter is estimated against the 801 mm face.
// https://commons.wikimedia.org/wiki/File:Protection_signs_of_buildings_on_the_Bund,_2019-10-18_03.jpg
function plaqueCaps(k: BankKit) {
  for (const s of pair) for (const t of pair) {
    const cap = new SphereGeometry(1, 12, 3, 0, 2 * Math.PI, 0, Math.PI / 2);
    cap.rotateX(Math.PI / 2).scale(.0136, .0136, .009);
    k.g.add(cap, k.m.patina, east(5.383 + s * .355, 1.88 + t * .211, -.172));
  }
}

export const boc26: ShanghaiSite = {
  key: 'boc26', ways: [], requires: [177995050, 177995048, 177998983],
  build(lots, material, font) {
    const k = bankKit(lots, material, font);
    for (const x of [-1.932, 0, 1.932])
      for (let level = 1; level < 11; ++level) apron(k, x, level);
    pendants(k);
    plaqueCaps(k);
    const group = k.bake(new Set());
    const host = group.name;
    group.name = host + ' east apron folds and pier pendants';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};
