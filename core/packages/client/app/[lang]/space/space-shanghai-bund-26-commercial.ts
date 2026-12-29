import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, length, ribbon, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The round entrance arches and the smaller trefoil lights are distinct.
// https://www.meipian.cn/52ina1t4 (2024 close view next to the portico)
// https://commons.wikimedia.org/wiki/File:China_Merchants_Bank_Building,_Shanghai_20250501.jpg
const bank = 178408827;

// Intersect the two offset circles at the cusp. Keeping a common vertex
// there lets the chamfer run around both lobes without overlapping ends.
function trefoil(offset: number): Point[] {
  const a = .17, b = .26, span = Math.hypot(a, b);
  const r = a + offset, R = b + offset;
  const along = (r * r - R * R + span * span) / (2 * span);
  const across = Math.sqrt(r * r - along * along);
  const x = (b * along - a * across) / span, y = (a * along + b * across) / span;
  const shoulder = Math.atan2(y, -x), crown = Math.atan2(y - a, b - x);
  const half: Point[] = [];
  for (let i = 0; i <= 5; i++) {
    const t = shoulder * i / 5;
    half.push([-b - r * Math.cos(t), r * Math.sin(t)]);
  }
  for (let i = 1; i <= 7; i++) {
    const t = crown + (Math.PI / 2 - crown) * i / 7;
    half.push([-R * Math.cos(t), a + R * Math.sin(t)]);
  }
  return half.concat(half.slice(0, -1).reverse().map(([u, v]): Point => [-u, v]));
}

export const commercial26: ShanghaiSite = {
  key: 'commercial26', ways: [], requires: [bank],
  build(lots, material) {
    const { points } = lots.get('way/' + bank)!;
    const { g, outline, finish, group } = block('Commercial Bank trefoils', between(points[10], points[9], .5), lots, material);
    g.group.position.y = 0;
    const plan = outline(bank), river = front(plan[10], plan[9]), width = length(plan[10], plan[9]);
    const cut = heritageFinish(finish('cut stone returns', 0x999689, .021, .85, .026), 'granite');
    const trim = heritageFinish(finish('bevelled face', 0xd1cdbf, .02, .8, .044), 'trim');
    const lip = trefoil(.034), reveal = trefoil(.019), bead = trefoil(-.034);
    const spring = 3.773, rise = 4.45 - width * .031 / 2 - spring;
    const outer = lip.map((_, i): Point => {
      const t = Math.PI * (i - 1) / (lip.length - 3);
      if (!i || i === lip.length - 1) return [i ? .51 : -.51, 0];
      return [-.51 * Math.cos(t), rise + .51 * Math.sin(t)];
    });
    // The close view shows a dark return between the pale carved head
    // and the pale recessed bead. Seat the ends on both jambs.
    const profile = [
      { line: outer, depth: -.021, face: cut }, { line: outer, depth: .168, face: trim },
      { line: lip, depth: .168, face: cut }, { line: reveal, depth: .057, face: trim },
      { line: bead, depth: .057, face: cut }, { line: bead, depth: -.021, face: cut },
    ];

    // Reuse commercialDetail's eight narrow lights and its baked Y scale.
    // The outer round mouldings and central entrance remain in place.
    for (const side of [-1, 1]) for (const axis of [.203, .241, .368, .405]) {
      const x = side * axis * width;
      const rows = profile.map(({ line, depth }) => line.map(([u, v]) => river(x + u, .94 * (spring + v), depth)));
      rows.forEach((row, i) => ribbon(g, row, rows[(i + 1) % rows.length], profile[i].face));
      for (const end of [0, -1]) {
        const [a, b, c, d, e, f] = rows.map(row => row.at(end)!);
        const edge = [c, d, e], back = [b, a, f];
        ribbon(g, end ? back : edge, end ? edge : back, cut);
      }
    }
    return group();
  },
};
