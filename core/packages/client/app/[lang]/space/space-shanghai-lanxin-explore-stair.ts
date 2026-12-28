import { ribbon } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { ceiling, ground, signs, upper, type Shop } from './space-shanghai-lanxin-explore-kit';

// The founder describes a glazed opening cut through the new stair box
// and a continuous timber handrail. The exact stair survey is unpublished.
export const stairTop = 14.27, stairFace = -9.125;
const pitch = .29, risers = 12;
const rise = (upper - ground) / (2 * risers), mid = (ground + upper) / 2;
const bend = stairTop - (risers - 1) * pitch;
const lowRun = -9.937, highRun = -11.551, width = 1.483;

export function stair(k: Shop) {
  const { box, m, courses, sheet, post } = k;
  stairRuns(k);
  // The ordinary storey plates stop at the stair opening. Carry their
  // lining around the well without bridging the two flights with a floor.
  box(9.031, 3.851, -10.767, .187, .796, 3.285, m.green);
  box(11.76, 3.851, -12.467, 5.564, .79, .194, m.green);
  box(14.331, 3.775, -10.745, .173, .674, 3.274, m.biscuit);
  box(11.766, 4.226, -12.369, 5.365, .066, .067, m.walnut);
  box(9.126, 4.228, -10.735, .066, .064, 3.204, m.walnut);

  // Window through the enclosure. Both jambs, head, sill and the brass
  // glazing beads are solids. The two landings open on opposite sides.
  const left = 9.866, right = 13.541, sill = 1.146, head = 3.185;
  const wall = (a: number, b: number, y0: number, y1: number) => {
    box((a + b) / 2, (y0 + y1) / 2, stairFace, b - a, y1 - y0, .128, m.biscuit);
    courses(a, b, y0, y1, stairFace + .064, Math.round((b - a) / .097), Math.round((y1 - y0) / .433));
  };
  wall(9.089, 14.397, .094, sill);
  wall(9.089, left, sill, head);
  wall(right, 14.397, sill, head);
  wall(9.089, 14.397, head, 3.714);
  wall(9.105, 14.397, 4.139, ceiling + .026);
  box(11.73, 3.913, -9.198, 5.296, .473, .038, m.green);
  box(11.733, .213, -9.048, 5.272, .169, .047, m.green);
  const cx = (left + right) / 2, cy = (sill + head) / 2;
  for (const s of signs) {
    const x = cx + s * ((right - left) / 2 - .029);
    const y = cy + s * ((head - sill) / 2 - .029);
    box(x, cy, stairFace, .058, head - sill, .19, m.walnut);
    box(cx, y, stairFace, right - left - .114, .058, .192, m.walnut);
    box(x - s * .033, cy, -9.082, .013, head - sill - .106, .029, m.brass);
    box(cx, y - s * .035, -9.081, right - left - .141, .013, .034, m.brass);
  }
  sheet(cx, cy, stairFace, right - left - .1, head - sill - .113, m.clear);
  box(cx, sill - .031, -9.074, right - left + .24, .087, .344, m.oak, 0, .015);

  for (const [y, z, blocked] of [[ground, lowRun, 0], [ground, highRun, 0], [upper, highRun, lowRun]]) {
    const cap = y === ground ? 3.498 : ceiling;
    const edge = z === lowRun ? .8 : -.8;
    box(14.342, y + 2.536, z, .155, .136, blocked ? 1.644 : 1.601, m.oak);
    box(14.34, (y + 2.59 + cap) / 2, z, .144, cap - y - 2.59, blocked ? 1.66 : 1.598, m.biscuit);
    for (const s of signs) {
      box(14.347, y + 1.247, z + s * .758, .177, 2.51, .084, m.oak);
      box(14.44, y + 1.228, z + s * .731, .021, 2.443, .022, m.brass);
    }
    // Both flights are open on 1F. Only 2F has a solid return.
    if (!blocked) continue;
    box(14.345, (cap + y) / 2, blocked, .151, cap - y + .016, 1.682, m.biscuit);
    box(14.418, y + .138, blocked, .063, .282, 1.574, m.green);
    box(14.432, y + 2.24, z - edge * 1.452, .049, .233, .49, m.green);
    // Down arrow on the return wall at the upper landing.
    const ez = z - edge * 1.452, dir = -1;
    for (const s of signs)
      k.rod([14.466, y + 2.24 + dir * .059, ez],
        [14.466, y + 2.24 - dir * .049, ez + s * .095], .018, m.china);
  }
  // A pendant at the turn is attached to the same ceiling as the sales room.
  post(10.025, 6.817, -10.726, .016, 1.464, m.black);
  post(10.025, 6.046, -10.726, .107, .107, m.brass);
  post(10.025, 5.621, -10.726, .081, .782, m.lamp, .081, 14);
  post(10.025, 5.223, -10.726, .082, .035, m.brass);
}

