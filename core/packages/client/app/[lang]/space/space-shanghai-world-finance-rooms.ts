import type * as THREE from 'three';
import {
  between, front, localFace, panel, planPoint, wordmark, type Face, type Plan, type Point,
} from './space-shanghai-block';
import type { Vec3 } from './space-state';
import {
  arc, bow, ground, office, officeFloor, raised, signs, step, upperPlan, type FinanceKit,
} from './space-shanghai-world-finance-kit';

// A pair of bowed lift cores leaves a through passage. The same plan fixes
// the lift positions in the ground-floor hall and on the fitted office floor.
function liftHall(k: FinanceKit, y: number, top: number) {
  const { g, m, plate, cove, font } = k;
  const tall = y === ground;
  const flank: Plan = [[2.24, 6.94], [7.7, 6.62], [12.78, 5.57], [17.97, 3.16], [19.41, 1.63]];
  const stone = tall ? m.claret : m.cream;
  const trim = tall ? m.brass : m.bronze;
  for (const s of signs) {
    const wing: Plan = [...flank, ...flank.slice().reverse().map(([x, z]): Point => [x, -z])]
      .map(([x, z]) => [s * x, z]);
    plate(wing, y - .06, top - y + .08, stone);
    for (const dy of [.14, .295, 2.54]) cove(wing, y + dy, .112, dy === .14 ? .213 : .041, trim);
    if (tall) {
      const fillets = wing.map(([x, z]): Point => [x * 1.002, z * 1.005]);
      if (s < 0) fillets.reverse();
      for (let j = 0; j <= 9; j++) {
        const h = y + 3.69 + 1.14 * j;
        k.strip(fillets, h, h + .049, trim);
      }
    }
    for (const [x, z] of wing.slice(0, 4)) {
      g.box([.085, top - y, .142], [x, (top + y) / 2, z], trim);
    }
    for (let j = -1; j <= 1; j++) {
      const f = localFace(2.24 * s, 3.96 * j, Math.PI * .5 * s);
      panel(g, f, [2.02, 2.573, .162], [0, y + 1.286, .064], m.black);
      for (const side of signs) {
        panel(g, f, [.774, 2.254, .053], [side * .398, y + 1.141, .157], m.silver);
        panel(g, f, [.126, 2.487, .192], [side * .894, y + 1.249, .166], m.brass);
      }
      panel(g, f, [1.866, .193, .226], [0, y + 2.397, .154], m.brass);
      panel(g, f, [.308, .131, .038], [0, y + 2.399, .269], m.black);
      panel(g, f, [.077, .032, .026], [0, y + 2.399, .296], m.lamp);
      panel(g, f, [.172, .476, .056], [1.275, y + 1.221, .037], m.brass);
      for (const delta of [-.081, .081]) panel(g, f, [.078, .069, .024], [1.275, y + 1.222 + delta, .069], m.panel);
    }
  }
  const ceiling = y + (tall ? 3.719 : 2.718);
  g.box([4.532, .211, 13.84], [0, ceiling + .086, 0], m.white);
  for (const side of signs) {
    g.box([.091, .067, 13.734], [side * 1.663, ceiling - .037, 0], m.lamp);
    g.box([.14, .012, 13.711], [side * 1.663, y + .002, 0], tall ? m.cream : m.bronze);
  }
  if (tall) {
    const lobby = front([7.7, 6.62], [2.24, 6.94]);
    wordmark(g, lobby, font, '世界金融大厦', [0, 2.246, .045], 3.91, .538, m.brass, { weight: 0, depth: .043, curveSegments: 2 });
    panel(g, lobby, [4.66, .182, .936], [0, 1.265, 1.877], m.cream);
    panel(g, lobby, [4.296, .966, .637], [0, .694, 1.877], m.wood);
    panel(g, lobby, [4.316, .047, .192], [0, 1.131, 2.145], m.lamp);
    panel(g, lobby, [4.416, .108, .726], [0, .967, 1.306], m.bronze);
    workstation(k, lobby, -.821, 1.013, 1.371, -1);
    const above = ceiling + .073;
    g.box([4.514, 14.7 - above, 13.589], [0, (14.7 + above) / 2, 0], stone);
    const bank = localFace(0, -6.793, Math.PI);
    panel(g, bank, [3.958, 3.624, .178], [0, 6.483, .078], m.cream);
    for (const sign of signs) panel(g, bank, [.078, 5.573, .2], [2.023 * sign, 6.865, .092], m.brass);
    k.emblem((u, y, d = 0) => bank(u, 6.48 + y, .169 + d), 2.173);
    for (let i = 4; i < 15; i++) {
      g.box([4.648, .064, .157], [0, i + .248, 6.839], trim);
    }
  } else {
    for (const s of signs) {
      const f = front([7.7 * s, 6.62 * s], [2.24 * s, 6.94 * s]);
      panel(g, f, [1.181, .743, .079], [-1.708, y + 1.591, .035], m.black);
      wordmark(g, f, font, `${officeFloor}F`, [-1.698, y + 1.614, .081], .962, .34, m.panel,
        { depth: .015, weight: 0, curveSegments: 2 });
      panel(g, f, [.481, .063, .046], [-1.882, y + 1.358, .079], m.brass);
    }
  }
}

