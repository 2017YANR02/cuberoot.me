import { CylinderGeometry } from 'three';
import { bevel, each, inset, sides } from './space-bund-asia-masonry';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, length, offsetPoint, onFace, ribbon, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Shanghai's survey records small Ionic columns inside the giant order.
// https://www.shjsjtdw.cn/node2/n59/u1ai15739.html
// https://www.shobserver.com/wx/detail.do?id=655067
// Size the relief against the 2026 entrance photograph and the existing
// door leaves. Both entries retain the original shafts, tablet and lintel.
// https://img.jzda001.com/image/9611776391570258.jpg
const asia = 178410323;

export const asia26: ShanghaiSite = {
  key: 'asia26', ways: [], requires: [asia],
  build(lots, material) {
    const [a,, b] = lots.get('way/' + asia)!.points;
    const { g, outline, finish, group } = block('Asia Building inner portals', between(a, b, .5), lots, material);
    g.group.position.y = -.44;
    const [, sw, se, ne] = outline(asia);
    const east = front(ne, between(se, ne, bevel / length(se, ne)));
    const south = front(between(se, sw, bevel / length(se, sw)), sw);
    const cut = heritageFinish(finish('dressed stone', 0xc4b5a2, .022, .82, .063), 'trim');
    const lip = heritageFinish(finish('carved edges', 0xe0d6c3, .022, .82, .092), 'trim');
    const black = heritageFinish(finish('mosaic inlay', 0x393735, .025, .51, .163), 'granite');

    // A chamfered stone section wraps the flat ribbons on the old tablet.
    // Bury the back edge in the backing stone and close the two visible ends.
    function carving(path: (offset: number, depth: number) => Vec3[], width: number, face: number) {
      const rows = [[-1.29, .152], [-1.07, face - .021], [-.58, face],
        [.58, face], [1.07, face - .021], [1.29, .152]].map(([u, d]) => path(u * width, d));
      for (let i = 1; i < rows.length; i++) ribbon(g, rows[i - 1], rows[i], i === 3 ? lip : cut);
      const end = (i: number) => {
        const p = rows.map(row => row[i]);
        if (i) p.reverse();
        ribbon(g, [p[0], p[1], p[2]], [p[5], p[4], p[3]], cut);
      };
      end(0);
      end(rows[0].length - 1);
    }

    // The 2021 restoration retained a strip of the original floor under
    // the front threshold. Its key pattern has two straight outer bands.
    // https://newsxmwb.xinmin.cn/wentihui/wtsh/2021/11/14/32063560.html
    const fret: Plan = [[6.5, -1]];
    for (let v = 0; v < 90; v += 6) {
      fret.push([6.5, v + .5], [2.5, v + .5], [2.5, v + 4.5],
        [4.5, v + 4.5], [4.5, v + 2.5], [6.5, v + 2.5]);
    }
    fret.push([6.5, 90]);
    const paths: Plan[] = [[[.5, -1], [.5, 90]], fret, [[8.5, -1], [8.5, 90]]];
    for (const f of [east, south]) for (const side of sides) {
      // Carry the edging between the existing door mat and inner screen.
      // One mitred strip follows the full fret, avoiding stacked tiles.
      for (const path of paths) {
        const edge = (offset: number) => path.map((_, i) => {
          const [u, v] = offsetPoint(path, i, offset);
          return f(side * (.49 + .04 * u), .09, -1.518 - .04 * v);
        });
        ribbon(g, edge(.5 * side), edge(-.5 * side), black);
      }

      // These station angles match cartouche() in space-bund-asia-portico.
      // The two spirals turn in opposite directions below the blank field.
      carving((v, d) => each(17).map(i => {
        const t = i * .448 - .19, r = .163 - i * .0077 + side * v;
        return f(side * (.223 - r * Math.sin(t)), 3.798 + r * Math.cos(t), d);
      }), .024, .317);
      carving((v, d) => each(10).map(i => f(side * (.06 + .076 * i),
        5.478 - .119 * Math.sin(Math.PI * i / 9) - .016 * i - side * v, d)), .043, .338);

      // The small order sits under the 603 mm abacus on each door jamb.
      // Return each cushion into the neck of the column, clear of the gate.
      const axis = side * 1.296, y = 3.221, z = inset + .59;
      for (const hand of sides) {
        const x = axis + hand * .163;
        const cushion = new CylinderGeometry(.087, .087, .386, 12).rotateX(Math.PI / 2);
        onFace(g, f, cushion.translate(x, y, z - .193), cut);
        const spiral = (v: number, depth: number) => each(17).map(i => {
          const t = i * .478, r = .072 - .00365 * i + hand * v;
          return f(x + hand * r * Math.sin(t), y + r * Math.cos(t), z + depth);
        });
        const crown = spiral(0, .019);
        ribbon(g, spiral(.013, -.004), crown, lip);
        ribbon(g, crown, spiral(-.013, -.004), lip);
      }
      // Continue the first turn of each volute across the face. The soffit
      // curves back to meet the shaft under the two projecting cushions.
      const rows = [[.102, -.074], [.085, -.004], [.072, .019], [.059, -.004],
        [.023, -.009], [-.012, -.043], [-.046, -.212]].map(([h, d]) => each(5).map(i => {
          const s = i / 2 - 1;
          return f(axis + s * .163, y + h - .016 * (1 - s * s), z + d);
        }));
      for (let i = 1; i < rows.length; i++) ribbon(g, rows[i - 1], rows[i], i === 2 || i === 3 ? lip : cut);
    }
    return group();
  },
};
