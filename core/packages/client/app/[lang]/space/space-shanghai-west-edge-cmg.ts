import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { cmgKit, cmgWay, deck, ends, type Cmg } from './space-shanghai-west-spire-kit';
import type { Vec3 } from './space-state';

// 西岸传媒港 F1 南侧步行平台。沿用原楼日建设计项目及航拍中的平台绿化参考。
// https://www.nikken.co.jp/en/projects/mixed_use/west_bund_media_port.html
// https://www.nikken.co.jp/ja/projects/pj4urv0000002kxq-img/pj4urv0000002l1c.jpg
// 按 podium.seats 的四座 7.498 × 2.34 m 花池补低层地被。航拍无法辨认
// 物种与株距，叶形和高度按原有高叶丛的下层空间估算，保留座面和通道。
function groundCover({ m }: Cmg, x: number, z: number, phase: number) {
  // Roots penetrate the existing soil plane by 12 mm. Lower leaves
  // arch outwards, with shorter, lighter new shoots at the centre.
  const y = deck + .488;
  for (let i = 0; i < 11; i++) {
    const t = i / 10, a = phase + i * 2.39996;
    const c = Math.cos(a), s = Math.sin(a);
    const reach = .38 - .176 * t + .022 * s;
    const height = (.218 + .204 * t) * (1 + .19 * Math.cos(phase + 3 * a));
    const width = .069 + .015 * Math.sin(phase - a * 2);
    const p = (r: number, h: number, w = 0): Vec3 =>
      [x + r * reach * c - w * s, y + height * h, z + r * reach * s + w * c];
    const root = p(.083, 0), ridge = p(.598, 1), tip = p(1, .617 + .318 * t, width * .37 * s);
    for (const side of ends) {
      const lower = p(.364, .642, width * side);
      const upper = p(.746, .824, width * side * .738);
      const leaf = i >= 9 || (i === 5 && side > 0) ? m.bud : m.leaf;
      const face = (a: Vec3, b: Vec3, c: Vec3) => leaf.triangle(a, side > 0 ? b : c, side > 0 ? c : b);
      face(root, lower, ridge);
      face(lower, upper, ridge);
      face(ridge, upper, tip);
    }
  }
}

export const westEdgeCmg: ShanghaiSite = {
  key: 'westEdgeCmg', ways: [], requires: [cmgWay],
  build(lots, material, font) {
    const k = cmgKit(lots, material, font);
    for (const bed of [-2.5, 11.961, 25.2, 39.884]) {
      for (let row = -1; row <= 1; row++) {
        for (let i = -5; i <= 5; i++) {
          const phase = bed * 1.71 + row * 3.72 + i * 1.238;
          const x = bed + i * .603 + row * .115 + .057 * Math.cos(phase);
          const z = 29.4 + row * .573 + .061 * Math.sin(phase);
          groundCover(k, x, z, phase);
        }
      }
    }
    const group = k.group();
    group.name = 'CMG F1 south terrace ground cover';
    return group;
  },
};
