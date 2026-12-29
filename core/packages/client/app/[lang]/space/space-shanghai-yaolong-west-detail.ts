import { block, front, length, localFace, planPoint, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { houtanCrown } from './space-shanghai-houtan-crown';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { inset, up } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';
import { fold, solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// The smaller brick block stands west of No. 16. The pale yard on its
// west, raised north roof and planting at the east end are visible here:
// https://www.openstreetmap.org/way/700036314
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107158/219519
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/39465919/imgs/mobile_r.jpg
// Paths and planting are estimated within the space between bankAC07's
// existing doors, service lanes 751865025 and 700036313 and the next lot.
const way = 700036314;
const anchor: Point = [-3334.825, 8490.4];

function laneEdge(f: Face, road: ShanghaiRoad, i: number) {
  const p = planPoint(f, 0), q = planPoint(f, 1);
  const [a, b] = [road.points[i], road.points[i + 1]];
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const signed = ([x, z]: Point) =>
    ((x + anchor[0] - a[0]) * dz - (z + anchor[1] - a[1]) * dx) / Math.hypot(dx, dz);
  const d = signed(p), slope = signed(q) - d;
  const normal = signed(planPoint(f, 0, 1)) - d;
  if (!(Math.abs(normal) > .98 && d * normal < 0))
    throw new Error('Recheck the access lanes west of 16 Yaolong Road');
  return (u: number) => (Math.sign(d) * road.width / 2 - d - slope * u) / normal;
}

export const yaolongWestDetails: ShanghaiSite = {
  key: 'yaolongWestDetails',
  ways: [],
  requires: [way],
  build(lots, material, _font, roads) {
    const { g, group, outline, finish } = block('Yaolong west court', anchor, lots, material);
    const lot = outline(way);
    const [nw, sw, se, ne] = lot;
    if (lot.length !== 4 || Math.abs(length(sw, se) - 27.797) > .066 || Math.abs(ne[1] + 9.3) > .062)
      throw new Error('Recheck the west courtyard at Yaolong Road');
    const yaw = Math.atan2(se[1] - sw[1] + ne[1] - nw[1], se[0] - sw[0] + ne[0] - nw[0]);
    const span = Math.min(length(sw, se), length(nw, ne)) - .54;
    const depth = Math.min(length(nw, sw), length(ne, se)) - .77;
    const axis = localFace(0, 0, yaw);
    const south: Face = (u, y, d = 0) => axis(u, y, depth / 2 + d);
    const north: Face = (u, y, d = 0) => axis(-u, y, -depth / 2 - d);
    const pavers = new Members(g, exteriorFinish(finish('Yard pavers', 0xaaa79d, .021, .751, .047), 'terrace'));
    const shade = new Members(g, finish('Graphite', 0x373f3e, .173, .67, .032));
    const zinc = new Members(g, finish('Zinc trim', 0xadb5b4, .473, .401, .074));
    const lawn = new Members(g, bedding(finish('Bank grass', 0x708847, .014, .87, .034)));
    const branches = new Members(g, plantMaterial(finish('Courtyard foliage', 0xb6d796, .013, .912, .021)));

    // bankAC07 squares up the walls, but its plinth follows the surveyed
    // trapezoid. Offset that perimeter and share the four mitres exactly.
    const ring = [ne, se, sw, nw], outer = inset(ring, -1.168);
    const ground = -.19, rim = -.123, curb = .01;
    const uv = ([x, , z]: Vec3): Point => [x * Math.cos(yaw) + z * Math.sin(yaw), z * Math.cos(yaw) - x * Math.sin(yaw)];
    function surface(m: Members, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      m.triangle(a, b, c, ...uv(a), ...uv(b), ...uv(c));
      m.triangle(a, c, d, ...uv(a), ...uv(c), ...uv(d));
    }
    const shoulder = (a: Vec3, b: Vec3, m = pavers) =>
      m.quad(a, [a[0], -.43, a[2]], [b[0], -.43, b[2]], b);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      surface(pavers, up(ring[i], ground), up(ring[j], ground), up(outer[j], rim), up(outer[i], rim));
    }

    const frontLane = roads.find(r => r.id === 751865025);
    const rearLane = roads.find(r => r.id === 700036313);
    const walk = front(outer[1], outer[2]), half = length(outer[1], outer[2]) / 2;
    const road = frontLane && laneEdge(walk, frontLane, 0);
    if (road) {
      // Keep the four openings visible over the two narrow grass strips.
      // The central opening is offset to the west, directly under the eave.
      const stations = [-half, -12.435, -4.159, 1.354, 12.127, half];
      for (let i = 1; i < stations.length; i++) {
        const a = stations[i - 1], b = stations[i], mat = i === 2 || i === 4 ? lawn : pavers;
        const left = walk(a, rim), right = walk(b, rim);
        const l = walk(a, curb, road(a)), r = walk(b, curb, road(b));
        surface(mat, left, l, r, right);
      }
    } else shoulder(up(outer[2], rim), up(outer[1], rim));

    const back = front(outer[3], outer[0]);
    if (rearLane) {
      const road = laneEdge(back, rearLane, 1);
      const a = back(-1.497, rim), b = back(-1.61, curb, road(-1.61));
      const c = back(1.61, curb, road(1.61)), d = back(1.497, rim);
      surface(pavers, a, b, c, d);
      shoulder(up(outer[0], rim), a);
      shoulder(a, b);
      shoulder(c, d);
      shoulder(d, up(outer[3], rim));
    } else shoulder(up(outer[0], rim), up(outer[3], rim));

    // On the west a short fall into the existing level yard. On the east
    // two small crowns sit in the planted interval before the next block.
    const yard = front(outer[2], outer[3]), westHalf = length(outer[2], outer[3]) / 2;
    const l = yard(-westHalf, rim), r = yard(westHalf, rim);
    const a = yard(-westHalf, -.344, 3.41), b = yard(westHalf, -.344, 3.41);
    surface(pavers, l, a, b, r);
    shoulder(l, a);
    shoulder(a, b);
    const garden = front(outer[0], outer[1]), eastHalf = length(outer[0], outer[1]) / 2;
    const p = garden(-eastHalf, rim), q = garden(-6.19, -.241, 4.973);
    const s = garden(6.67, -.241, 4.973), t = garden(eastHalf, rim);
    surface(lawn, p, q, s, t);
    shoulder(q, s, lawn);
    shoulder(s, t, lawn);
    if (road) {
      // Splay the corners into the lane. The west yard and east lawn
      // each meet the pavement without a vertical notch at the turn.
      const left = walk(-half, curb, road(-half)), right = walk(half, curb, road(half));
      pavers.triangle(b, left, r, ...uv(b), ...uv(left), ...uv(r));
      lawn.triangle(p, right, q, ...uv(p), ...uv(right), ...uv(q));
      shoulder(b, left);
      shoulder(right, q, lawn);
    } else {
      shoulder(b, r);
      shoulder(p, q, lawn);
    }
    for (const [x, d, top, radius, seed] of [[-3.291, 2.338, 5.179, 1.753, 7], [2.051, 2.529, 6.345, 1.927, 2]]) {
      const base = rim - .118 * d / 4.973 - .021;
      houtanCrown(shade, branches, garden, [x, base, d], top, radius, seed);
    }

    // Terminate the four existing rainwater pipes at the paving. The
    // discharge shoes and grates sit below the original first wall clip.
    for (const sign of [-1, 1]) {
      const end: Face = (x, y, d = 0) => axis(sign * (span / 2 + d), y, -sign * x);
      for (const u of [-5.959, 5.959]) {
        solid(shade, end, [u, -.144, .086], [.167, .127, .167]);
        zinc.strut(end(u, -.028, .086), end(u, -.119, .393), .098, 6);
        solid(shade, end, [u, -.173, .501], [.358, .066, .479]);
        for (let j = -2; j <= 2; j++)
          zinc.strut(end(u + j * .061, -.137, .292), end(u + j * .061, -.137, .711), .023);
      }
    }

    // A folded drip edge on the shallow door canopy, inset foot grilles
    // at the two thresholds, and narrow returns under the deep windows.
    fold(zinc, south, -4.256, 1.168, [[2.934, .211], [2.934, .315], [3.111, .315], [3.129, .198]]);
    for (const u of [-3.692, .608]) {
      solid(shade, south, [u, 3.579, .008], [.132, .206, .13]);
      solid(shade, south, [u, 3.092, .142], [.176, .091, .197]);
    }
    for (const [face, x, width] of [[south, -1.544, 3.642], [north, 0, 1.872]] as const) {
      solid(shade, face, [x, -.173, -.477], [width, .025, .714]);
      for (let i = 0; i < 6; i++)
        zinc.strut(face(x - width / 2, -.156, -.764 + .115 * i), face(x + width / 2, -.156, -.764 + .115 * i), .018);
    }
    for (const [u, w] of [[-7.231, 3.48], [-1.544, 4.732], [4.456, 4.62], [10.22, 3.318]])
      for (const y of [4.12, 7.295])
        fold(zinc, south, u - w / 2 - .071, u + w / 2 + .071, [[y - .153, .075],
          [y - .153, .149], [y - .016, .149], [y - .014, .112]]);

    // Close the lower edge of the north mono-pitch; leave the vents,
    // raised seams and the pair of roof access covers unobstructed.
    const run = (span - .286) / 2;
    fold(shade, north, -run, run, [[11.084, -.331], [11.084, -.109], [11.24, -.109], [11.245, -.216]]);
    fold(zinc, north, -run, run, [[11.221, -.118], [11.221, -.082], [11.267, -.082], [11.285, -.184]]);

    for (const m of [pavers, shade, zinc, lawn, branches]) m.flush();
    return group();
  },
};
