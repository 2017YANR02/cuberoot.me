import { DoubleSide } from 'three';
import { block, front, localFace, panel, planPoint, scaled, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Dongjiang Sports Park. The glass shopfront and cycle parking are
// documented in the opening report. The stone courses, rack placement
// and low planting are visual estimates fitted to the existing paths.
// https://m.fx361.com/news/2023/0530/21944996.html
const shop = 1120279870;
const paving = .053, underside = -.418;

function parkedBike(f: Face, steel: Members, tyre: Members, paint: Members, amber: Members) {
  const p = (x: number, h: number, d = 0) => f(x, paving + h, d);
  const rear = p(-.506, .351), pedal = p(-.09, .289);
  const seat = p(-.25, .844), head = p(.354, .856);
  for (const x of [-.506, .506]) {
    // Rounded tubular tyres, a dark rim, crossed spokes and through axle.
    const at = (i: number, r: number, d: number) => {
      const a = i * Math.PI / 16;
      return p(x + r * Math.cos(a), .351 + r * Math.sin(a), d);
    };
    const section = [[.302, -.008], [.333, -.013], [.346, -.011], [.352, 0],
      [.346, .011], [.333, .013], [.302, .008], [.302, -.008]];
    for (let i = 0; i < 32; i++) {
      for (let j = 1; j < section.length; j++) {
        const [r, d] = section[j - 1], [s, t] = section[j];
        const batch = j === 1 || j === 6 ? steel : tyre;
        batch.quad(at(i, r, d), at(i + 1, r, d), at(i + 1, s, t), at(i, s, t));
      }
      const sign = i % 2 ? 1 : -1;
      steel.strut(at(i, .306, 0), at(i + sign * 3, .018, sign * .019), .004);
      if (i % 16 === 3) amber.strut(at(i, .244, 0), at(i + 1, .244, 0), .019);
    }
    steel.strut(p(x, .351, -.061), p(x, .351, .061), .042, 8);
  }
  paint.strut(seat, head, .044, 6);
  paint.strut(head, pedal, .066, 6);
  paint.strut(seat, pedal, .048, 6);
  for (const side of [-1, 1]) {
    const hub = p(-.506, .351, side * .047);
    paint.strut(pedal, hub, .024, 5);
    paint.strut(seat, hub, .021, 5);
    paint.strut(head, p(.506, .351, side * .043), .029, 6);
    const end = p(-.09 + side * .128, .289 + side * .105, side * .067);
    steel.strut(p(-.09, .289, side * .067), end, .025);
    tyre.strut(end, p(-.09 + side * .128, .289 + side * .105, side * .158), .048);
    const grip = (x: number, h: number) => p(x, h, side * .206);
    tyre.chain([grip(.477, .978), grip(.576, .967), grip(.609, .903),
      grip(.578, .846), grip(.479, .816)], .031, 6);
  }
  steel.strut(p(-.09, .289, -.081), p(-.09, .289, .081), .051, 8);
  const gear = Array.from({ length: 16 }, (_, i) =>
    p(-.09 + .095 * Math.cos(i * Math.PI / 8), .289 + .095 * Math.sin(i * Math.PI / 8), .049));
  steel.chain(gear, .014, 4, true);
  for (let i = 0; i < 16; i += 4) steel.strut(p(-.09, .289, .049), gear[i], .021);
  tyre.strut(gear[4], p(-.506, .366, .049), .009);
  tyre.strut(gear[12], p(-.506, .336, .049), .009);
  tyre.strut(seat, p(-.296, 1.012), .032, 6);
  tyre.strut(p(-.397, 1.007), p(-.154, 1.012), .053, 6, .105);
  tyre.chain([head, p(.331, .972), p(.477, .978)], .034, 6);
  tyre.strut(p(.477, .978, -.206), p(.477, .978, .206), .035, 6);
  tyre.strut(rear, p(-.705, -.003, .225), .015);
}

export const nanpuApron: ShanghaiSite = {
  key: 'nanpuApron', ways: [], requires: [shop],
  build(lots, material) {
    const { g, group, finish, outline } = block('Nanpu cycle shop forecourt', [462.95, 5054.75], lots, material);
    const plan = outline(shop);
    const f = front(plan[2], plan[1]);
    const batch = (name: string, tint: number, metal = .05, rough = .77, light = .108) =>
      new Members(g, finish(name, tint, metal, rough, light));
    const grout = batch('basalt joints', 0x53565a);
    const ash = batch('silver granite', 0xb9b8ac);
    const warm = batch('sand granite', 0xaea99a);
    const kerb = batch('stone edging', 0x807e76);
    const steel = batch('brushed steel', 0xbcc3c4, .47, .358, .168);
    const tyre = batch('graphite', 0x252b30, .096, .733);
    const paint = batch('oxide red', 0xc54427, .28, .277, .163);
    const amber = batch('amber reflectors', 0xffc477, .15, .361, .55);
    const dark = batch('sedge shadow', 0x4b6241);
    const green = batch('sedge', 0x758649);
    const tip = batch('sedge tips', 0xa0a962);
    for (const leaf of [dark, green, tip]) leaf.material.side = DoubleSide;
    exteriorFinish(steel.material, 'aluminium');
    // Footpath 1120280730 meets a corner rather than the door centre.
    // Flare the landing across both and preserve the NW to SE through path.
    // World road level is -.64 m. Continue foundation faces below the
    // -1.002 m ground as well as the higher park grass and footpath.
    const slab = (points: Plan) => g.extrude({ points: points.map(([x, z]) => planPoint(f, x, z)) },
      underside, .042 - underside, grout.material);
    g.extrude({ points: scaled(plan, 1.008, [12.55, 8.55]) }, underside - .013, .031 - underside + .013, kerb.material);
    const left = -7.8, right = 8.7, landing = 3.78, end = 11.49;
    const back = (x: number) => Math.min(0, .513 * (x + 1.329), -.01558 * (x - 1.329)) - .047;
    slab([[left, back(left)], [-1.329, back(0)], [1.329, back(0)], [right, back(right)],
      [right, landing], [4.14, landing], [4.54, end], [1.31, end], [-1.01, landing], [left, landing]]);
    function course(lo: number, hi: number, a: number, b: number, c: number, d: number, n: number, j: number) {
      const v = (i: number, dx: number, y: number, far: boolean) => {
        const u = far ? c + (d - c) * i / n : a + (b - a) * i / n;
        return f(u + dx, y, far ? hi - .005 : lo + .005);
      };
      for (let i = 0; i < n; i++) {
        const mat = i === 0 || i === n - 1 ? kerb : (i * 13 + j * 7) % 5 < 2 ? warm : ash;
        const ring = (h: number) => [v(i, .005, h, false), v(i, .005, h, true),
          v(i + 1, -.005, h, true), v(i + 1, -.005, h, false)];
        const cap = ring(paving), foot = ring(.04);
        mat.quad(cap[0], cap[1], cap[2], cap[3]);
        for (let k = 0; k < 4; k++) {
          const u = (k + 1) % 4;
          mat.quad(foot[k], foot[u], cap[u], cap[k]);
        }
      }
    }
    for (let j = 0; j < 7; j++) course(j * .54, (j + 1) * .54, left, right, left, right, 18, j);
    const section = (t: number) => [-1.01 + 2.32 * t, 4.14 + .4 * t, landing + (end - landing) * t];
    for (let j = 0; j < 14; j++) {
      const [a, b, z] = section(j / 14), [c, d, next] = section((j + 1) / 14);
      course(z, next, a, b, c, d, 5, j);
    }
    // Flush drain and recessed ribbed mat. No gate, rack or lip crosses
    // the camera's approach line between [451.7,5053.8] and the glass.
    const plate = (m: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m.material);
    plate(steel, 0, .065, .197, 2.628, .043, .279);
    plate(tyre, 0, .059, .873, 2.576, .023, 1.082);
    for (let i = 0; i < 27; i++) plate(grout, 0, .071, .364 + .0396 * i, 2.537, .011, .018);
    plate(grout, 0, .057, 1.532, 3.462, .018, .161);
    for (let i = -34; i <= 34; i++) plate(steel, .05 * i, .067, 1.532, .018, .011, .139);
    for (const side of [-1, 1]) {
      plate(steel, side * .658, .235, .081, 1.244, .086, .029);
      plate(steel, side * .657, 3.351, .091, 1.242, .087, .056);
      plate(tyre, side * 1.186, 3.302, .109, .198, .062, .122);
      for (const h of [.44, 1.91, 3.134]) plate(steel, side * 1.251, h, .083, .084, .17, .051);
      for (const h of [.857, 1.791]) plate(steel, side * .152, h, .092, .086, .084, .078);
    }
    // The door's two returns meet the existing mullions, leaving the
    // handles and their standoffs in front of the narrow shadow grooves.
    plate(steel, 0, 3.561, .118, 2.841, .085, .346);
    plate(amber, 0, 3.516, .201, 2.598, .021, .059);
    for (const x of [-6.45, -5.19, -3.93]) {
      const p = (z: number, y: number) => f(x, y, z);
      steel.chain([p(1.24, .061), p(1.24, .746), p(1.269, .819), p(1.337, .849),
        p(2.163, .849), p(2.231, .819), p(2.26, .746), p(2.26, .061)], .061, 8);
      for (const z of [1.24, 2.26]) {
        plate(steel, x, .063, z, .157, .031, .162);
        for (const s of [-1, 1]) plate(tyre, x + s * .048, .081, z, .018, .013, .018);
      }
    }
    const [x, , z] = f(-3.001, 0, 1.525);
    parkedBike(localFace(x, z, Math.atan2(plan[2][1] - plan[1][1], plan[2][0] - plan[1][0]) - .273),
      steel, tyre, paint, amber);
    // Short edge beds stop before the approach flares. Vary the phase
    // per clump, keeping the closest leaves well clear of the two paths.
    for (const side of [-1, 1]) {
      const mid = side < 0 ? -5.16 : 6.68, len = side < 0 ? 4.938 : 3.542;
      plate(kerb, mid, .136, 3.258, len, .172, .716);
      plate(grout, mid, .227, 3.258, len - .138, .035, .578);
      for (let i = 0; i < Math.floor(len * 7); i++) {
        const u = mid - len / 2 + .17 + i * (len - .337) / (Math.floor(len * 7) - 1);
        const v = 3.26 + .135 * Math.sin(i * 2.41);
        for (let j = 0; j < 15; j++) {
          const a = j * 2.4 + i, h = .254 + .172 * Math.cos(j * .439 + i * 1.12);
          const at = (r: number, lateral: number, y: number) =>
            f(u + Math.cos(a) * r - Math.sin(a) * lateral, y, v + Math.sin(a) * r + Math.cos(a) * lateral);
          const mat = j % 3 === 0 ? dark : j % 4 === 0 ? tip : green;
          const l = at(.096, -.026, .244 + h * .87), r = at(.096, .026, .244 + h * .87);
          mat.quad(at(.012, -.013, .233), at(.012, .013, .233), r, l);
          mat.triangle(l, r, at(.177, 0, .244 + h));
        }
      }
    }
    for (const m of [grout, ash, warm, kerb, steel, tyre, paint, amber, dark, green, tip]) m.flush();
    return group();
  },
};
