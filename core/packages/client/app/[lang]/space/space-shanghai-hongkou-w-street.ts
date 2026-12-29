import { block, front, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { crescent } from './space-shanghai-w-hotel';
import { at, ground, mapped } from './space-shanghai-w-hotel-kit';

// Corlette's faceted glass entry piece, in the red state photographed from
// the drive. The solid illuminated core and pink ridges are in porteCochere.
// https://www.corlettedesign.com/w_shanghai_hotel/
// https://cache.marriott.com/marriottassets/marriott/SHAWH/shawh-entrance-0633-hor-feat.jpg
// Each row is [height, inside edge, outside edge] on one half of that core.
// The cuts are estimated inside its 3.914 m width. Leave the two deep V
// openings, chrome feet and central light channels exposed on both faces.
type Row = [number, number, number];
const courses: Row[][] = [
  [[.505, .644, .813], [.935, .496, .905], [1.614, .28, .605], [2.43, .026, .223], [2.89, .012, .028]],
  [[1.79, .643, .667], [2.44, .353, .437], [3.05, .08, .223], [3.15, .012, .188], [3.63, .01, .029]],
  [[1.265, .896, .961], [1.587, .776, 1.055], [2.43, 1.005, 1.279], [3.09, 1.185, 1.444], [3.638, 1.336, 1.586]],
  [[1.41, 1.117, 1.142], [2.239, 1.344, 1.432], [3.027, 1.546, 1.709], [3.638, 1.712, 1.927]],
];

function crystals(rose: Members, garnet: Members, bevel: Members) {
  const sign = at(mapped(-691.42, 306.21, .317), -1.04, -.117, .743);
  for (const hand of [-1, 1]) for (const side of [-1, 1]) {
    const p: Face = (u, h, d = 0) => sign(hand * u, h, side * d);
    for (const course of courses) for (let i = 1; i < course.length; i++) {
      const [y, a, b] = course[i - 1], [top, c, d] = course[i];
      const height = top - y;
      const t = i % 2 ? .37 : .61;
      const left = a + (c - a) * t, right = b + (d - b) * t;
      const apex = p(left + (right - left) * (1 - t), y + t * height, .267 + .196 * (right - left));
      // A 12 mm joint between pieces. Bury the bevel in the existing
      // 481 mm core and vary the facet normals instead of adding decals.
      const corner = (x: number, h: number, z: number) => ({
        foot: p(x, h, .237),
        rim: p(x, h, z),
      });
      const points = [
        corner(a, y + .006, .252), corner(b, y + .006, .26),
        corner(d, top - .006, .253), corner(c, top - .006, .258),
      ];
      if (side !== hand) points.reverse();
      points.forEach((v, j) => {
        const w = points[(j + 1) % points.length];
        bevel.quad(v.foot, w.foot, w.rim, v.rim);
        const face = (i + j) % 3 === 0 ? garnet : rose;
        face.triangle(v.rim, w.rim, apex);
      });
    }
  }
}

// Recessed approach lights in the entrance photograph. Fit two rows to
// the 3.48 m mat on the raised apron. Lamp pitch and diameter are estimates.
// https://travelafterwork.com/2017/10/02/w-shanghai-the-bund-review/
function doorLights(door: Face, rim: Members, lamp: Members) {
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
    const x = side * 1.964, z = .54 + .62 * i;
    const centre = door(x, ground + .008, z);
    const arc = (j: number, r: number, h: number) => {
      const angle = -j * Math.PI / 6;
      return door(x + r * Math.cos(angle), ground + h, z + r * Math.sin(angle));
    };
    for (let j = 0; j < 12; j++) {
      const a = arc(j, .041, .006), b = arc(j + 1, .041, .006);
      rim.quad(arc(j, .067, -.002), arc(j + 1, .067, -.002), b, a);
      lamp.triangle(centre, a, b);
    }
  }
}

export const wHotelStreet: ShanghaiSite = {
  key: 'wShanghaiEntranceGlass',
  ways: [],
  requires: [442978944],
  build(lots, material) {
    const { g, outline, finish, group } = block('W Shanghai arrival glasswork', [-676.2, 274.8], lots, material);
    const rose = new Members(g, finish('Rose glass', 0xf92342, .16, .137, 1.72));
    const garnet = new Members(g, finish('Garnet glass', 0xc60f32, .19, .154, 1.28));
    const bevel = new Members(g, finish('Polished returns', 0xff6171, .29, .183, 1.46));
    const bronze = new Members(g, finish('Inset bronze', 0x86603e, .51, .27, .09));
    const lamp = new Members(g, finish('Opal lenses', 0xffe4b3, .05, .33, 1.76));
    const ring = crescent(outline(442978944));
    crystals(rose, garnet, bevel);
    doorLights(front(ring[41], ring[43]), bronze, lamp);
    for (const batch of [rose, garnet, bevel, bronze, lamp]) batch.flush();
    return group();
  },
};
