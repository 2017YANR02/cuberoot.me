import { localFace, roundedPlan, type Face } from './space-shanghai-block';
import { both, club, pi, south, west, type Merchants } from './space-shanghai-merchants-tower-kit';
import type { Vec3 } from './space-state';

const floor = club + .018, ceiling = club + 3.812;
const axis = (i: number) => localFace(0, 0, (i + .5) * pi / 4);

function rotundaCore({ m, box, label, cylinder, plant, rect }: Merchants) {
  const h = ceiling - floor;
  box(m.oak, 0, floor + h / 2, 0, 9.8, h, 8.523);
  box(m.ink, 0, floor + .091, 0, 9.86, .182, 8.584);
  for (const s of both) {
    box(m.ink, -4.964, floor + 1.325, 1.731 * s, .232, 2.65, 2.24);
    for (const j of both)
      box(m.steel, -5.087, floor + 1.241, 1.731 * s + j * .48, .093, 2.452, .927);
    box(m.light, -5.093, floor + 2.543, 1.731 * s, .026, .067, .381);
    plant(-5.511, floor, 3.517 * s, 1.491);
  }
  label(m.gold, west, '38', [0, floor + 1.891, 4.913], .718, .466, .056);
  box(m.ink, -4.943, floor + 1.277, 0, .094, .337, .158);
  box(m.gold, -4.991, floor + 1.25, 0, .019, .066, .078);

  // Cylindrical window piers frame the lounge. Keep the sightlines to the
  // central lawn between the structural supports of the roof trusses.
  for (let i = 0; i < 8; i++) {
    const f = axis(i), [x, , z] = f(0, 0, 14.269);
    cylinder(m.gold, x, floor + h / 2, z, .466, h, 18);
    for (const d of [.093, h - .177]) cylinder(m.ink, x, floor + d, z, .479, .164, 18);
    for (const t of [-1.141, 1.141]) {
      rect(m.ink, f, t, ceiling + .006, 10.496, .17, .063, 6.155);
      rect(m.light, f, t, ceiling - .028, 10.496, .087, .038, 5.846);
    }
    for (const s of both) rect(m.ink, f, s * .116, ceiling - .015, 13.157, .05, .034, 2.081);
  }
}

function bar({ m, slab, box, cylinder, plant, pane }: Merchants) {
  // The sculpted brass counter and black oval soffit in the Shanghai
  // co-working lounge are a folded surface with a projecting stone edge.
  const island = localFace(0, 6.211, 0);
  const profile = roundedPlan(island, 3.019, .672, 4.17, 24);
  const shape = (i: number, y: number, scale: number): Vec3 => {
    const [x, z] = profile[i % profile.length];
    return [x * scale, floor + y, 6.211 + (z - 6.211) * scale];
  };
  slab(m.ink, roundedPlan(island, 2.946, .651, 4.17, 24), floor + .11, .11);
  for (let i = 0; i < profile.length; i++) {
    const a = shape(i, .098, .953), b = shape(i + 1, .098, .953);
    const c = shape(i, 1.018, 1), d = shape(i + 1, 1.018, 1);
    const t = shape(i, i % 2 ? .341 : .707, i % 2 ? 1.057 : .976);
    const u = shape(i + 1, i % 2 ? .707 : .341, i % 2 ? .976 : 1.057);
    m.gold.triangle(a, t, u);
    m.gold.triangle(a, u, b);
    m.gold.triangle(t, c, d);
    m.gold.triangle(t, d, u);
  }
  slab(m.black, roundedPlan(island, 3.312, .859, 4.17, 24), floor + 1.108, .108);
  slab(m.black, roundedPlan(island, 3.413, .973, 4.17, 24), ceiling + .025, .201);
  for (let i = -2; i <= 2; i++)
    cylinder(m.light, 1.195 * i, ceiling - .193, 6.225, .103, .054, 8);
  for (let i = 0; i < 4; i++) {
    const x = 1.019 * (i - 1.5);
    box(m.chair, x, floor + .787, 7.542, .49, .127, .441);
    box(m.chair, x, floor + .89, 7.748, .48, .21, .065);
    for (const s of both) {
      for (const j of both)
        m.ink.strut([x + .236 * s, floor, 7.542 + .24 * j], [x + .17 * s, floor + .732, 7.542 + .152 * j], .038);
    }
    m.ink.strut([x + .21, floor + .339, 7.354], [x - .21, floor + .339, 7.354], .034);
  }
  box(m.black, 0, floor + .506, 4.571, 7.616, 1.012, .598);
  box(m.steel, 0, floor + 1.044, 4.571, 7.717, .077, .69);
  // Mirrored cabinet backs, with fine brass dividers and a black tile
  // backsplash behind the machines. Reflection uses the shared glass pass.
  box(m.grey, 0, floor + 2.38, 4.322, 7.721, 2.713, .113);
  pane(m.shop, south, -3.839, 3.839, floor + 1.596, ceiling, 4.401);
  for (let i = -3; i <= 3; i++) box(m.gold, i * 1.277, floor + 2.689, 4.406, .031, 2.217, .062);
  box(m.ink, 0, floor + 1.344, 4.418, 7.637, .526, .063);
  for (let i = -23; i <= 23; i++) box(m.grey, i * .163, floor + 1.34, 4.453, .011, .516, .013);
  for (let i = 1; i <= 3; i++) box(m.grey, 0, floor + 1.083 + .13 * i, 4.454, 7.639, .008, .011);
  for (const y of [1.619, 2.307, 2.992]) {
    box(m.gold, 0, floor + y, 4.511, 7.727, .046, .49);
    box(m.light, 0, floor + y - .039, 4.735, 7.673, .044, .042);
  }
  for (const s of both) {
    plant(s * 3.338, floor + 1.087, 4.509, .387);
    const x = s * 2.142;
    box(m.steel, x, floor + 1.426, 6.136, .541, .639, .58);
    box(m.black, x, floor + 1.34, 6.426, .47, .377, .032);
    box(m.black, x, floor + 1.531, 6.532, .461, .148, .221);
    box(m.ink, x, floor + 1.142, 6.566, .465, .063, .311);
    box(m.light, x, floor + 1.536, 6.644, .23, .045, .01);
    cylinder(m.steel, x, floor + 1.414, 6.559, .032, .093, 8);
    cylinder(m.white, x, floor + 1.25, 6.554, .078, .153, 10, .054);
    cylinder(m.black, x, floor + 1.328, 6.554, .064, .005, 10);
    plant(s * 1.317, floor + 1.108, 6.539, .196);
  }
  m.steel.chain([[-.25, floor + 1.098, 6.029], [-.25, floor + 1.573, 6.029],
    [.163, floor + 1.573, 6.029], [.163, floor + 1.445, 6.029]], .044, 6);
}

