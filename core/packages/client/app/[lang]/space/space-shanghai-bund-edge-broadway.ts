import type { Mesh } from 'three';
import { broadwayCladding, broadwayHeading } from './space-bund-broadway-cladding';
import { backset, elbow, sides, storey, turretX } from './space-bund-broadway-wall';
import { block, localFace, panel, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Hongkou records patterned Taishan brick spandrels. The exact bond is
// not resolved in the river views. Approximate the small geometric panels
// with two stretcher lengths across and six 71 mm courses in height.
// https://www.shhk.gov.cn/zjhk/001003/001003002/20140602/3d312042-56de-4e7b-bd93-fe1e1647f4a7.html
// https://ghzyj.sh.gov.cn/gzdt/20240517/cbd52398e2ba44379a76ba12e813e8dc.html
export const broadwayEdge: ShanghaiSite = {
  key: 'broadwayEdge',
  ways: [],
  requires: [488961017, 744512992],
  build(lots, material) {
    const { g, finish, group } = block('Broadway Mansions river corner spandrels', [-1295.1, 787.9], lots, material);
    const terra = new Members(g, broadwayCladding(finish('fired headers', 0x957254, .05, .78, .038)));
    const buff = new Members(g, broadwayCladding(finish('buff tile facets', 0xc6a581, .05, .73, .042)));
    const trim = broadwayCladding(finish('splayed bed courses', 0xbca17b, .075, .68, .086), 'stone');

    function spandrel(f: Face, x: number, base: number, count: number) {
      const pitch = .474, y = base + .355, width = pitch * count;
      // Stay below the return under the existing sill, clear of both
      // projecting pilasters. Seat each course in the original brick plane.
      for (const dir of sides) {
        panel(g, f, [width + .062, .068, .076], [x, y + dir * .245, .029], trim);
      }
      for (let i = 0; i < count; i++) {
        const u = x + (i - (count - 1) / 2) * pitch;
        const point = (a: number, b: number, z: number) => f(u + a, y + b, z);
        const diamond = (a: number, b: number, z: number): Vec3[] => [
          point(-a, 0, z), point(0, -b, z), point(a, 0, z), point(0, b, z),
        ];
        const root = diamond(.229, .213, -.007);
        const edge = diamond(.205, .188, .041);
        const heart = diamond(.095, .083, .032);
        const peak = point(0, 0, .065);
        for (let k = 0; k < 4; k++) {
          const j = (k + 1) % 4;
          terra.quad(root[k], root[j], edge[j], edge[k]);
          buff.quad(edge[k], edge[j], heart[j], heart[k]);
          terra.triangle(heart[k], heart[j], peak);
        }
      }
    }

    // Both chamfers on North Suzhou Road. Keep the same fixed elbow as
    // the four setback stages in space-bund-broadway.ts.
    const mid = (turretX - elbow) / 2;
    for (const east of sides) {
      for (const [first, last, run] of [[2, 10, 6.93], [11, 12, 5.15], [13, 14, 3.37], [15, 16, 1.59]]) {
        const wall = localFace(east * (elbow + run + mid), backset + run - mid, -east * Math.PI / 4);
        for (let floor = first; floor <= last; floor++) {
          const base = storey(floor - 1);
          spandrel(wall, 0, base, 2);
          for (const sign of sides) spandrel(wall, sign * 3.83, base, 4);
        }
      }
    }
    terra.flush();
    buff.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(-broadwayHeading);
    return result;
  },
};
