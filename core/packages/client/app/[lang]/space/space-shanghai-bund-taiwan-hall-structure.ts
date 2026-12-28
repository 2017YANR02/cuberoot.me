import type { Material } from 'three';
import { landing, porch, riverGateDepth, riverGateWidth, riverLeaf, sideDepth } from './space-bund-taiwan-bank-kit';
import type { Face, Plan } from './space-shanghai-block';
import { at, axis, both, ceiling, counter, deck, end, faceDepth, gallery, grid, pitch, south, stone, tau, type Hall } from './space-shanghai-bund-taiwan-hall-kit';

export const stairStart = 22.708;
const lightwellX = 22.215;
export const stairWest = 26.637;
export const stairFront = 11.044;
export const stairRear = 13.616;
const narrow = 13.018;
const rear = 14.002;
const returnX = 4.952;
const eastBay = 14.882;

// Preserve the two light wells on the north side. The ceiling over the stair
// is cut right through the mezzanine slab, including the black stone wearing course.
function floors(k: Hall) {
  const { g, m, box, cap, jamb } = k;
  const footprint: Plan = [
    [jamb(south), south], [end, south], [end, rear], [lightwellX, rear],
    [lightwellX, narrow], [returnX, narrow], [returnX, eastBay], [jamb(eastBay), eastBay],
  ];
  cap(footprint, 0, m.nero);
  cap(footprint, ceiling, m.plaster, true);
  const ledge: Plan = [[jamb(gallery - .061), gallery - .061], [end, gallery - .061],
    [end, rear], [lightwellX, rear], [lightwellX, narrow], [returnX, narrow],
    [returnX, eastBay], [jamb(eastBay), eastBay]];
  const well: Plan = [[stairStart, stairFront], [stairWest, stairFront],
    [stairWest, stairRear], [stairStart, stairRear]];
  g.extrude({ points: ledge, holes: [well] }, deck - .325, .325, m.nero);
  for (const [x, z, w, d] of [
    [(end + lightwellX) / 2, rear, end - lightwellX, .117],
    [(returnX + lightwellX) / 2, narrow, lightwellX - returnX, .117],
    [(jamb(eastBay) + returnX) / 2, eastBay, returnX - jamb(eastBay), .108],
    [returnX, (eastBay + narrow) / 2, .115, eastBay - narrow],
    [lightwellX - .059, (rear + narrow) / 2, .118, rear - narrow],
  ]) {
    box(x, ceiling / 2, z, w, ceiling, d, m.marble);
    box(x, .126, z, w + .043, .252, d + .044, m.nero);
    box(x, deck + .089, z, w + .034, .178, d + .032, m.nero);
  }
  // Horizontal beam and wall courses visible through the grille.
  for (let i = 0; i < axis.length; i++) {
    const x = axis[i];
    box(x, deck - .509, gallery, pitch - .093, .836, .424, m.marble);
    box(x, deck - .063, gallery, pitch - .092, .078, .445, m.relief);
    box(x, deck - .916, gallery, pitch - .097, .061, .447, m.relief);
    box(x, deck - .203, gallery, pitch - .101, .015, .438, m.relief);
    if (i === 3) continue;
    const z = i < 3 ? narrow : rear;
    const d = z - gallery;
    for (const s of both) {
      box(x + s * pitch / 4, deck - .416, gallery + d / 2, pitch / 2 - .154, .19, d - .184, m.inset);
      box(x + s * pitch / 4, deck - .512, gallery + d / 2, pitch / 2 - .253, .052, d - .283, m.white);
      box(x + s * pitch / 4, deck - .54, gallery + d / 2, pitch / 2 - .44, .027, d - .469, m.plaster);
    }
  }
  box((grid[0] + jamb(gallery)) / 2, deck - .504, gallery, grid[0] - jamb(gallery), .904, .414, m.marble);
}

