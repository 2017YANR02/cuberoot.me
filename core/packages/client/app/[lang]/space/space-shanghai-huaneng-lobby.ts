import { localFace, type Plan } from './space-shanghai-block';
import { both, front, left, lobby, mezz, pi, type Kit } from './space-shanghai-huaneng-kit';
import { liftHall } from './space-shanghai-huaneng-lifts';
import { staircase, voidPlan } from './space-shanghai-huaneng-stair';
import type { Vec3 } from './space-state';

const ceil = lobby + 3.981, centre = 33.723, r = 3.659;
const circle = (angle: number, radius: number, h: number): Vec3 =>
  [radius * Math.sin(angle), ceil + h, centre + radius * Math.cos(angle)];

function lightWell(k: Kit) {
  const { m, drum } = k;
  // A recessed plaster bowl, three rings of fluted brass petals and a
  // central opal diffuser. The opening is cut through the dropped ceiling.
  for (let i = 0; i < 48; i++) {
    const a = i * pi / 24, b = (i + 1) * pi / 24;
    const rim = (s: number, y: number, t: number, h: number, mat: typeof m.steel) =>
      mat.quad(circle(a, t, h), circle(b, t, h), circle(b, s, y), circle(a, s, y));
    rim(r + .097, -.026, r - .124, -.026, m.ivory);
    rim(r - .124, -.026, r - .18, .102, m.brass);
    rim(r - .18, .102, r - .449, .221, m.lamp);
    rim(r - .449, .221, 1.017, .843, m.ivory);
    if (i % 4 === 0) m.steel.strut(circle(a, r - .414, .201), circle(a, 1.046, .828), .016);
    for (let j = 0; j < 3; j++) {
      const p = 1.447 - j * .377, h = .298 - j * .183;
      const tip = circle((a + b) / 2, p - .116, h - .17);
      m.brass.triangle(circle(a, p, h + .203), tip, circle(b, p, h + .203));
      m.brass.triangle(circle(b, p, h + .203), tip, circle(b, p - .35, h - .006));
    }
  }
  drum(m.brass, 0, ceil + .676, centre, .934, .453, 1.349, 24);
  drum(m.lamp, 0, ceil + .346, centre, 1.318, .36, 1.121, 32);
  drum(m.lamp, 0, ceil + .092, centre, 1.007, .273, .838, 32);
  drum(m.lamp, 0, ceil - .118, centre, .661, .244, .482, 24);
  drum(m.brass, 0, ceil - .292, centre, .266, .169, .118);
}

function soffit(k: Kit) {
  const { m, box, slab, drum } = k;
  const opening: Plan = Array.from({ length: 48 }, (_, i) => {
    const [x, , z] = circle(i * pi / 24, r, 0);
    return [x, z];
  });
  slab(m.ivory, [[-12.06, 7.444], [12.06, 7.444], [12.06, 39.677], [-12.06, 39.677]],
    ceil, .914, [voidPlan, opening]);
  box(m.ivory, 0, ceil - .078, -11.814, 20.021, .349, 8.25);
  for (const s of both) {
    box(m.ivory, 0, 5.059, s * 7.779, 19.789, 1.081, .294);
    for (let i = 0; i < 3; i++) {
      box(m.graphite, 0, 4.682 + i * .079, s * 7.946, 3.318, .052, .047);
    }
    for (let i = 0; i < 10; i++) {
      const z = 9.19 + 3.178 * i;
      for (const x of [5.219, 9.483]) {
        drum(m.steel, s * x, ceil - .011, z, .132, .031, .138, 10);
        drum(m.lamp, s * x, ceil - .033, z, .096, .026, .095, 10);
      }
      if (i % 3 === 0) {
        for (const j of [0, 1, 2]) {
          drum(j % 2 ? m.marble : m.steel, 7.261 * s, ceil - j * .014, z, .281 - j * .069, .037, .279 - j * .069, 12);
        }
      }
    }
    for (const z of [-9.8, -13.53]) for (const x of [2.609, 6.574]) {
      drum(m.lamp, s * x, ceil - .263, z, .118, .032, .109, 10);
    }
  }
  lightWell(k);
}

