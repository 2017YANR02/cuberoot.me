import type * as THREE from 'three';
import { offsetPoint, ribbon, type Point } from './space-shanghai-block';
import { lampAxes, lampZ, loggiaLevels } from './space-bund-merchants-layout';
import { pair, pi, steps, type MerchantsModel } from './space-bund-merchants-model';

export function merchantsGallery(model: MerchantsModel) {
  const { g, m, box, turn, mould, plan, street: f, faceAt, relief } = model;

  // Sweep the continuous cornices over the actual plan. Mitred turns at
  // the lane and the two rear returns keep the thin lips joined in plan.
  const loop = [plan.at(-1)!, ...plan, plan[0], plan[1]];
  const profile = (y: number, d: number) => steps(plan.length + 1).map(i => {
    const [x, z] = offsetPoint(loop, i + 1, d);
    return f(x, y, z);
  });
  function course(bottom: number, depth: number, layers: [number, number, THREE.Material][]) {
    let lower = profile(bottom, depth);
    for (const [y, d, mat] of layers) {
      const upper = profile(y, d);
      // Brick string courses wrap the southern return but stop at the
      // broad stone piers at the ends of the loggia.
      if (y < 9.27) {
        const other = (row: typeof upper) => [...row.slice(17), ...row.slice(1, 10)];
        const red = mat === m.stone ? m.brick : mat === m.joint || (y > 4.7 && y < 5) ? m.grey : m.terracotta;
        ribbon(g, upper.slice(9, 18), lower.slice(9, 18), red);
        ribbon(g, other(upper), other(lower), mat);
      } else {
        ribbon(g, upper, lower, mat);
      }
      lower = upper;
    }
  }
  course(4.396, -.014, [
    [4.435, .078, m.grey], [4.525, .079, m.stone], [4.561, .173, m.grey],
    [4.669, .186, m.trim], [4.706, .27, m.grey], [4.784, .27, m.light], [4.805, -.02, m.trim],
  ]);
  course(8.566, -.017, [
    [8.609, .169, m.grey], [8.707, .169, m.trim], [8.762, .256, m.light],
    [8.825, .25, m.trim], [8.851, .19, m.joint], [9.164, .19, m.stone],
    [9.207, .291, m.grey], [9.258, .291, m.trim], [9.277, .399, m.grey],
    [9.409, .399, m.light], [9.425, .329, m.trim], [9.437, .329, m.grey], [9.438, -.013, m.grey],
  ]);
  course(12.406, -.012, [
    [12.46, .136, m.grey], [12.53, .136, m.trim], [12.571, .231, m.light],
    [12.698, .233, m.trim], [12.742, .315, m.grey], [12.798, .311, m.light],
    [12.847, .222, m.grey], [13.37, .222, m.trim], [13.419, .336, m.grey],
    [13.508, .335, m.trim], [13.525, -.021, m.light],
  ]);

  function capitals(x: number, y: number, z: number, large: boolean) {
    const r = large ? 1 : .875;
    // Flaring bell with two ranks of folded leaves. Angled leaves follow
    // the shaft all the way round, including the reverse seen in the loggia.
    for (const j of steps(8)) {
      const angle = pi * j / 4, side = faceAt(x, z, angle);
      const lobe = (u: number) => [side(u * .61, y - .326, .144 * r), side(u, y - .21, .207 * r),
        side(u * .578, y - .16, .239 * r), side(u * .16, y - .175, .26 * r)];
      const mid = [side(0, y - .323, .154 * r), side(0, y - .216, .236 * r),
        side(0, y - .167, .268 * r), side(0, y - .178, .264 * r)];
      ribbon(g, lobe(-.069 * r), mid, m.light);
      ribbon(g, mid, lobe(.069 * r), m.light);
      const small = faceAt(x, z, angle + pi / 8);
      const leaf = (u: number, d: number) => [small(u * .49, y - .335, .159 * r),
        small(u, y - .279, (.178 + d) * r), small(u * .22, y - .25, .214 * r)];
      const ridge = leaf(0, .032);
      ribbon(g, leaf(-.063, 0), ridge, m.trim);
      ribbon(g, ridge, leaf(.063, 0), m.trim);
    }
    for (const s of pair) mould(f, x + s * .142 * r, y - .117, z + .188, .034, .034, .018, .087, m.light, 9, 2 * pi);
  }
  function shaft(x: number, high: boolean, large = true) {
    const z = large ? -.008 : -.12;
    const foot = high ? 9.418 : 4.825, head = high ? 12.571 : 8.644, h = head - foot;
    const k = large ? (high ? .943 : 1) : .816;
    box(f, x, foot + .059, z, .454 * k, .134, .473 * k, m.grey);
    const profile: Point[] = [[.207, .105], [.213, .161], [.19, .188], [.184, .211],
      [.198, .254], [.173, .29], [.17, .515], [.155, h - .399], [.17, h - .371], [.171, h - .32]];
    if (high) profile.push([.188, h - .225], [.214, h - .161], [.246, h - .107], [.238, h - .066]);
    else profile.push([.156, h - .287], [.155, h - .218], [.198, h - .169], [.215, h - .127], [.216, h - .089]);
    turn(f, x, foot, z, profile.map(([r, y]) => [r * k, y]), m.columns, large ? 14 : 10);
    if (high) capitals(x, head, z, large);
    else box(f, x, head - .075, z, .482 * k, .08, .482 * k, m.trim);
    box(f, x, head - .029, z, .524 * k, .083, .52 * k, m.light);
  }

  function balustrade(left: number, right: number, y: number, z: number, count: number) {
    const x = (left + right) / 2, width = right - left;
    box(f, x, y + .096, z, width, .174, .318, m.stone);
    box(f, x, y + .188, z, width + .013, .051, .28, m.light);
    box(f, x, y + .702, z, width + .021, .108, .239, m.trim);
    box(f, x, y + .781, z, width + .048, .069, .326, m.grey);
    for (const i of steps(count)) {
      const u = left + width * (i + .5) / count;
      // One lathed profile per baluster avoids faces between stacked rings.
      turn(f, u, y, z, [[.094, .207], [.093, .257], [.058, .299], [.048, .39], [.065, .476],
        [.093, .546], [.071, .598], [.102, .618], [.1, .665]], m.trim, 6);
    }
  }

  function pendant(x: number, ceiling: number) {
    const z = lampZ;
    const bowl: Point[] = [[.026, -.436], [.09, -.418], [.157, -.378], [.206, -.321], [.231, -.262]];
    turn(f, x, ceiling, z, [...bowl, [.002, -.259]], m.lamps, 12);
    turn(f, x, ceiling, z, [[.009, -.477], [.044, -.441], [.031, -.422], [.016, -.382], [.017, -.063],
      [.058, -.04], [.058, .012]], m.bronze, 8);
    turn(f, x, ceiling, z, [[.226, -.279], [.24, -.263], [.239, -.247]], m.bronze, 12);
    for (const i of steps(6)) {
      const at = faceAt(x, z, i * pi / 3);
      const strap = (u: number) => [
        ...bowl.map(([r, h]) => at(u, ceiling + h - .007, r + .009)),
        at(u, ceiling - .248, .147), at(u, ceiling - .144, .077), at(u, ceiling - .031, .041),
      ];
      ribbon(g, strap(-.013), strap(.013), m.bronze);
    }
  }

  for (const high of [false, true]) {
    const floor = high ? 9.433 : 4.827, ceiling = loggiaLevels[high ? 1 : 0].ceiling;
    box(f, 0, ceiling - .019, -1.179, 20.46, .062, 2.332, m.light);
    box(f, 0, floor + .013, -1.163, 20.433, .035, 2.348, m.paving);
    for (const x of lampAxes) pendant(x, ceiling - .044);
    for (const s of pair) {
      for (const centre of [1.798, 4.929]) {
        for (const q of pair) shaft(s * (centre + .278 * q), high);
        box(f, centre * s, ceiling - .021, -.011, 1.161, .175, .694, m.stone);
        box(f, centre * s, ceiling - .094, -.01, 1.217, .069, .726, m.light);
      }
      for (const x of [6.422, 9.654]) shaft(x * s, high, false);
      if (!high) {
        box(f, s * 4.937, floor + .298, .005, .998, .552, .456, m.stone);
        box(f, s * 4.937, floor + .572, .008, 1.03, .069, .5, m.trim);
      }
      for (const [left, right, n] of [[2.253, 4.48, 8], [6.565, 7.833, 4], [8.217, 9.573, 4]]) {
        balustrade(s > 0 ? left : -right, s > 0 ? right : -left, floor, .001, n);
      }
      const mid = 8.023 * s;
      box(f, mid, floor + .389, .025, .427, .779, .43, m.stone);
      box(f, mid, floor + .8, .033, .482, .099, .488, m.light);
      if (!high) {
        relief(f, model.arc(mid, floor + .842, .239, .134, 10), -.172, .419, m.trim);
        mould(f, mid, floor + .842, .261, .171, .081, .048, .023, m.light, 10);
      }
      for (const x of [5.856, 10.277]) {
        const y = high ? 12.552 : 8.661;
        for (const [h, offset, w, d] of [[.083, -.22, 1.007, .727], [.189, -.111, 1.053, .779],
          [.058, .016, 1.169, .843], [.136, .116, 1.221, .889]]) {
          box(f, x * s, y + offset, -.086, w, h, d, m.trim);
        }
        const level = high ? 9.51 : 4.888;
        box(f, x * s, level, .328, .196, .133, .146, m.iron);
        box(f, x * s, level + .072, .311, .163, .023, .093, m.lamps);
      }
    }
  }
  balustrade(-1.367, 1.367, 9.432, -.006, 9);
  balustrade(-1.306, 1.306, 4.835, .762, 8);
  for (const s of pair) {
    box(f, s * 1.548, 5.183, .518, .551, .748, .796, m.stone);
    box(f, s * 1.548, 5.574, .519, .627, .106, .863, m.light);
    box(f, s * 1.548, 5.652, .518, .66, .063, .892, m.grey);
  }
}