// The floor marquetry, column row, reflected ceiling and clerestory share the
// park-facing centre of curvature in the architect's 1997 lobby perspective.
function lobby(k: FinanceKit) {
  const { m, g, strip, cove, rod, batch } = k;
  for (const [d, w, mat] of [
    [-1.54, .158, m.cream], [-2.43, .13, m.black], [-4.19, .21, m.cream], [-6.24, .176, m.bronze],
    [-7.05, .25, m.cream], [-9.94, .153, m.black], [-10.27, .144, m.cream],
  ] as const) {
    strip(arc(-16, 16, 32, d), ground + .005, ground + .005, mat, arc(-16, 16, 32, d - w));
  }
  for (let i = -12; i <= 12; i += 2) {
    const a = bow(i, -10.45), b = bow(i, -.95);
    const l = bow(i - .078, -10.45), r = bow(i - .078, -.95);
    batch(m.cream).quad(raised(a, ground + .009), raised(l, ground + .009), raised(r, ground + .009), raised(b, ground + .009));
  }
  for (const i of [-11.1, -6.66, -2.22, 2.22, 6.66, 11.1]) {
    const [x, z] = bow(i, -5.223);
    rod(x, z, ground, 14.65, .582, m.claret, 24, .582, true);
    rod(x, z, ground, .736, .704, m.claret, 24, .676);
    rod(x, z, .388, .456, .716, m.brass, 24);
    rod(x, z, .701, .783, .692, m.brass, 24);
    for (const h of [.83, 13.599]) rod(x, z, h, h + .074, .634, m.brass, 20);
    for (let j = 1; j < 7; j++) {
      const h = .732 + j * 1.75;
      batch(m.bronze).strut([x, h, z], [x, h + .025, z], 1.183, 24);
    }
  }

  for (const [offset, y, w] of [[-10.21, 13.242, 2.851], [-7.14, 13.715, 2.921], [-4.04, 14.092, .911]]) {
    const far = arc(-16, 16, 24, offset), near = arc(-16, 16, 24, offset + w);
    strip(far, y, y, m.white, near);
    strip(far, y, 14.633, m.cream);
    strip(near.slice().reverse(), y, 14.638, m.white);
    cove(far, y + .014, .114, .137, m.lamp);
    for (let i = -13; i <= 13; i += 2) {
      const p = bow(i, offset + .49 * w);
      // The opal disc is seated in a small flush brass sleeve.
      rod(p[0], p[1], y - .079, y + .016, .13, m.brass, 8, .13, true);
      const rim = (j: number): Vec3 =>
        [p[0] + .13 * Math.sin(j * Math.PI / 4), y - .079, p[1] + .13 * Math.cos(j * Math.PI / 4)];
      for (let j = 1; j < 7; j++) batch(m.lamp).triangle(rim(0), rim(j + 1), rim(j));
    }
  }
  for (const s of signs) {
    const [x, z] = bow(14.8 * s, -4.96);
    planter(k, x, ground, z, 1.253);
    const f = localFace(11.823 * s, 8.079, -.287 * s);
    settee(k, f, ground, 2.683);
    panel(g, f, [1.351, .081, .597], [0, ground + .398, 1.276], m.cream);
    for (const side of signs) panel(g, f, [.081, .38, .436], [.457 * side, ground + .196, 1.276], m.brass);
    for (const dx of [-.29, .27]) panel(g, f, [.19, .022, .263], [dx, ground + .443, 1.253], dx < 0 ? m.blue : m.white);
  }
}