// The through-lobby has occupied rooms behind the clear lateral panes.
// The glazing stops short of the two sliding openings at z = 26.82.
function sideRooms(k: Kit, s: number) {
  const { m, box, rect, pane, plant } = k;
  const f = localFace(s * 11.814, 0, s * pi / 2), h = ceil - lobby;
  const a = 17.746, b = 39.583;
  box(m.sand, s * 11.992, lobby + h / 2, 12.438, .253, h, 10.706);
  box(m.black, s * 11.831, lobby + .084, 12.438, .107, .186, 10.711);
  box(m.wood, s * 11.83, lobby + 1.424, 14.819, .123, 2.832, 2.275);
  for (const t of both) {
    box(m.ash, s * 11.763, lobby + 1.356, 14.819 + .536 * t, .066, 2.674, 1.045);
    box(m.steel, s * 11.717, lobby + 1.154, 14.819 + .136 * t, .103, .407, .046);
  }
  box(m.brass, s * 11.794, lobby + 1.623, 13.116, .202, .326, .432);
  box(m.ivory, s * 14.84, ceil + .29, (a + b) / 2, 5.56, .58, b - a);
  box(m.sand, s * 17.44, lobby + h / 2, (a + b) / 2, .288, h, b - a);
  for (const z of [a, b]) box(m.ivory, s * 14.619, lobby + h / 2, z, 5.689, h, .154);
  for (const z of [19.35, 23.973, 28.493, 33.701, 37.952]) {
    box(m.lamp, s * 14.528, ceil - .01, z, 2.944, .077, .293);
  }
  for (const [lo, hi, n] of [[a, 25.828, 5], [27.808, b, 7]]) {
    const mid = s * (lo + hi) / 2;
    pane(m.clear, f, mid - (hi - lo) / 2, mid + (hi - lo) / 2, lobby, ceil, .063);
    for (const y of [.051, h - .056]) rect(m.steel, f, mid, lobby + y, .069, hi - lo, .093, .136);
    for (let i = 0; i <= n; i++) {
      rect(m.steel, f, s * (lo + i * (hi - lo) / n), lobby + h / 2, .063, .042, h, .085);
    }
    for (const y of [1.092, 1.143]) rect(m.teal, f, mid, lobby + y, .072, hi - lo, .017, .01);
  }
  rect(m.steel, f, 26.818 * s, lobby + 2.784, .067, 2.119, .188, .144);
  pane(m.clear, f, 26.818 * s - 1, 26.818 * s + 1, lobby + 2.87, ceil, .063);
  for (const z of [25.715, 27.921]) {
    rect(m.steel, f, z * s, lobby + 1.163, .162, .049, .671, .054);
    for (const y of [.918, 1.405]) rect(m.steel, f, z * s, lobby + y, .104, .043, .066, .152);
  }
  // Service counter, low cabinets, framed notices and a pair of terminals.
  box(m.graphite, s * 17.247, lobby + 1.893, 21.876, .19, 2.984, 6.449);
  box(m.teal, s * 17.116, lobby + 1.926, 21.876, .113, 2.793, 6.275);
  box(m.ash, s * 14.717, lobby + .536, 21.897, .838, 1.053, 6.591);
  box(m.marble, s * 14.613, lobby + 1.065, 21.902, 1.131, .106, 6.719);
  box(m.brass, s * 14.284, lobby + .211, 21.897, .067, .078, 6.537);
  for (const z of [20.317, 23.514]) {
    box(m.steel, s * 14.793, lobby + 1.259, z, .094, .31, .108);
    box(m.graphite, s * 14.621, lobby + 1.41, z, .083, .398, .652);
    box(m.steel, s * 14.714, lobby + 1.407, z, .197, .096, .118);
    box(m.wood, s * 16.951, lobby + .439, z, .674, .891, 3.166);
  }
  for (let i = 0; i < 3; i++) {
    const z = 28.966 + .979 * i;
    box(m.brass, s * 17.253, lobby + 1.731, z, .158, 1.148, .886);
    box(m.ivory, s * 17.164, lobby + 1.731, z, .032, 1.071, .811);
    box(i ? m.teal : m.wood, s * 17.143, lobby + 1.882, z, .023, .619, .693);
    for (let j = 0; j < 3; j++) {
      box(m.graphite, s * 17.142, lobby + 1.304 + j * .069, z - .018 * j, .026, .026, .581 - j * .082);
    }
  }
  if (s > 0) {
    box(m.teal, 17.178, lobby + 1.814, 34.792, .286, 3.031, 6.636);
    k.sign(m.ivory, left, 'HUANENG', 34.792, lobby + 2.126, -17.013, 3.839, .401);
    k.sign(m.brass, left, 'UNION TOWER', 34.792, lobby + 1.692, -17.009, 2.731, .203);
  } else {
    box(m.wood, -16.49, lobby + .296, 34.287, 1.231, .512, 6.068);
    box(m.hide, -16.873, lobby + .891, 34.287, .362, .756, 6.061);
    for (let i = -2; i <= 2; i++) box(m.hide, -16.235, lobby + .546, 34.287 + i * 1.21, .782, .182, 1.17);
    box(m.marble, -14.434, lobby + .419, 34.271, .824, .084, 3.387);
    for (const t of both) box(m.steel, -14.434, lobby + .187, 34.271 + t * 1.092, .512, .381, .143);
  }
  plant(s * 15.971, lobby, 38.481, 1.162);
}