// Reuse the same shaft, stair pitch and radiused rail on both storeys.
export function stairRuns(k: Shop, offset = 0) {
  const { box, m, slab } = k;
  const landing = mid + offset;
  slab(9.109, bend, -12.35, -9.177, landing, .225, m.mint);
  box(bend + .007, landing - .104, -10.756, .039, .211, 3.135, m.biscuit);
  // Edge beams bear on the return walls below the landing.
  for (const z of [-9.329, -12.199]) {
    box(10.069, landing - .261, z, 2.106, .166, .141, m.walnut);
    box(9.116, landing - .173, z, .21, .337, .202, m.steel);
  }
  flight(k, stairTop, lowRun, ground + offset, -1);
  flight(k, bend, highRun, landing, 1);
  rails(k, ground + offset, landing, upper + offset);
}

function flight(k: Shop, x: number, z: number, y: number, dir: number) {
  const { g, m, box } = k;
  // Cap each tread as a trapezoid. Triangulating one sawtooth polygon can
  // put three collinear nosings on a cap and leave a zero-area face.
  const last = risers - 1, near = z - dir * width / 2, far = z + dir * width / 2;
  const base = (i: number) => y + rise * i - .09 - i / last * .126;
  const profile: Vec3[] = [[x, base(0), near]];
  for (let i = 0; i < last; i++) {
    const a = x + dir * pitch * i, b = x + dir * pitch * (i + 1), h = y + rise * (i + 1);
    profile.push([a, h, near], [b, h, near]);
    ribbon(g, [[a, base(i), near], [b, base(i + 1), near]], [[a, h, near], [b, h, near]], m.mint);
    ribbon(g, [[a, h, far], [b, h, far]], [[a, base(i), far], [b, base(i + 1), far]], m.mint);
    box(a + .017 * dir, h - .012, z, .05, .031, width - .014, m.oak);
    box(a + .069 * dir, h + .0005, z, .012, .006, width - .065, m.brass);
  }
  profile.push([x + dir * last * pitch, base(last), near], profile[0]);
  ribbon(g, profile, profile.map(([u, h]) => [u, h, far]), m.mint);
}

function rails(k: Shop, ground: number, mid: number, upper: number) {
  const { sweep, m, post, rod } = k;
  // Radius at each return prevents cusps. The outer rail wraps around the
  // landing; the inner one sweeps back on itself over paired steel pickets.
  const h = .948, edge = .686;
  function run(a: number, z: number, y: number, dir: number): Vec3[] {
    return Array.from({ length: risers - 1 }, (_, i) => [a + dir * (i + .5) * pitch,
      y + (i + 1) * rise + h, z]);
  }
  const a = lowRun + edge, b = highRun - edge, c = lowRun - edge, d = highRun + edge;
  const u = ground + h, v = mid + h, w = upper + h;
  const ends = (z: number, y: number): Vec3[] => [[14.566, y, z], [14.412, y, z], [14.288, y + (y === u ? .07 : -.07), z]];
  sweep([...ends(a, u), ...run(stairTop, a, ground, -1), [11.19, v - .094, a],
    [10.993, v, a], [10.756, v, a], [9.669, v, a], [9.387, v, a - .029],
    [9.261, v, a - .153], [9.241, v, a - .414], [9.241, v, b + .415],
    [9.261, v, b + .152], [9.387, v, b + .029], [9.669, v, b], [10.756, v, b],
    [10.993, v, b], [11.19, v + .094, b], ...run(bend, b, mid, 1), ...ends(b, w).reverse()], .036, m.oak, 80, 8);
  sweep([...ends(c, u), ...run(stairTop, c, ground, -1),
    [11.163, v - .1, c], [11.042, v - .06, c - .036], [10.979, v, (c + d) / 2],
    [11.042, v + .06, d + .036], [11.163, v + .1, d],
    ...run(bend, d, mid, 1), ...ends(d, w).reverse()], .036, m.oak, 56, 8);

  for (const [y, dir, z, wall, start] of [[ground, -1, c, a, stairTop], [mid, 1, d, b, bend]]) {
    for (let i = 0; i < risers - 1; i++) {
      const x = start + dir * (i + .5) * pitch, foot = y + (i + 1) * rise;
      for (const side of signs) {
        const height = h + side * rise * .228;
        post(x + dir * side * .066, foot + height / 2, z, .011, height + .011, m.steel, .011, 6);
      }
      if (i % 3 !== 1) continue;
      post(x, foot + h - .076, wall, .018, .137, m.brass);
      rod([x, foot + h - .126, wall], [x, foot + h - .126, wall - dir * .185], .027, m.black);
    }
  }
  for (const z of [a, b]) rod([9.821, v, z], [9.821, v - .147, z + (z === a ? .121 : -.175)], .032, m.brass);
  for (const z of [a, b, c, d]) {
    rod([14.541, z === a || z === c ? u : w, z], [14.588, z === a || z === c ? u : w, z], .072, m.brass);
  }
  for (const z of [c, d]) {
    const y = z === c ? u : w;
    post(14.539, y - h / 2, z, .023, h, m.steel);
    post(14.539, y - .027, z, .033, .041, m.brass);
  }
}
