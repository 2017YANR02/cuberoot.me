import * as THREE from 'three';
import { block, localFace, roundedPlan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// The pair outside the east doors is documented by https://www.yicai.com/news/1917394.html
// and https://www.quanhuaoffice.com/images/pdq/zhengda02.jpg. Scale and stance
// are estimates relative to the cylindrical piers and the 12.2 m door bank.
export const superBrandFinish: ShanghaiSite = {
  key: 'superBrandFinish',
  ways: [],
  requires: [40779113, 520958000, 520958001, 165166873, 165166875, 165166872, 165166863],
  build(lots, material) {
    const { g, outline, finish, group } = block('Super Brand east bronze elephants', [-416.8, 1638.55], lots, material);
    const [l, o, r] = outline(40779113).slice(1, 4);
    const yaw = Math.atan2(r[1] - l[1], r[0] - l[0]);
    const entrance = localFace(...o, yaw);
    const bronze = finish('cast bronze', 0x885c40, .54, .41, .22);
    const worn = finish('worn relief', 0xad7648, .53, .34, .275);
    const polished = finish('rubbed bronze', 0xd39c58, .59, .29, .32);
    const dark = finish('black stone and eyes', 0x393437, .25, .34, .12);
    for (const side of [-1, 1]) {
      // Keep the rear corners inside the bronze piers and the front edge
      // behind the first riser of the Pearl Ring stairs.
      const [x, , z] = entrance(side * 5.03, 0, 2.325);
      // Bed the low plinth into the existing 21 mm apron, outside the door swing.
      const plinth = roundedPlan(localFace(x, z, yaw), .695, .78, 5, 20);
      g.extrude({ points: plinth }, .009, .125, dark);
      const angle = yaw + side * .79;
      const at = localFace(x, z, angle);
      const ball = (p: Vec3, size: Vec3, n: number, m = bronze, turn = 0) => {
        const shape = new THREE.SphereGeometry(1, n, Math.ceil(n / 2) + 1);
        g.add(shape.scale(...size).rotateY(turn - angle), m, at(...p));
      };
      const taper = (path: Vec3[], count: number, start: number, end: number, m = bronze) => {
        const line = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...at(...p))));
        const tube = new THREE.TubeGeometry(line, count, 1, 8, false);
        const pos = tube.attributes.position;
        for (let i = 0; i <= count; i++) {
          const t = i / count, centre = line.getPointAt(t);
          const radius = end + (start - end) * (1 - t) ** 1.65;
          for (let j = 0; j <= 8; j++) {
            const k = i * 9 + j;
            const p = new THREE.Vector3().fromBufferAttribute(pos, k).lerp(centre, 1 - radius);
            pos.setXYZ(k, p.x, p.y, p.z);
          }
        }
        tube.computeVertexNormals();
        g.add(tube, m);
      };

      ball([0, .94, -.091], [.413, .502, .678], 14);
      ball([0, 1.12, .452], [.322, .395, .365], 12);
      for (const s of [-1, 1]) {
        for (const fore of [-1, 1]) {
          const depth = fore * .374 - .067 + s * side * .035;
          const leg = [[.165, .121], [.17, .189], [.134, .292], [.141, .465], [.159, .731]];
          g.add(new THREE.LatheGeometry(leg.map(([r, h]) => new THREE.Vector2(r, h)), 9),
            bronze, at(s * .194, 0, depth));
          ball([s * .19, .761, depth], [.192, .322, .223], 8);
          for (const dx of [-.049, .049]) {
            const nail = new THREE.IcosahedronGeometry(1, 0).scale(.042, .031, .025);
            g.add(nail.rotateY(-angle), worn, at(s * .194 + dx, .171, depth + .157));
          }
        }
        ball([s * .333, 1.098, .39], [.109, .304, .248], 10, bronze, s * .674);
        ball([s * .409, 1.113, .392], [.055, .216, .162], 6, worn, s * .674);
        ball([s * .106, 1.393, .511], [.153, .151, .21], 8);
        ball([s * .219, 1.178, .714], [.033, .026, .034], 6, dark);
        taper([[s * .14, .984, .692], [s * .18, .875, .849], [s * .21, .92, 1.012]], 5, .054, .006, polished);
        ball([s * .21, .92, 1.012], [.009, .009, .009], 4, polished);
      }
      const tip: Vec3 = [-side * .165, .729, 1.175];
      taper([[0, 1.227, .718], [0, .92, .809], [0, .59, .839], [-side * .041, .427, .972],
        [-side * .138, .521, 1.166], tip], 15, .168, .052);
      ball(tip, [.053, .046, .054], 6, polished);
      taper([[0, 1.063, -.727], [side * .056, .827, -.786], [side * .081, .52, -.708]], 5, .035, .018);
      ball([side * .081, .508, -.708], [.041, .082, .04], 6);
    }
    return group();
  },
};