function floorAndWalls(k: Kit) {
  const { m, box, pane, plant } = k;
  const h = ceil - lobby;
  box(m.russet, 0, lobby + .003, 32.811, 14.293, .014, 12.543);
  for (const s of both) {
    for (const [w, d] of [[7.144, 6.291], [3.259, 3.254]]) {
      const z = w > 5 ? 32.811 : centre;
      box(m.black, s * w, lobby + .011, z, .184, .015, 2 * d);
      box(m.black, 0, lobby + .013, z + d * s, 2 * w + .168, .012, .181);
    }
    for (let i = 0; i < 12; i++) {
      box(m.black, s * 8.892, lobby + .003, 9.443 + i * 2.553, .935, .012, .582);
    }
    // Front and rear corridors link the two covered entrances through the lift bank.
    sideRooms(k, s);
    box(m.marble, s * 9.734, lobby + h / 2, -11.752, .321, h, 8.308);
    box(m.sand, s * 8.525, lobby + h / 2, 7.714, 6.989, h, .33);
    box(m.marble, s * 7.436, lobby + h / 2, -7.733, 4.738, h, .343);
    for (const z of [13.12, 20.478, 28.478]) {
      const x = s * 5.757;
      box(m.marble, x, lobby + h / 2, z, 1.055, h, 1.08);
      box(m.black, x, lobby + .086, z, 1.162, .232, 1.182);
      box(m.ivory, x, ceil - .154, z, 1.161, .181, 1.183);
      box(m.trim, x, ceil - .045, z, 1.278, .117, 1.302);
      box(m.brass, x - s * .534, lobby + 1.649, z, .044, .117, .236);
    }
    for (const z of [12.922, 16.781, 21.001]) plant(10.849 * s, lobby, z, .787);
    plant(s * 5.524, lobby + .023, 29.74, 1.268);
    plant(s * 6.711, lobby, -10.8, 1.174);
    // The rear fire doors are open centrally; the red band spans the fixed panes.
    const x = s * 1.584;
    pane(m.clear, front, x - .538, x + .538, lobby, lobby + 2.878, -7.812);
    box(m.safety, x, lobby + 1.441, -7.807, 1.083, .092, .024);
    box(m.steel, x - s * .551, lobby + 1.427, -7.807, .057, 2.88, .093);
    box(m.steel, x - s * .482, lobby + 1.28, -7.718, .044, .741, .061);
    for (const y of [1.021, 1.573]) box(m.steel, x - s * .482, lobby + y, -7.764, .043, .06, .133);
  }
  box(m.black, 0, lobby + .018, centre, .714, .017, .694);
  box(m.steel, 0, lobby + 2.869, -7.807, 4.214, .177, .19);
  pane(m.clear, front, -2.088, 2.088, lobby + 2.953, ceil - .037, -7.807);
}

function desk(k: Kit) {
  const { m, box, plant } = k;
  // Curved lacquer reception desk. The staff side remains open.
  const f = (i: number, r0: number, h: number): Vec3 => {
    const a = i * .1029;
    return [10.887 - r0 * Math.cos(a), lobby + h, centre + r0 * Math.sin(a)];
  };
  for (let i = -8; i < 8; i++) {
    for (const [low, high, radius, mat] of [
      [.021, .146, 2.713, m.steel], [.147, .994, 2.763, m.ash], [.997, 1.069, 2.828, m.brass],
    ] as const) {
      mat.quad(f(i, radius, low), f(i + 1, radius, low), f(i + 1, radius, high), f(i, radius, high));
    }
    m.brass.strut(f(i, 2.769, .148), f(i, 2.769, 1.027), .017);
    m.ash.quad(f(i, 2.832, 1.076), f(i + 1, 2.832, 1.076), f(i + 1, 2.321, 1.076), f(i, 2.321, 1.076));
    m.wood.quad(f(i + 1, 2.335, .021), f(i, 2.335, .021), f(i, 2.335, 1.073), f(i + 1, 2.335, 1.073));
  }
  for (const i of [-8, 8]) m.brass.quad(f(i, 2.763, .017), f(i, 2.334, .017), f(i, 2.334, 1.079), f(i, 2.763, 1.079));
  box(m.wood, 8.926, lobby + .761, centre, .907, .086, 2.764);
  box(m.steel, 8.909, lobby + 1.036, centre + .227, .127, .484, .112);
  box(m.graphite, 8.927, lobby + 1.24, centre + .227, .082, .389, .636);
  box(m.ivory, 8.478, lobby + 1.109, centre - 1.087, .221, .056, .363, -.302);
  for (const s of both) box(m.black, 9.169, lobby + .397, centre + s * 1.22, .388, .799, .164);
  plant(9.254, lobby + .02, 36.973);
  for (let i = 0; i < 2; i++) {
    const z = 32.128 + i * 3.448;
    box(m.wood, -10.901, lobby + .194, z, 1.069, .238, 2.963);
    box(m.hide, -11.268, lobby + .647, z, .403, .871, 2.964);
    for (let j = -1; j <= 1; j++) box(m.hide, -10.766, lobby + .409, z + .964 * j, .754, .238, .946);
    box(m.steel, -9.138, lobby + .223, z, .097, .461, .987);
    box(m.marble, -9.138, lobby + .497, z, .697, .091, 1.267);
  }
  plant(-10.93, lobby + .007, 37.731);
}