function bench({ m, oval, cylinder, rect }: Merchants, f: Face) {
  // Upholstered banquettes follow angled chords inside the round window.
  for (const t of [-1, 0, 1]) {
    const u = t * 1.274;
    rect(m.ink, f, u, floor + .106, 12.661, 1.222, .212, .894);
    rect(m.leather, f, u, floor + .323, 12.615, 1.264, .292, 1.017);
    rect(m.leather, f, u, floor + .642, 13.081, 1.263, .683, .213);
    if (t) {
      const [x, y, z] = f(u * 1.137, floor + .727, 12.814);
      oval(t > 0 ? m.shoot : m.chair, x, y, z, .315, .257, .291);
    }
  }
  for (const s of both) {
    const [x, , z] = f(.841 * s, floor, 11.071);
    cylinder(m.ink, x, floor + .292, z, .083, .585, 8);
    cylinder(m.ink, x, floor + .026, z, .297, .054, 12);
    cylinder(m.black, x, floor + .601, z, .533, .068, 18);
    cylinder(m.white, x + .21, floor + .645, z, .116, .02, 10);
    cylinder(m.white, x + .21, floor + .714, z, .063, .118, 10, .046);
    cylinder(m.black, x + .21, floor + .775, z, .052, .005, 10);
  }
}

function communalTable({ m, rect, plant }: Merchants, f: Face) {
  rect(m.black, f, 0, floor + .915, 10.649, 5.317, .087, 1.233);
  for (const s of both) {
    rect(m.ink, f, 2.249 * s, floor + .447, 10.649, .075, .894, 1.136);
    const [x, , z] = f(2.287 * s, 0, 10.649);
    plant(x, floor + .961, z, .332);
    for (const u of [-1.523, 0, 1.523]) {
      const out = 10.649 + s * .967;
      rect(m.leather, f, u, floor + .612, out, .494, .118, .483);
      rect(m.leather, f, u, floor + .812, out + s * .203, .493, .367, .109);
      for (const t of both) for (const j of both)
        m.oak.strut(f(u + t * .222, floor + .007, out + j * .228), f(u + t * .176, floor + .576, out + j * .162), .049);
    }
  }
  rect(m.gold, f, 0, floor + .971, 10.649, 3.646, .029, .109);
  for (const u of [-1.638, -.552, .552, 1.638]) rect(m.steel, f, u, floor + .998, 10.649, .191, .026, .091);
}

export function clubFloor(k: Merchants) {
  rotundaCore(k);
  bar(k);
  for (const i of [0, 1, 2, 4, 6, 7]) bench(k, axis(i));
  for (const i of [3, 5]) communalTable(k, axis(i));
}
