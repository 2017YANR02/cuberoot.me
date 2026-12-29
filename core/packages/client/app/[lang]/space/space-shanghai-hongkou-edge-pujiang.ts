import { IcosahedronGeometry } from 'three';
import { block, front, length, panel, planPoint } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 1098 Dongdaming Road. The arrival photo shows a paved apron, low
// shrubs and planters by the two drums. Stone coursing, planting heights
// and trough sizes are estimates relative to the 3.14 m diameter doors.
// https://www.quanhuaoffice.com/images/hkq/pujiangguoji02.jpg
// https://www.blissoffice.com.cn/uploads/images/20220126/1643180109694648.jpg
export const pujiangEdge: ShanghaiSite = {
  key: 'pujiangArrivalCourt',
  ways: [],
  requires: [442978951],
  build(lots, material) {
    const ox = 630.17, oz = 18.54;
    const { g, outline, finish, group } = block('Pujiang arrival court', [ox, oz], lots, material);
    const p = outline(442978951);
    const face = front(p[4], p[3]);
    const bay = length(p[3], p[4]) / 5;
    const joint = finish('recessed joints', 0x514d47, .02, .9);
    const stone = finish('flamed granite', 0xb9b6ad, .055, .76);
    const grey = finish('grey granite', 0xafafa8, .056, .76);
    const trim = finish('honed edging', 0x797e7b, .11, .55);
    const rim = finish('pale coping', 0xcdc9bd, .075, .68);
    const deep = finish('evergreen hearts', 0x27452f, .015, .92);
    const green = finish('shrub foliage', 0x476639, .015, .86);
    const shoots = finish('new growth', 0x74884c, .015, .84);

    // Intersect each course with the near edge of service way 1222957369.
    // The road runs from (606.8,57.4) to (729.6,45.9), four metres wide.
    const slope = 11.5 / 122.8;
    const clearance = (x: number, z: number) =>
      (57.4 - z - oz - (x + ox - 606.8) * slope) / Math.hypot(1, slope);
    const d0 = clearance(...planPoint(face, 0));
    const normal = d0 - clearance(...planPoint(face, 0, 1));
    const kerb = (u: number) => (clearance(...planPoint(face, u)) - 2.04) / normal;
    const half = bay * 2.45;
    const slab = (a: number, b: number, start: number, left: number, right: number,
      bottom: number, top: number, mat: typeof stone) => {
      const points = [planPoint(face, a, start), planPoint(face, b, start),
        planPoint(face, b, right), planPoint(face, a, left)];
      g.extrude({ points }, bottom, top - bottom, mat);
    };
    // Carry the door sill down past world Y -1.002. The 10 mm paving
    // reveal above the road keeps the threshold flush without a stair.
    slab(-half, half, -.12, kerb(-half), kerb(half), -.426, .002, joint);
    const pitch = 2 * half / 20, run = .825;
    for (let i = 0; i < 20; i++) {
      const a = i * pitch - half + .012, b = a + pitch - .024;
      const endA = kerb(a) - .015, endB = kerb(b) - .015;
      const rows = Math.floor((Math.min(endA, endB) - .42) / run);
      for (let j = 0; j <= rows; j++) {
        const stop = (j + 1) * run - .01;
        const border = i === 3 || i === 16 || j === 6 || j === rows;
        const m = border ? trim : (i * 7 + j * 3 + i * j) % 11 < 4 ? grey : stone;
        slab(a, b, j * run + .01, j === rows ? endA : stop, j === rows ? endB : stop, -.024, .02, m);
      }
    }

    // A recessed toe and stepped coping frame each planting bed. Keep
    // both door axes clear and set the centre box ahead of the pier.
    const planter = (u: number, d: number, width: number, depth: number, height: number, count: number) => {
      const course = (inset: number, bottom: number, top: number, mat: typeof stone) => {
        const x = width / 2 - inset, z = depth / 2 - inset, c = .123;
        const points = [[-x + c, -z], [x - c, -z], [x, -z + c], [x, z - c],
          [x - c, z], [-x + c, z], [-x, z - c], [-x, -z + c]]
          .map(([du, dd]) => planPoint(face, u + du, d + dd));
        g.extrude({ points }, bottom, top - bottom, mat);
      };
      course(.068, -.061, .116, joint);
      course(.018, .093, height - .07, trim);
      course(0, height - .086, height, rim);
      course(.091, height - .018, height + .009, joint);
      const along = depth > width;
      const step = (Math.max(width, depth) - .34) / count;
      for (let i = 0; i < count; i++) {
        const at = (i - (count - 1) / 2) * step;
        const seed = i * 4.17 + u;
        const cx = u + (along ? 0 : at), cd = d + (along ? at : 0);
        const y = height + .15 + .038 * Math.sin(seed);
        const bush = new IcosahedronGeometry(1, 1).scale(.49, .354, .492);
        g.add(bush, deep, face(cx, y, cd));
        for (let k = 0; k < 12; k++) {
          const phase = seed + k * 2.4;
          const rad = .11 + k * .03;
          const tuft = new IcosahedronGeometry(1).rotateY(phase).scale(.219, .192, .205);
          g.add(tuft, k % 4 ? green : shoots,
            face(cx + Math.cos(phase) * rad, y + .305 - rad * .508, cd + Math.sin(phase) * rad));
        }
      }
    };
    const mid = .159;
    planter(mid, 1.648, 3.62, 1.51, .474, 5);
    for (const sign of [-1, 1]) {
      planter(mid + sign * (bay * 1.5 + .52), 3.73, 1.574, 4.8, .568, 7);
      // Narrow entrance mats stay clear of the moving door leaves.
      const axis = mid + sign * bay;
      panel(g, face, [2.43, .03, 1.436], [axis, .016, 3.896], trim);
      for (let j = 0; j < 17; j++) {
        panel(g, face, [2.34, .014, .054], [axis, .032, 3.256 + j * .08], joint);
      }
    }
    return group();
  },
};