export function bankHall(k: FinanceKit) {
  const { g, m, rod, batch, strip, cove } = k;
  lobby(k);
  liftHall(k, ground, 14.623);
  // Banking hall on the wider, east side of the core. The public banking and
  // office layouts below follow the published plans, with indicative fittings.
  const p = (angle: number, r: number): Point => [Math.sin(angle) * r, 46 - r * Math.cos(angle)];
  const sweep = (r: number): Plan => Array.from({ length: 37 }, (_, j) => p((j - 18) * .027, r));
  for (const r of [60.93, 64.71, 72.33, 74.16]) {
    strip(sweep(r), ground + .004, ground + .004, m.cream, sweep(r + .189));
    cove(sweep(r), 10.222, .221, .127, m.lamp);
  }
  for (let i = -3.5; i <= 3.5; i++) {
    const [x, z] = p(i * .122, 62.81);
    rod(x, z, ground, 10.368, .616, m.claret, 16, .616, true);
    rod(x, z, ground, .779, .711, m.bronze, 14);
    rod(x, z, .745, .872, .733, m.brass, 14);
    rod(x, z, 9.834, 10.346, .648, m.cream, 16, .891);
  }
  for (let i = -6; i <= 6; i++) {
    const a = p(i * .075, 57.36), b = p(i * .075, 74.1);
    batch(m.cream).strut(raised(a, 10.217), raised(b, 10.217), .384, 4, .393);
    batch(m.lamp).strut(raised(a, 10.012), raised(b, 10.012), .091, 4, .063);
  }
  for (const s of signs) {
    for (let j = 0; j < 3; j++) {
      const theta = s * (.072 + j * .072);
      const [x, z] = p(theta, 56.86);
      const f = localFace(x, z, Math.PI + theta);
      const box = (size: Vec3, at: Vec3, mat: THREE.Material) => panel(g, f, size, at, mat);
      box([4.124, .912, .795], [0, .662, 0], m.wood);
      box([4.124, .144, .942], [0, 1.161, 0], m.cream);
      box([4.147, .096, .126], [0, 1.034, .399], m.brass);
      box([4.053, .129, .459], [0, 2.942, 0], m.wood);
      box([3.793, .026, .074], [0, 2.871, .171], m.lamp);
      for (const u of [-1.932, 1.932]) {
        box([.099, 1.716, .144], [u, 2.061, 0], m.brass);
      }
      k.face(planPoint(f, -1.91), planPoint(f, 1.91), 1.422, 2.89, m.clear);
      box([.613, .303, .105], [0, 2.919, .244], m.black);
      const mask = [0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d][s > 0 ? 2 - j : 3 + j];
      for (let digit = 0; digit < 7; digit++) {
        if (!(mask & (1 << digit))) continue;
        const u = [0, .059, .059, 0, -.059, -.059, 0][digit];
        const y = 2.921 + [.098, .049, -.049, -.098, -.049, .049, 0][digit];
        const w = u === 0 ? .051 : .009, h = u === 0 ? .009 : .041;
        k.face(planPoint(f, u - w, .304), planPoint(f, u + w, .304), y - h, y + h, m.lamp);
      }
      box([2.611, .082, .64], [0, 1.009, -.681], m.cream);
      workstation(k, f, -.383, 1.043, -.722, -1);
      swivel(k, f, 0, ground, -1.578, 1);
      box([.761, .06, .57], [.896, 1.249, .062], m.leather);
      box([.273, .053, .196], [.838, 1.296, .079], m.white);
    }

    for (const z of [-22.088, -25.261]) {
      const f = localFace(8.47 * s, z, s * -.113);
      panel(g, f, [6.123, .113, .132], [0, ground + .315, 0], m.silver);
      for (let i = -3; i <= 3; i++) {
        const x = i * .849;
        panel(g, f, [.721, .104, .526], [x, ground + .426, 0], m.leather);
        panel(g, f, [.721, .513, .084], [x, ground + .708, -.249], m.leather);
        if (i % 2) panel(g, f, [.071, .367, .44], [x, ground + .176, 0], m.silver);
      }
    }
    for (let j = 0; j < 2; j++) {
      const x = s * (5.46 + j * 6.674);
      planter(k, x, ground, -28.76, 1.19);
      const z = -18.73 + .013 * x * x;
      for (const a of [x - 2.12, x + 2.12]) {
        rod(a, z, ground, .299, .207, m.silver, 10);
        rod(a, z, .274, 1.197, .047, m.silver, 8);
      }
      g.box([4.25, .067, .041], [x, 1.128, z], m.blue);
    }

    // Half-height counters turn into the two wide ends of the fan.
    for (let i = 0; i < 3; i++) {
      const f = localFace(s * (23.81 + i * 5.027), -17.55 + i * 1.314, Math.PI + s * .302);
      panel(g, f, [3.36, .782, .861], [0, .58, 0], m.cream);
      panel(g, f, [3.482, .086, 1.006], [0, .994, 0], m.wood);
      workstation(k, f, -.519, 1.033, 0, -1);
      swivel(k, f, -.396, ground, -.987, 1);
      for (const x of [-.763, .763]) panel(g, f, [.571, .468, .521], [x, .441, 1.133], m.leather);
      panel(g, f, [2.847, .12, .53], [0, 3.18, 0], m.panel);
      for (const x of [-1.124, 1.124]) panel(g, f, [.025, 7.104, .027], [x, 6.781, 0], m.silver);
    }
    planter(k, s * 26.414, ground, -6.723, 1.07);
    settee(k, localFace(s * 22.738, -5.192, s * -.378), ground, 3.118);
  }
}