function riverEntrance(k: Hall) {
  const { m, panel, river, sheet } = k;
  const d = faceDepth;
  const lo = 2.83 - landing - stone;
  const hi = 5.658 - landing - stone;
  const left = both.map(s => s * 4.88);
  const gate = 5.48 - landing - stone;
  function veneer(x0: number, x1: number, y0: number, y1: number) {
    panel(river, (x0 + x1) / 2, (y0 + y1) / 2, d - .021, x1 - x0, y1 - y0, .042, m.marble);
  }
  veneer(-6.542, -5.734, 0, ceiling);
  veneer(5.734, 7.241, 0, ceiling);
  veneer(-4.026, -1.398, 0, ceiling);
  veneer(1.398, 4.026, 0, ceiling);
  veneer(-1.398, 1.398, gate, ceiling);
  for (const q of left) {
    veneer(q - .854, q + .854, 0, lo);
    veneer(q - .854, q + .854, hi, ceiling);
    panel(river, q, lo, d + .028, 1.958, .074, .313, m.relief);
    for (const s of both) panel(river, q + s * .853, (hi + lo) / 2, d - .057, .075, hi - lo, .191, m.rim);
    panel(river, q, hi, d, 1.914, .142, .184, m.relief);
  }
  for (const s of both) {
    panel(river, s * 1.462, gate / 2, d + .148, .326, gate + .025, .407, m.relief);
    panel(river, s * 1.642, gate / 2, d + .061, .084, gate + .074, .24, m.marble);
    panel(river, s * 1.58, gate / 2, d + .359, .055, gate + .028, .035, m.white);
    panel(river, s * 3.806, .135, d + .063, 4.375, .272, .164, m.nero);
    for (const y of [.167, 1.701, 3.329]) {
      panel(river, s * 1.295, y, d + .199, .078, .18, .083, m.bronze);
    }
  }
  panel(river, 0, gate + .103, d + .161, 3.483, .222, .419, m.marble);
  panel(river, 0, gate + .242, d + .188, 3.617, .076, .482, m.relief);
  panel(river, 0, gate + .307, d + .212, 3.712, .064, .545, m.white);
  sheet(river, 0, gate + .105, d + .372, 2.966, .068, m.relief);
  // Five narrow brass inlays stand just clear of the existing top tread.
  for (let i = 0; i < 5; ++i) panel(river, 0, .002, d + .278 + i * .071, 2.305, .007, .012, m.bronze);
}

function sideWindows(k: Hall) {
  const { m, box, sheet, disc } = k;
  const lo = 2.814 - landing - stone, hi = 7.659 - landing - stone;
  const face = at(0, south, 0);
  const head = hi - (hi - lo) * .326;
  const w = 3.326;
  const strip = (x: number, y: number, w: number, h: number) =>
    box(x, y, south - .026, w, h, .052, m.marble);
  const j = k.jamb(south);
  strip((j + grid[0]) / 2, ceiling / 2, grid[0] - j, ceiling);
  box((end + j) / 2, .104, south + .046, end - j, .208, .115, m.nero);
  for (const x of axis) {
    strip(x, lo / 2, w, lo);
    strip(x, (hi + ceiling) / 2, w, ceiling - hi);
    for (const s of both) strip(x + s * (w + pitch) / 4, ceiling / 2, (pitch - w) / 2, ceiling);
    box(x, lo - .053, south + .028, w + .281, .113, .311, m.relief);
    box(x, hi + .098, south + .018, w + .323, .196, .247, m.relief);
    box(x, hi + .219, south + .035, w + .433, .051, .255, m.marble);
    // An inside marble transom follows the opaque splice between the
    // lower metal casements and the clerestory in the SFAP photographs.
    box(x, head + .025, south - .034, w + .185, .251, .226, m.marble);
    for (const s of both) {
      box(x + s * (w / 2 - .023), (lo + hi) / 2, south - .119, .065, hi - lo, .164, m.ebony);
      box(x, head + .024 + s * .145, south - .037, w + .266, .044, .236, m.relief);
    }
    for (const y of [lo + .047, hi - .052]) box(x, y, south - .147, w, .087, .073, m.ebony);
    // Reversible smoke vent actuator, on the inner side of the lower sash.
    const y = head - .886;
    box(x, y, south - .018, w - .285, .042, .067, m.steel);
    for (const s of both) {
      box(x + s * 1.198, y, south + .011, .193, .101, .083, m.rim);
      disc(face, x + s * 1.198, y, .066, .034, m.steel, 8);
    }
    // Continuous radiator case and dark air slots below the sill.
    box(x, .457, south + .255, w - .126, .73, .427, m.marble);
    box(x, .836, south + .261, w - .075, .043, .451, m.relief);
    box(x, .084, south + .268, w - .167, .167, .394, m.rim);
    for (let i = 0; i < 5; i++) {
      const z = south + .163 + i * .036;
      k.parts(m.rim).quad([x - 1.29, .859, z], [x - 1.29, .859, z + .025],
        [x + 1.29, .859, z + .025], [x + 1.29, .859, z]);
    }
    for (let i = 0; i < 29; i++) sheet(face, x - 1.407 + i * .1005, .097, .467, .012, .114, m.bronze);
  }
}