function gallery(k: Kit) {
  const { m, slab, box, plant, sign } = k;
  const deck: Plan = [[-11.971, 7.42], [11.971, 7.42]];
  for (let i = 8; i >= -8; i--) deck.push([1.496 * i, 39.632 + 1.569 * (1 - (i / 8) ** 2)]);
  slab(m.sand, deck, mezz - .285, .285, [voidPlan]);
  slab(m.ivory, deck, mezz + 3.378, .19);
  box(m.sand, 0, mezz + 1.698, 7.705, 23.914, 3.411, .326);
  box(m.teal, 0, mezz + 1.689, 7.916, 8.111, 2.582, .133);
  sign(m.ivory, front, 'HUANENG', 0, mezz + 1.752, 8.012, 4.572, .565);
  for (const s of both) {
    box(m.ivory, s * 11.9, mezz + 1.692, 23.58, .222, 3.426, 32.332);
    box(m.lamp, s * 10.388, mezz + 3.361, 23.609, .138, .067, 30.821);
    box(m.wood, s * 11.752, mezz + .121, 23.577, .135, .248, 32.286);
    const f = localFace(s * 11.794, 0, s * pi / 2);
    for (const z of [11.746, 23.471, 34.289]) {
      const u = z * s;
      k.rect(m.ash, f, u, mezz + 1.78, .059, 5.814, 2.187, .13);
      // Layered lacquer landscape panels run along the sitting bays.
      for (let j = 0; j < 3; j++) {
        const mid = u + (j - 1) * 1.726;
        k.rect(m.teal, f, mid, mezz + 1.784, .144, 1.614, 1.731, .092);
        const ridge = (i: number, layer: number) =>
          f(mid + .264 * i, mezz + 1.918 - .317 * layer
            + .148 * Math.sin(.97 * i + 3 * j + .044 * z + layer), .198 + layer * .007);
        for (let i = -3; i < 3; i++) {
          for (let l = 0; l < 2; l++) {
            const p = ridge(i, l), q = ridge(i + 1, l);
            const mat = l ? m.brass : m.steel;
            mat.quad(p, q, [q[0], mezz + .963, q[2]], [p[0], mezz + .963, p[2]]);
          }
        }
      }
      for (const t of both) {
        k.rect(m.wood, f, u + t * 3.487, mezz + 1.73, .117, .343, 3.453, .142);
        k.rect(m.brass, f, u + t * 3.487, mezz + 1.885, .24, .194, 1.145, .126);
        k.rect(m.lamp, f, u + t * 3.487, mezz + 2.025, .329, .141, .732, .113);
      }
      const x = s * 7.761;
      box(m.rug, x, mezz + .012, z, 4.894, .029, 6.531);
      for (const t of both) {
        box(m.wood, x, mezz + .223, z + t * 1.572, 3.111, .269, .963);
        box(m.hide, x, mezz + .671, z + t * 1.959, 3.117, .702, .267);
        for (let i = -1; i <= 1; i++) box(m.sand, x + i, mezz + .422, z + t * 1.464, .986, .204, .711);
      }
      box(m.wood, x, mezz + .239, z, 1.488, .417, .523);
      box(m.marble, x, mezz + .474, z, 1.822, .103, .711);
      box(m.hide, x - s * .343, mezz + .549, z, .411, .049, .264, s * .135);
      box(m.ivory, x - s * .344, mezz + .579, z, .391, .029, .251, -s * .112);
      k.drum(m.teal, x + .322 * s, mezz + .619, z, .122, .186, .074, 10);
      k.drum(m.teal, x + .322 * s, mezz + .783, z, .046, .149, .122, 10);
      box(m.steel, x, mezz + 3.309, z, 2.921, .121, .961);
      box(m.lamp, x, mezz + 3.243, z, 2.748, .044, .809);
    }
    plant(s * 5.148, mezz, 9.468, 1.277);
    plant(s * 8.612, mezz, 38.497, 1.194);
    for (let i = 0; i < 8; i++) box(m.lamp, s * 3.693, mezz + 3.353, 10.84 + i * 3.812, .204, .054, .172);
  }
}

export function entryHall(k: Kit) {
  floorAndWalls(k);
  soffit(k);
  staircase(k);
  gallery(k);
  liftHall(k, lobby);
  desk(k);
}