function settee({ g, m }: FinanceKit, f: Face, y: number, w: number) {
  panel(g, f, [w - .252, .244, .657], [0, y + .119, 0], m.bronze);
  panel(g, f, [w, .139, .794], [0, y + .299, 0], m.leather);
  panel(g, f, [w, .581, .156], [0, y + .562, -.335], m.leather);
  for (const s of signs) {
    panel(g, f, [.13, .351, .783], [s * (w / 2 - .07), y + .488, 0], m.leather);
    panel(g, f, [.132, .044, .671], [s * (w / 2 - .07), y + .673, .041], m.wood);
  }
  for (const x of [-1, 0, 1]) {
    panel(g, f, [(w - .311) / 3, .103, .589], [x * (w - .278) / 3, y + .409, .065], m.leather);
  }
}

function planter({ m, rod, batch }: FinanceKit, x: number, y: number, z: number, size: number) {
  rod(x, z, y, y + .59 * size, .248 * size, m.cream, 12, .345 * size);
  rod(x, z, y + .586 * size, y + .614 * size, .308 * size, m.bronze, 10);
  const root = y + .597 * size;
  for (let j = 0; j < 15; j++) {
    const a = j * 2.398 + x, r = size * (.694 - .029 * j);
    const u = Math.cos(a), v = Math.sin(a);
    const t = y + size * (1.134 + j * .048);
    const stem: Vec3 = [x + .262 * r * u, t - .419 * size, z + .262 * r * v];
    const middle: Vec3 = [x + .663 * r * u, t, z + .663 * r * v];
    const end: Vec3 = [x + r * u, t - .217 * size, z + r * v];
    batch(m.leaf).quad([x - .012 * v, root, z + .012 * u], [stem[0] - .009 * v, stem[1], stem[2] + .009 * u],
      [stem[0] + .009 * v, stem[1], stem[2] - .009 * u], [x + .012 * v, root, z - .012 * u]);
    for (const s of signs) {
      const edge: Vec3 = [middle[0] - v * size * .102 * s, t - .078 * size, middle[2] + u * size * .102 * s];
      batch(m.leaf).triangle(stem, edge, middle);
      batch(m.leaf).triangle(end, middle, edge);
    }
  }
}

// Small display graphics use the same enamel and opal batches as the
// counters. Their proportions stay legible on the large meeting screen too.
function display({ m, face }: FinanceKit, f: Face, u: number, y: number, z: number,
  s: number, width: number, height: number, variant: number) {
  const bar = (x: number, t: number, w: number, h: number, mat: THREE.Material, layer = 1) => {
    const at = (a: number) => planPoint(f, u + (a - .5) * width * s, z + layer * .004 * s);
    face(at(x), at(x + w), y + t * height, y + (t + h) * height, mat);
  };
  bar(0, 0, 1, 1, variant ? m.screen : m.black, 0);
  if (!variant) return;
  bar(.024, .84, .952, .119, m.leather);
  for (let i = 0; i < 6; i++) {
    const h = .177 + .071 * ((variant * 7 + i * 3) % 6) + .037 * i;
    bar(.061 + .086 * i, .122, .051, h, i === 4 ? m.lamp : m.cream);
  }
  for (let j = 0; j < 4; j++) bar(.651, .156 + .15 * j, .198 + .082 * (j % 2), .033, m.panel);
}

