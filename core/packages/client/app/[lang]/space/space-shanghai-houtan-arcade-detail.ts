import { between, block, length, localFace, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { houtanCrown } from './space-shanghai-houtan-crown';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { fold, solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// The west arcade, recessed plant terrace and blue end bays belong to
// the narrowest of the three wings behind River View Station 15.
// https://www.openstreetmap.org/way/865188851
// https://www.gooood.cn/river-view-service-stations-east-bund-pudong-shanghai-china-atelier-z.htm
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_l.jpg
// The south panorama shows several narrow crowns reaching the glass
// ribbon. Paving levels, planting intervals and sheet profiles are estimates.
const way = 865188851;

// Short, upward sprays around a continuous leader. All use the same
// cutout as the broad crown on the other side of the court.
function upright(bark: Members, leaves: Members, at: Face, x: number, z: number, h: number, seed: number) {
  const root = at(x, 0, z), top = at(x + .172 * Math.cos(seed), h, z + .22 * Math.sin(seed));
  const axis = (t: number): Vec3 => [root[0] + t * (top[0] - root[0]), t * h, root[2] + t * (top[2] - root[2])];
  bark.strut(root, axis(.43), .199, 5);
  bark.strut(axis(.425), axis(.974), .087);
  for (let i = 0; i < 14; i++) {
    const t = i / 13, a = seed + i * 2.4 + .167 * Math.cos(i * 1.27 + seed);
    const base = axis(.27 + .579 * t);
    const radius = (.426 + .315 * Math.sin(.491 + 3.584 * t)) * (1 + .139 * Math.sin(i + seed));
    const fork: Vec3 = [base[0] + radius * Math.cos(a), base[1] + .417 + .164 * Math.sin(a),
      base[2] + radius * Math.sin(a)];
    bark.strut(base, fork, .053 - t * .027, 3);
    for (let j = 0; j < 5; j++) {
      const dir = a + j * 2.4, c = Math.cos(dir), s = Math.sin(dir);
      const centre = j < 2 ? base : fork;
      const height = .862 + .624 * Math.cos(1.93 * j - .8 + a);
      const lift = j < 2 ? 1.693 + .315 * Math.sin(a) : height;
      const tilt = Math.cos(i * 2.413 + j * 1.72);
      const width = .302 + .55 * radius;
      const run = (.516 + .756 * radius) * (1 - .217 * lift);
      const tip = (w: number, d: number): Vec3 => [
        centre[0] + c * run * d - s * w * width,
        centre[1] + lift * d + w * width * tilt * .684,
        centre[2] + s * run * d + c * w * width,
      ];
      leaves.quad(tip(-1, -.142), tip(-1, 1), tip(1, 1), tip(1, -.142), .002, .995, .445, .005);
    }
  }
}

export const houtanArcadeDetails: ShanghaiSite = {
  key: 'houtanArcadeDetails',
  ways: [],
  requires: [way],
  build(lots, material, _font, roads) {
    const [a, b, c] = lots.get('way/' + way)!.points;
    const anchor = between(a, c, .5);
    const { g, group, finish } = block('Houtan colonnade court', anchor, lots, material);
    g.group.position.y = -1;
    const L = length(a, b) / 2 - .417, D = length(b, c) / 2 - .466;
    if (Math.abs(L - 17.092) > .036 || Math.abs(D - 3.948) > .036 || b[1] < a[1])
      throw new Error('Recheck the Houtan west wing and service alley');
    const bearing = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const at = localFace(0, 0, bearing);
    const court = new Members(g, exteriorFinish(finish('Apron paving', 0xa8a69d, .028, .787, .039), 'terrace'));
    const metal = new Members(g, finish('Folded zinc', 0xb0b4ad, .316, .536, .065));
    const dark = new Members(g, finish('Dark trim', 0x333f42, .202, .651, .026));
    const grass = new Members(g, bedding(finish('Green verge', 0x6d864d, .018, .892, .041)));
    const sprays = new Members(g, plantMaterial(finish('Crown tips', 0xafd193, .018, .934, .021)));

    // Ground plan in bankAC09 axes, positive x south and positive z west.
    // The two adjacent wings are not quite parallel. The service strip
    // tracks AC10's west plinth, narrowing by 14 cm along its length.
    const end = L + .21, base = D + .18, rim = 19.68, edge = 7.13;
    const tilt = .003595;
    const alley = (x: number) => -6.364 + tilt * x;
    const floor = .1845, path = .246, toe = .026, lawn = 11.093;
    const map = ([x, y, z]: Vec3) => at(x, y, z);
    function surface(m: Members, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      const uv = (p: Vec3): Point => [p[0], p[2]];
      m.triangle(map(a), map(b), map(c), ...uv(a), ...uv(b), ...uv(c));
      m.triangle(map(a), map(c), map(d), ...uv(a), ...uv(c), ...uv(d));
    }
    function shoulder(a: Vec3, b: Vec3, m = court) {
      m.quad(map(a), at(a[0], -.12, a[2]), at(b[0], -.12, b[2]), map(b));
    }
    const ne: Vec3 = [-rim, path, alley(-rim)], nw: Vec3 = [-rim, path, edge];
    const se: Vec3 = [rim, path, alley(rim)], sw: Vec3 = [rim, path, edge];
    const p: Vec3 = [-end, floor, -base], q: Vec3 = [-end, floor, base];
    const r: Vec3 = [end, floor, base], s: Vec3 = [end, floor, -base];
    surface(court, ne, nw, q, p);
    surface(court, q, nw, sw, r);
    surface(court, s, r, sw, se);
    surface(court, ne, p, s, se);
    shoulder(se, ne);

    // Intersect the north return with the actual southern road edge.
    const lane = roads.find(r => r.id === 700036319);
    if (lane) {
      const local = ([x, z]: Point): Point => [
        (x - anchor[0]) * Math.cos(bearing) + (z - anchor[1]) * Math.sin(bearing),
        (z - anchor[1]) * Math.cos(bearing) - (x - anchor[0]) * Math.sin(bearing),
      ];
      const [x, z] = local(lane.points[0]), [u, v] = local(lane.points[1]);
      const drift = (u - x) / (v - z);
      const meet = (d: number): Vec3 => [x + drift * (d - z) + lane.width / 2 * Math.hypot(1, drift), .36, d];
      const laneAtZero = meet(0)[0];
      const west = meet(edge), east = meet(alley(laneAtZero) / (1 - tilt * drift));
      if (!(west[0] < -22 && east[0] > -25))
        throw new Error('Recheck the north approach to the Houtan colonnade');
      surface(court, east, west, nw, ne);
      shoulder(ne, east);
      shoulder(west, nw);
    } else shoulder(ne, nw);

    // Keep a clear apron opposite both recessed doors. The middle
    // opening in the verge lines up with the offset southern pair.
    const cuts = [-rim, -10.44, 11.42, rim];
    for (let i = 1; i < cuts.length; i++) {
      const l = cuts[i - 1], r = cuts[i];
      const m = i === 2 ? court : grass;
      const a: Vec3 = [l, toe, lawn], b: Vec3 = [r, toe, lawn];
      surface(m, [l, path, edge], a, b, [r, path, edge]);
      shoulder(a, b, m);
    }
    shoulder(nw, [-rim, toe, lawn], grass);
    const south = 23.612, split = 1.035;
    const start: Vec3 = [rim, path, split], stop: Vec3 = [south, toe, split];
    const tip: Vec3 = [south, toe, alley(south)], corner: Vec3 = [south, toe, lawn];
    surface(court, se, start, stop, tip);
    surface(grass, start, sw, [south, toe, edge], stop);
    surface(grass, sw, [rim, toe, lawn], corner, [south, toe, edge]);
    shoulder([rim, toe, lawn], corner, grass);
    shoulder(corner, stop, grass);
    shoulder(stop, tip);
    shoulder(tip, se);
    houtanCrown(dark, sprays, at, [-14.68, .057, 9.226], 8.416, 2.091, 9);
    for (const [x, z, h, seed] of [[22.788, 2.954, 10.892, 1], [21.381, 6.315, 12.21, 3], [20.238, 9.213, 10.48, 7]])
      upright(dark, sprays, at, x, z, h, seed);

    // The two original slab bottoms are only 0.5 mm apart. Span the
    // exposed soffit with a folded liner, leaving all six old light
    // fittings proud of it. Cross rails terminate at the column heads.
    const reach = D - 3.94, pitch = (L - .519) / 3;
    const ceiling = L + .115;
    fold(metal, at, -ceiling, ceiling, [[5.413, reach - .009], [5.341, reach - .009],
      [5.341, D + .111], [5.41, D + .111]]);
    // The narrow overhang continues above the three solid walls. Join
    // those returns to the main liner, stopping inside the render.
    const back: Face = (u, y, d = 0) => at(-u, y, -D - d);
    fold(metal, back, -ceiling, ceiling, [[5.341, -.004], [5.341, .111], [5.41, .111]]);
    for (const side of [-1, 1]) {
      const end: Face = (u, y, d = 0) => at(side * (L + d), y, -side * u);
      const a = side * (.009 - reach), b = side * (D - .004);
      fold(metal, end, Math.min(a, b), Math.max(a, b), [[5.341, -.007], [5.341, .115], [5.41, .115]]);
    }
    for (const k of [-1, 1])
      solid(metal, at, [k * ceiling, 5.379, (reach + D) / 2 + .047], [.042, .089, D - reach + .145]);
    for (let i = -3; i <= 3; i++) {
      const u = pitch * i;
      solid(dark, at, [u, 5.328, reach + 1.491], [.091, .077, 3.013]);
      solid(metal, at, [u, .476, D - .545], [.868, .055, .88]);
    }
    for (const x of [-.5 * pitch, 1.5 * pitch]) {
      solid(dark, at, [x, .189, reach + .719], [2.557, .039, .815]);
      for (let j = 0; j < 6; j++)
        metal.strut(at(x - 1.218, .211, reach + .392 + .131 * j), at(x + 1.218, .211, reach + .392 + .131 * j), .021);
    }

    // Folded edge at the setback, and clip-on caps over the original
    // dark uprights at the two blue glass corners. Keep the lights and
    // blue glass in the host. No second pane or night-light layer.
    fold(metal, at, -7.904, 7.904, [[6.841, D - .01], [6.841, D + .062],
      [6.964, D + .062], [6.978, D - .32], [6.912, D - .32]]);
    for (const side of [-1, 1]) {
      const face: Face = (u, y, d = 0) => at(side * u, y, side * (D + d));
      for (const k of [-1, 1]) {
        const cut = 10.891, span = L - cut;
        const mid = k * (L + cut) / 2;
        for (let n = 1; n < 5; n++) {
          const u = mid + (n / 5 - .5) * span;
          metal.strut(face(u, 12.812, .131), face(u, 16.002, .131), .037, 4, .051);
        }
        fold(dark, face, mid - span / 2, mid + span / 2, [[15.979, .125],
          [15.979, .197], [16.103, .197], [16.119, .143]]);
      }
    }

    // Follow the offset ridge and each of the two original eaves.
    // Short outlets discharge onto the flat strips above the terrace.
    const radius = D - .881;
    for (const side of [-1, 1]) {
      const eave: Face = (u, y, d = 0) => at(side * u, y, -.735 + side * (radius + d));
      fold(metal, eave, -11.062, 11.062, [[17.756, .059], [17.55, .059],
        [17.55, .273], [17.689, .273], [17.701, .232], [17.633, .232]]);
      for (const u of [-10.426, 10.426]) {
        metal.chain([eave(u, 17.601, .146), eave(u, 17.32, .146), eave(u, 17.193, .085),
          eave(u, 12.903, .085), eave(u, 12.782, .204)], .119, 6);
        for (const y of [13.481, 16.691])
          solid(dark, eave, [u, y, .067], [.149, .072, .179]);
      }
    }
    for (const m of [court, metal, dark, grass, sprays]) m.flush();
    return group();
  },
};
