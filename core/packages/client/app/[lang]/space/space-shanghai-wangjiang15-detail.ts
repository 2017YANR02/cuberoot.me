import { ShapeUtils, Vector2 } from 'three';
import { between, block, length, localFace, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { deck, drop } from './space-shanghai-wangjiang-three-kit';
import type { Vec3 } from './space-state';

// Atelier Z+, station 15. The frontal photograph and aerial show separate
// flags in the turf, a dogleg to the right and staked bamboo behind.
// https://www.gooood.cn/river-view-service-stations-east-bund-pudong-shanghai-china-atelier-z.htm
// https://oss.gooood.cn/uploads/2018/12/35-rever-view-service-station_atelier-z-960x640.jpg
// https://oss.gooood.cn/uploads/2018/12/17-rever-view-service-station_atelier-z-960x540.jpg
// Heights, planting and the turns in the approach are estimates. bankAC01
// owns the roof, glass, platform and three wooden steps on way 865188860.
const way = 865188860;
const anchor: Point = [-3350.35, 8632.55];

export const wangjiang15Details: ShanghaiSite = {
  key: 'wangjiang15Details',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Wangjiang 15 forecourt', anchor, lots, material);
    const [a, b, c, d] = outline(way);
    if (Math.abs(length(a, d) - 16.7) > .12 || Math.abs(length(a, b) - 11.51) > .12 ||
        Math.hypot(...between(a, c, .5)) > .08 || a[0] > 0 || d[1] < 0)
      throw new Error('Recheck the orientation of the Wangjiang 15 forecourt');
    const at = localFace(0, 0, Math.atan2(d[1] - a[1], d[0] - a[0]));
    const lawn = new Members(g, bedding(finish('Mown meadow', 0x829e48, .012, .93, .051)));
    const stone = new Members(g, exteriorFinish(finish('Broomed concrete', 0xc8c8bd, .025, .861, .061), 'tarmac'));
    const white = new Members(g, finish('Ivory enamel', 0xeeeae0, .071, .593, .173));
    const cane = new Members(g, finish('Bamboo culms', 0x9e956f, .021, .854, .041));
    const leaves = new Members(g, plantMaterial(finish('Bamboo sprays', 0xe1eac5, .005, .921, .023)));

    // Inland edge of the existing 2 m path (OSM 441860473) in this frame.
    // The short middle segment ends at the junction with footway 1038601340.
    const kerb = (x: number) => x < -4.48 ? 9.85545 - .015533 * x
      : x < -1.7 ? 10.014775 + .02007 * x : 10.052924 + .042501 * x;
    function side(m: Members, p: Vec3, q: Vec3, base: number) {
      m.quad(p, [p[0], base, p[2]], [q[0], base, q[2]], q);
    }

    // Eight separate slabs. The uppermost follows the last wooden nosing
    // at Z = 7.0495. The low end follows the slight bend of the cycle path.
    const lane = (x: number, t: number) => at(x, .0225 - .0125 * t, 7.05 + t * (kerb(x) - 7.05));
    for (let i = 0; i < 8; i++) {
      const start = (i + .179) / 8, end = (i + 1) / 8;
      const tile = [lane(-2.157, start), lane(-2.157, end)];
      if (i === 7) tile.push(lane(-1.7, end));
      tile.push(lane(-.387, end), lane(-.387, start));
      for (let j = 2; j < tile.length; j++) stone.triangle(tile[0], tile[j - 1], tile[j]);
      for (let j = 0; j < tile.length; j++) {
        // At the last edge the turf already closes everything below the lip.
        const base = i === 7 && (j === 1 || j === 2) ? -.027 : -.107;
        side(stone, tile[j], tile[(j + 1) % tile.length], base);
      }
    }

    // Share the cross-sections at both turns. Keep the whole 1.54 m
    // landing outside the end of the long bench on the glass return.
    const slope = [
      [at(6.18, .01, kerb(6.18)), at(7.72, .01, kerb(7.72))],
      [at(6.18, .1, 8.36), at(7.72, .1, 9.04)],
      [at(8.41, .308, 6.22), at(9.95, .308, 6.9)],
      [at(8.41, deck, 5.75), at(9.95, deck, 5.75)],
    ];
    for (let i = 1; i < slope.length; i++) {
      const [l, r] = slope[i - 1], [u, v] = slope[i];
      stone.quad(u, l, r, v);
      side(stone, u, l, -.216);
      side(stone, r, v, -.216);
    }
    side(stone, slope[0][0], slope[0][1], -.18);
    // AC01's finished planks stop 10 mm short of its structural edge.
    const inner = at(8.228, deck, 4.21), outer = at(9.95, deck, 4.21), corner = at(8.228, deck, 5.75);
    stone.quad(at(8.218, deck, 4.21), at(8.218, deck, 5.75), slope[3][1], outer);
    side(stone, corner, slope[3][0], -.216);
    side(stone, slope[3][1], outer, -.216);
    side(stone, outer, inner, -.216);

    // Run the turf up to the sloping kerbs, leaving only a narrow lip.
    // The plinth and landing have no extra lawn triangles below them.
    function turf(...points: Vec3[]) {
      const plan = points.map(([x, , z]) => new Vector2(x, z));
      for (const [i, j, k] of ShapeUtils.triangulateShape(plan, []))
        lawn.triangle(points[k], points[j], points[i]);
    }
    const nw = at(-7.73, -.026, -5.03), sw = at(-7.73, -.013, 5.03);
    const se = at(7.73, -.013, 5.03), ne = at(7.73, -.026, -5.03);
    const left = slope.map(pair => drop(pair[0], .047));
    const right = slope.map(pair => drop(pair[1], .047));
    const boundary = [at(13.28, -.077, -7.21), at(10.94, -.061, -8.93),
      at(-11.9, -.063, -8.94), at(-13.17, -.074, -3.08), at(-13.09, -.058, 4.28),
      at(-12.26, -.041, kerb(-12.26)), at(-4.48, -.032, kerb(-4.48)),
      at(-2.157, -.027, kerb(-2.157)), at(-1.7, -.027, kerb(-1.7)),
      at(-.387, -.027, kerb(-.387)), left[0]];
    const turn = at(5.37, -.016, 6.104), joint = drop(corner, .143);
    turf(...boundary, turn, se, sw, nw, ne);
    turf(turn, ...left, joint, se);
    for (let i = 1; i < boundary.length; i++)
      side(lawn, boundary[i - 1], boundary[i], -.417);
    // Follow bankAH08's oblique meadow strip at world Z = 8645.25.
    const lip = at(8.08, -.044, kerb(8.08)), toe = at(8.4384, -.147, 10.1709);
    const east = at(13.17, -.18277, 3.2245);
    turf(right[0], lip, toe, east, boundary[0], ne, se, joint,
      drop(inner, .269), drop(outer, .047), right[3], right[2], right[1]);
    side(lawn, right[0], lip, -.417);
    side(lawn, lip, toe, -.417);
    side(lawn, east, boundary[0], -.417);

    // The cycle markings stop at the crossing. Leave both red jogging
    // surfaces and the footway junction to the neighbouring reaches.
    for (let i = -14; i <= 15; i++) {
      const x = .811 * i;
      if (Math.abs(x + 1.73) < 1.25) continue;
      const dash = (u: number, v: number) => at(u, .021, kerb(u) + 1 + v);
      white.quad(dash(x - .081, -.029), dash(x - .081, .029), dash(x + .081, .029), dash(x + .081, -.029));
    }

    // The small information decal sits on the last pane, below the
    // rising eave. Only the printed strokes obscure the view through it.
    const sign = (x: number, y: number) => at(5.568 + x, deck + 3.03 + y, 3.833);
    for (let i = 0; i < 24; i++) {
      const rim = (k: number, r: number) => sign(r * Math.cos(k * Math.PI / 12), r * Math.sin(k * Math.PI / 12));
      white.quad(rim(i, .237), rim(i + 1, .237), rim(i + 1, .214), rim(i, .214));
    }
    white.quad(sign(-.077, -.133), sign(-.017, -.133), sign(.046, .037), sign(-.014, .037));
    for (let i = 0; i < 8; i++) {
      const dot = (k: number) => sign(.044 + .036 * Math.cos(k * Math.PI / 4), .108 + .036 * Math.sin(k * Math.PI / 4));
      white.triangle(sign(.044, .108), dot(i), dot(i + 1));
    }

    // The exposed culms are braced low. Leave a gap behind the covered
    // passage and keep the higher growth on the toilet side of the roof.
    function bamboo(p: Point, q: Point, count: number, height: number) {
      const span = length(p, q), dx = (q[0] - p[0]) / span, dz = (q[1] - p[1]) / span;
      const row = (u: number, y: number, d: number) => at(p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d);
      cane.strut(row(0, .949, .106), row(span, .949, .106), .071, 5);
      const pairs = Math.ceil(span / 2.72);
      for (let k = 0; k < pairs; k++) {
        const u = span * (k + .5) / pairs;
        for (const s of [-1, 1])
          cane.strut(row(u + s * .497, -.102, .114), row(u - s * .064, 1.082, .114), .061, 3);
      }
      for (let i = 0; i < count; i++) {
        const seed = p[0] + p[1] + 2.4 * i;
        const u = span * (i + .5 + .242 * Math.sin(seed)) / count;
        const top = height * (.853 + .149 * Math.cos(seed * 1.278));
        const lean = .571 * Math.sin(seed * 1.64), sway = .4 * Math.cos(seed);
        const stem = (t: number) => row(u + lean * t, top * t, sway * t);
        cane.strut(stem(-.056), stem(.969), .048, 3);
        if (i % 3 !== 1)
          cane.strut(row(u - .18, -.19, -.108), row(u + .22 - sway, top * .755, -.11 + lean), .032, 3);
        // Use the existing east-bank leaf atlas. Narrow the sprays and
        // turn each pair away from the one below to keep gaps in the row.
        for (let j = 0; j < 4; j++) {
          const t = .358 + j * .164 + .044 * Math.sin(seed + j);
          const angle = seed + j * 2.51, x = Math.cos(angle), z = Math.sin(angle);
          const reach = (.697 - j * .132) * (.93 + .12 * Math.sin(angle * 3.5));
          const rise = top * (.238 - .012 * j + .031 * Math.cos(angle));
          const width = .198 + .028 * Math.sin(2.15 * angle);
          const spray = (w: number, v: number) =>
            row(u + lean * t + reach * v * x - width * w * z, top * t + rise * v,
              sway * t + reach * v * z + width * w * x);
          leaves.quad(spray(-1, 0), spray(-1, 1), spray(1, 1), spray(1, 0), .002, .995, .445, .005);
        }
      }
    }
    bamboo([-11.44, 4.24], [-11.72, -7.42], 17, 6.04);
    bamboo([-11.72, -7.42], [-2.81, -7.64], 12, 5.47);
    bamboo([.43, -7.64], [11.67, -7.26], 14, 4.86);
    bamboo([11.67, -7.26], [11.85, -2.11], 7, 4.3);

    for (const batch of [lawn, stone, white, cane, leaves]) batch.flush();
    return group();
  },
};
