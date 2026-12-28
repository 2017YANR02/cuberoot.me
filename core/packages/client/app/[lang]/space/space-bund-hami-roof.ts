import { bundFlag } from './space-bund-flag';
import { offsetPoint } from './space-shanghai-block';
import { carvings } from './space-bund-hami-carving';
import { bay, deck, gallery, pair, porch, roof, seq, stepBack, terrace, wings, type Kit } from './space-bund-hami-kit';
import type { Sash } from './space-bund-hami-windows';

export function terraces(k: Kit, sash: Sash) {
  const { street: f, m, g, finish, half, box, bar, frame, moulding, row, reveal, floor } = k;
  const { ivy } = carvings(k);
  // Three distinct depths visible in the north-east aerial photograph.
  // The lower garden stands forward of both the recessed loggia above it
  // and the narrow wrought rail behind the two full-height square piers.
  floor(deck - .206, .198, .261, m.shade);
  sash.frenchDoors(f, -3.847, deck, terrace, 6);
  reveal(f, 0, deck + .012, terrace - .253, porch * 2, -1.411, 2.447, m.shade);
  for (const s of pair) {
    const x = s * wings;
    const a = s < 0 ? -half : porch, b = s < 0 ? -porch : half;
    box(f, s * (porch + .043), 19.924, -.738, .087, 3.328, 1.489, m.plaster);
    const pier = s * bay / 2;
    box(f, pier, 19.913, -1.974, 1.106, 3.289, .934, m.wall);
    for (const y of [18.435, 21.383]) box(f, pier, y, -1.95, 1.194, .183, 1.052, m.trim);
    row(f, a, b, deck, terrace - .19, 0, [[x, 2.168, 19.084, 20.994]], m.wall);
    sash.window(f, x, 2.168, 19.084, 20.994, 0, m.glass[s < 0 ? 0 : 2], 'office');
    frame(f, x, 20.04, .043, 2.478, 2.169, .109, .159, m.plaster);
    for (const u of [7.181, 10.99]) {
      box(f, s * u, 19.993, .065, .249, 3.407, .173, m.plaster);
      for (const y of [18.467, 21.27]) box(f, s * u, y, .132, .329, .121, .143, m.trim);
    }
  }
  function balustrade(x: number, y: number, z: number, w: number, n: number, height: number) {
    const pitch = w / n;
    box(f, x, y + height, z, w + .07, .058, .076, m.iron);
    box(f, x, y + .085, z, w, .039, .047, m.iron);
    for (const j of seq(n + 1)) box(f, x - w / 2 + pitch * j, y + height / 2, z - .009, .04, height + .014, .042, m.iron);
    for (const j of seq(n)) {
      const u = x - w / 2 + (j + .5) * pitch;
      frame(f, u, y + height * .546, z - .008, pitch * .7, height * .529, .026, .03, m.iron);
      box(f, u, y + height * .544, z + .005, pitch * .688, .021, .036, m.iron);
    }
  }
  box(f, 0, deck + .141, .105, porch * 2 + .454, .325, .583, m.plaster);
  box(f, 0, deck + .391, .001, porch * 2 - .248, .413, .571, m.oak);
  balustrade(0, deck + .291, .429, porch * 2 - .079, 23, .866);
  for (const s of pair) ivy(s * 3.367, deck + .966, .504, 6.39, .85);
  bundFlag(g, finish, f(0, deck + .101, .757), 5.542, 1.44, .041);

  floor(terrace - .264, .264, 1.362, m.plaster);
  balustrade(0, terrace + .085, -1.548, 2 * porch - .114, 21, .941);
  for (const s of pair) {
    const mid = s * (porch + half) / 2, w = half - porch;
    box(f, mid, terrace - .126, -.71, w, .264, 1.505, m.plaster);
    box(f, mid, terrace - .281, .22, w + .009, .123, .662, m.shade);
    box(f, mid, terrace - .164, .293, w + .016, .171, .814, m.trim);
    box(f, mid, terrace - .048, .331, w + .024, .076, .855, m.trim);
    // The upper two storeys are set back from the lower wing corners.
    const a = s < 0 ? -half + .06 : porch, b = s < 0 ? -porch : half + .045;
    for (const [lo, hi, sill, head, width] of [[terrace, gallery, 22.587, 24.473, 1.934], [gallery, 28.69, 25.977, 27.676, 1.541]]) {
      const x = s * wings;
      row(f, a, b, lo, hi, -stepBack, [[x, width, sill, head]], m.wall);
      sash.window(f, x, width, sill, head, -stepBack, m.glass[hi === gallery ? 1 : 0], 'office');
    }
    const x = s * wings;
    box(f, mid, terrace + .269, -.214, w - .021, .551, .487, m.wall);
    box(f, mid, terrace + .583, -.209, w + .007, .113, .55, m.trim);
    box(f, x, terrace + .521, -.395, 3.221, .382, .477, m.shade);
    balustrade(mid, terrace + .621, -.156, w - .207, 9, .467);
    ivy(x, terrace + .806, -.017, 3.176, .308);
    for (const t of pair) {
      const u = mid + t * (w / 2 - .151);
      box(f, u, terrace + .813, -.194, .233, .497, .344, m.plaster);
      box(f, u, terrace + 1.059, -.204, .284, .083, .439, m.trim);
    }
    moulding(f, mid, w - .12, [[25.037,-2.012],[25.037,-1.81],[25.172,-1.764],
      [25.172,-1.509],[25.247,-1.509],[25.279,-1.382],[25.376,-1.382],[25.376,-2.012]], m.trim);
    for (const i of seq(7)) box(f, mid + (i - 3) * .676, 25.03, -1.706, .192, .156, .426, m.plaster);
    frame(f, x, 23.477, -1.914, 2.194, 2.152, .081, .141, m.plaster);
    box(f, s * (half - .142), terrace + .336, -1.014, .191, .73, 1.926, m.plaster);
    box(f, s * (half - .142), terrace + .748, -1.009, .242, .115, 1.959, m.trim);
  }
  box(f, 0, terrace - .146, -1.519, 2 * porch, .289, .474, m.shade);
  box(f, 0, terrace + .031, -1.507, 2 * porch, .095, .564, m.trim);
  reveal(f, 0, terrace + .015, 28.657, porch * 2, -stepBack, 3.014, m.plaster);
  sash.frenchDoors(f, -4.972, terrace, gallery, 7);
  sash.frenchDoors(f, -4.972, gallery, 28.611, 8);
  box(f, 0, gallery - .118, -3.796, 2 * porch, .237, 2.489, m.plaster);
  box(f, 0, gallery - .061, -2.513, porch * 2, .142, .128, m.trim);
  balustrade(0, gallery + .002, -2.718, porch * 2 - .085, 19, .936);
  for (const i of seq(13)) box(f, i - 6, gallery - .301, -2.787, .161, .181, .49, m.trim);
  for (const s of pair) {
    const x = s * bay / 2;
    box(f, x, 25.069, -1.989, .832, 6.487, .756, m.wall);
    for (const [y, w, h] of [[21.885,1.014,.15],[22.028,.938,.137],[27.141,.933,.088],[27.596,.891,.838],[28.07,1.016,.136],[28.24,1.092,.191]]) {
      box(f, x, y, -1.988, w, h, w - .048, m.trim);
    }
  }
  box(f, 0, 28.457, -1.942, 2 * half - .036, .338, .619, m.plaster);
  box(f, 0, 28.66, -1.946, 2 * half - .042, .091, .698, m.trim);
  const outline = floor(roof - .386, .386, 1.685, m.plaster);

  // Low perimeter flashing, then a separate dark guard wall and a
  // single off-centre roof room with a louvred top and two north lights.
  const inset = (d: number) => outline.map((p, i) => offsetPoint([outline[(i + 3) % 4], p, outline[(i + 1) % 4]], 1, d));
  const top = roof + k.datum;
  g.extrude({ points: inset(.153) }, top - .025, .091, m.felt);
  g.extrude({ points: outline, holes: [inset(.162)] }, top, .257, m.plaster);
  g.extrude({ points: inset(-.029), holes: [inset(.218)] }, top + .251, .055, m.trim);
  g.extrude({ points: inset(.843), holes: [inset(.992)] }, top + .054, .524, m.felt);
  g.extrude({ points: inset(.811), holes: [inset(1.031)] }, top + .574, .067, m.joint);
  for (const i of seq(12)) {
    const x = (i - 5.5) * 1.841, length = 11.09 - .041 * x;
    box(f, x, roof + .067, -8.257 + .021 * x, .012, .012, length, m.joint);
  }

  const roomZ = -9.855, roomX = .239, width = 6.078, depth = 6.474, height = 3.126;
  box(f, roomX, roof + height / 2, roomZ, width, height, depth, m.plaster);
  const east = roomZ + depth / 2, north = roomX + width / 2;
  const side = (u: number, y: number, d = 0) => f(north + d, y, roomZ - u);
  box(f, roomX, roof + height, roomZ, width + .162, .119, depth + .152, m.trim);
  box(f, roomX, roof + height + .081, roomZ, width - .269, .064, depth - .262, m.felt);
  for (const j of seq(6)) {
    box(f, roomX, roof + height + .151, roomZ + (j - 2.5) * 1.06, width - .293, .097, .081, m.joint);
  }
  box(f, roomX + .511, roof + 1.19, east + .019, 2.873, 2.197, .092, m.iron);
  for (const s of pair) {
    const x = roomX + .511 + .687 * s;
    box(f, x, roof + 1.201, east + .072, 1.303, 2.066, .038, m.glass[1]);
    box(f, x - .572 * s, roof + 1.077, east + .117, .032, .282, .053, m.bronze);
    const u = -1.423 + s * .934;
    box(side, u, roof + 1.881, .007, .737, .706, .063, m.iron);
    box(side, u, roof + 1.881, .041, .621, .611, .042, m.glass[1]);
    box(side, u, roof + 1.487, .047, .817, .046, .11, m.trim);
  }
  for (const u of [-2.418,-.903,.713]) {
    box(side, u, roof + .54, .014, .483, .193, .046, m.joint);
    for (const y of [.475,.532,.588]) box(side, u, roof + y, .05, .472, .021, .045, m.shade);
  }
  const parapet = half - .774;
  box(f, (north + parapet) / 2, roof + .506, roomZ - 1.133, parapet - north, .935, .133, m.felt);
  box(f, (north + parapet) / 2 + .009, roof + .984, roomZ - 1.133, parapet - north + .019, .061, .169, m.joint);
  for (const u of [1.604, 2.734]) {
    g.beam(side(u, roof + .136, .054), side(u, roof + 2.943, .054), .083, m.iron, .083, true);
    bar(side, [u, roof + 2.911], [u + .115, roof + 3.024], .05, .09, .09, m.iron);
  }
}