function workstation(k: FinanceKit, f: Face, u: number, y: number, z: number, s: number) {
  const { g, m } = k;
  panel(g, f, [.231, .033, .166], [u, y + .014, z], m.black);
  panel(g, f, [.061, .263, .05], [u, y + .134, z], m.silver);
  panel(g, f, [.537, .332, .037], [u, y + .342, z], m.black);
  const [x] = f(u, y, z);
  display(k, f, u, y + .205, z + s * .023, s, .496, .281, Math.round(Math.abs(x * 7)) % 5);
  panel(g, f, [.362, .029, .143], [u, y + .012, z + s * .295], m.black);
  panel(g, f, [.062, .031, .092], [u + s * .249, y + .014, z + s * .286], m.leather);
}

function swivel(k: FinanceKit, f: Face, x: number, y: number, z: number, dir: number) {
  const { m, g, batch } = k;
  const shell = batch(m.leather), steel = batch(m.black);
  const pivot = f(x, y + .114, z);
  steel.strut(pivot, f(x, y + .463, z), .072);
  for (let j = 0; j < 5; j++) {
    const a = 1.256637 * j;
    steel.strut(pivot, f(x + .291 * Math.cos(a), y + .014, z + .291 * Math.sin(a)), .044);
  }
  panel(g, f, [.488, .081, .47], [x, y + .457, z], m.leather);
  const v = z - .194 * dir, back = v - .091 * dir;
  const curve = (u: number, h: number) => {
    const flank = .038 * dir * (u * u - 1);
    return f(x + u * (.215 + h * .016), y + .489 + .522 * h,
      v * (1 - h) + h * back + flank + (h === .38 ? .042 * dir : 0));
  };
  for (const s of signs) {
    for (const [a, b] of [[0, .38], [.38, 1]]) {
      shell.quad(curve(s, a), curve(s, b), curve(0, b), curve(0, a));
    }
    steel.strut(f(x + .205 * s, y + .442, v), f(x + .225 * s, y + 1.021, back), .036);
    steel.strut(f(x + .237 * s, y + .663, v), f(x + .237 * s, y + .663, z + .126 * dir), .036);
  }
}