// A paused square-faced clock and dark painted timber door at the west end.
function clockWall(k: Hall) {
  const { m, box, panel, disc, bar, sheet } = k;
  const face = at(end, (counter + gallery) / 2, Math.PI / 2);
  box(end + .09, ceiling / 2, (south + rear) / 2, .18, ceiling, rear - south + .063, m.marble);
  box(end - .037, .094, (south + rear) / 2, .106, .192, rear - south, m.nero);
  panel(face, 0, 1.373, .096, 1.753, 2.746, .214, m.nero);
  for (const s of both) {
    panel(face, s * .383, 1.292, .215, .752, 2.575, .087, m.ebony);
    for (const y of [.49, 1.66]) {
      panel(face, s * .389, y, .264, .577, y < 1 ? .65 : 1.39, .028, m.walnut);
      panel(face, s * .389, y, .281, .505, y < 1 ? .577 : 1.318, .019, m.ebony);
    }
    panel(face, s * .087, 1.118, .332, .035, .387, .088, m.gold);
    panel(face, s * .94, 1.376, .104, .147, 2.755, .229, m.relief);
  }
  for (let i = 0; i < 4; i++) panel(face, 0, 2.769 + i * .053, .079 + i * .022, 2.002 + i * .142, .056, .229 + i * .058, i % 2 ? m.relief : m.marble);
  panel(face, 0, 3.685, .112, 1.146, .905, .216, m.ebony);
  panel(face, 0, 3.685, .224, 1.024, .809, .038, m.bronze);
  sheet(face, 0, 3.685, .248, .953, .751, m.plaster);
  for (let i = 0; i < 60; i++) {
    const a = tau * i / 60;
    const mark = (r: number) => face(r * Math.sin(a), 3.685 + r * Math.cos(a), .254);
    bar(mark(i % 5 ? .318 : .278), mark(.344), i % 5 ? .009 : .031, m.ebony);
  }
  disc(face, 0, 3.685, .275, .039, m.bronze, 12);
  bar(face(0, 3.685, .262), face(-.184, 3.78, .262), .028, m.ebony);
  bar(face(0, 3.685, .268), face(.266, 3.838, .268), .02, m.ebony);
}

export function shaft(k: Hall, x: number, z: number) {
  const { m, parts, sheet } = k;
  // The two black bands, marble dado, tall shaft, ebony necking and
  // channelled plaster crown all share one swept square cross-section.
  const engaged = z === south;
  const section = (y: number, r: number) => {
    const a = engaged ? -.026 : -r;
    return [[x - r, y, z + a], [x + r, y, z + a], [x + r, y, z + r], [x - r, y, z + r]] as const;
  };
  const profile: [number, number, Material][] = [
    [0, .465, m.nero], [.154, .465, m.nero], [.18, .44, m.rim], [.222, .434, m.nero],
    [.244, .412, m.nero], [.765, .412, m.marble], [.805, .438, m.nero], [.869, .459, m.nero],
    [.945, .458, m.nero], [1.004, .415, m.nero], [1.045, .411, m.rim], [1.12, .396, m.nero],
    [1.146, .36, m.nero], [1.181, .369, m.rim], [1.244, .334, m.nero], [1.283, .298, m.marble],
    [2.64, .298, m.marble], [3.177, .298, m.marble], [5.54, .298, m.marble],
    [6.253, .298, m.marble], [6.288, .323, m.nero], [6.363, .323, m.nero], [6.377, .299, m.white],
    [6.693, .299, m.plaster], [6.736, .336, m.white], [6.874, .342, m.plaster], [6.932, .397, m.white],
    [7.08, .401, m.plaster],
  ];
  for (let i = 1; i < profile.length; i++) {
    const [v, r, mat] = profile[i], [v0, r0] = profile[i - 1];
    const low = section(v0, r0), high = section(v, r);
    for (let j = engaged ? 1 : 0; j < 4; j++) {
      const next = (j + 1) % 4;
      parts(mat).quad([...low[j]], [...high[j]], [...high[next]], [...low[next]]);
    }
  }
  for (let i = 0; i < (engaged ? 1 : 4); i++) {
    const f = at(x, z, i * Math.PI / 2);
    for (let j = -3; j <= 3; j++) {
      const u = j * .081;
      sheet(f, u, 6.537, .302, .039, .307, m.inset);
      sheet(f, u - .022, 6.537, .304, .012, .308, m.white);
    }
    k.disc(f, 0, 6.802, .355, .056, m.relief, 8);
    k.disc(f, 0, 6.802, .363, .032, m.white, 8);
  }
}

export function shellLining(k: Hall) {
  floors(k);
  riverEntrance(k);
  sideWindows(k);
  clockWall(k);
  for (const x of grid) for (const z of [south, counter, gallery]) shaft(k, x, z);
}

// Replace only the original single-sided backplates. All exterior casements,
// bronze bars, vent pediments, pulls, hinges and crosses remain in taiwanBank.
export function clearGlazing({ m, river, sheet }: Hall) {
  const y = (v: number) => v - landing - stone;
  for (const x of axis) sheet(at(x, -sideDepth, 0), 0, y((2.814 + 7.659) / 2), .22, 3.362, 4.883, m.clear);
  const gate: Face = (u, v, d = 0) => river(-u, y(v), -porch - d);
  for (const s of both) {
    sheet(gate, s * 4.88, (2.83 + 5.658) / 2, -.286, 1.744, 2.866, m.clear);
    const leaf = riverLeaf(gate, s);
    sheet(leaf, s * riverGateWidth / 4, (landing + 5.278) / 2, riverGateDepth - .148,
      riverGateWidth / 2 + .021, 5.278 - landing, m.clear);
  }
}