// CCB's 2016 account of its Shanghai team locates a large conference room
// on level 37. The subdivision and furniture are illustrative, following the
// radial office suites in the published typical plan.
export function floorPlate(k: FinanceKit) {
  const { g, m, plate, face, cove, batch } = k;
  const y = office, high = y + 2.884;
  const slab = upperPlan();
  plate(slab, y - .307, .307, m.wool);
  plate(slab, high, .259, m.white);
  liftHall(k, y, high + .013);
  for (const side of signs) {
    const glazing = (a: number, b: number, d: number, l: number, h: number) => {
      face(bow(a, d, side), bow(b, d, side), y + l, y + h, m.clear);
    };
    const partitions = [-20.43, -13.72, -6.04, 6.04, 13.72, 20.43];
    for (const i of partitions) {
      const wall = [bow(i, -7.96, side), bow(i, -.243, side)];
      face(wall[0], wall[1], y, high, m.clear);
      for (const t of [0, .35, .69, 1]) {
        const p = between(wall[0], wall[1], t);
        batch(m.black).strut(raised(p, y), raised(p, high), .068);
      }
      for (const h of [.081, 1.313, 2.789]) cove(wall, y + h, .054, h === 1.313 ? .023 : .116, h === 1.313 ? m.cream : m.black);
    }
    for (let i = 1; i < partitions.length; i++) {
      const a = partitions[i - 1], b = partitions[i];
      const door = (a + b) / 2, t = door - .709, u = door + .709;
      for (const [j, l, h] of [[a, t, 0], [t, u, 2.342], [u, b, 0]]) {
        glazing(j, l, -7.96, h, high - y);
        const span = [bow(j, -7.96, side), bow(l, -7.96, side)];
        cove(span, y + h + .04, .076, .086, m.black);
        cove(span, high - .092, .125, .181, m.black);
        if (h === 0) {
          cove(span, y + 1.292, .024, .057, m.cream);
          const p = span[j === a ? 1 : 0];
          batch(m.black).strut(raised(p, y), raised(p, high), .084);
        }
      }
    }

    const path = arc(-20.43, 20.43, 27, -8.83, side);
    cove(path, high - .044, .127, .086, m.lamp);
    for (const half of signs) {
      cove(arc(2.4 * half, 22.34 * half, 10, -.6, side), high - .038, .14, .087, m.silver);
    }
    for (let j = -4.5; j <= 4.5; j++) {
      const i = j * (46.37 / 9), [x, z] = bow(i, -.515, side);
      const f = localFace(x, z, (side === 1 ? 0 : Math.PI) - step * i);
      panel(g, f, [.483, 2.911, .547], [0, y + 1.449, 0], m.cream);
      panel(g, f, [.494, .161, .565], [0, y + .07, 0], m.bronze);
    }
    for (const i of [-17.1, -9.87, 9.87, 17.1]) {
      const [x, z] = bow(i, -4.014, side);
      const f = localFace(x, z, (side === 1 ? 0 : Math.PI) - step * i);
      panel(g, f, [3.761, .074, 1.485], [0, y + .728, 0], m.cream);
      panel(g, f, [3.52, .389, .051], [0, y + .936, 0], m.leather);
      for (const s of signs) {
        panel(g, f, [.123, .701, 1.241], [s * 1.66, y + .349, 0], m.wood);
        panel(g, f, [3.921, .082, .517], [0, high - .036, s * 1.95], m.panel);
        for (const a of signs) {
          workstation(k, f, a * .884, y + .767, s * .192, s);
          swivel(k, f, a * .884, y, s * 1.113, -s);
          panel(g, f, [.214, .018, .283], [a * 1.46, y + .77, s * .364], m.white);
        }
      }
    }
    for (const s of signs) {
      const [x, z] = bow(18.769 * s, -1.434, side);
      planter(k, x, y, z, .861);
    }
  }
  // Front boardroom and the smaller, east-facing client lounge.
  const presentation = front(bow(6.04, -.243), bow(6.04, -7.96));
  panel(g, presentation, [3.146, 1.793, .164], [0, y + 1.546, .111], m.black);
  for (const a of signs) panel(g, presentation, [.089, 2.888, .098], [a * 1.259, y + 1.444, .064], m.black);
  display(k, presentation, 0, y + .719, .198, 1, 2.991, 1.665, 4);
  const table = localFace(0, 12.298, 0);
  panel(g, table, [8.278, .098, 1.652], [0, y + .729, 0], m.wood);
  panel(g, table, [7.549, .04, .192], [0, y + .784, 0], m.black);
  for (const s of signs) {
    panel(g, table, [.309, .69, 1.099], [s * 2.805, y + .344, 0], m.bronze);
    panel(g, table, [5.37, .056, .217], [0, high - .364, s * .486], m.panel);
    for (const a of signs) {
      panel(g, table, [.025, .37, .025], [a * 2.193, high - .176, s * .486], m.black);
    }
    for (const u of [-3.47, -2.081, -.692, .692, 2.081, 3.47]) {
      swivel(k, table, u, y, 1.29 * s, -s);
      panel(g, table, [.291, .018, .222], [u, y + .781, .516 * s], m.white);
    }
    settee(k, localFace(2.37 * s, -12.663, s * Math.PI / 2), y, 3.91);
    planter(k, 3.491 * s, y, -15.809, .921);
    g.box([1.49, .078, .349], [2.262 * s, high - .047, -13.731], m.panel);
    settee(k, localFace(26.745 * s, 0, s * Math.PI / 2), y, 3.53);
    planter(k, 26.4 * s, y, -3.64, 1.053);
    g.box([.88, .412, 1.56], [24.839 * s, y + .204, 0], m.wood);
    g.box([1.019, .066, 1.871], [24.839 * s, y + .437, 0], m.cream);
    g.box([1.71, .069, 4.64], [25.29 * s, high - .042, 0], m.panel);
  }
  g.box([1.284, .369, 1.727], [0, y + .176, -12.663], m.wood);
  g.box([1.387, .064, 1.832], [0, y + .39, -12.663], m.cream);
  g.box([5.867, .073, .44], [0, high - .037, -11.347], m.panel);
  g.box([.26, .026, .361], [.231, y + .429, -12.944], m.blue);
  g.box([.368, .021, .267], [-.275, y + .427, -12.24], m.white);
}
