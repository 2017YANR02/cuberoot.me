import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { arch, disk, tympanum, type Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';

// Carved voussoir and hanging stone swags above the half-round lights.
function carving(k: Historic, f: Face, head: number) {
  const { trim, relief } = k;
  box(f, relief, 0, head, .283, .211, .277, .187);
  for (const s of [-1, 1]) {
    const g = shift(f, s * .098, .397);
    disk(g, trim, head + .113, .027, .087, 9);
    arch(g, relief, head + .113, .014, .081, .042, .029, .038, 9, true);
    const p = (t: number) => {
      const h = .074 + .081 * t - .196 * Math.sin(t * Math.PI);
      return f(s * (.143 + t * .474), head + h, .273);
    };
    const path = Array.from({ length: 8 }, (_, i) => p(i / 7));
    trim.chain(path, .064, 4, false, .077);
    for (let j = 2; j < 7; j += 2) {
      const [x, y, z] = p(j / 7);
      relief.strut([x, y + .044, z + .011], [x, y - .048, z + .066], .057, 5);
    }
  }
}

// Later views do not establish which tenants' signs remain.
// Keep the gilt arches and their patterned semi-circular fanlights.
function entrance(k: Historic, f: Face, centre: boolean) {
  const { relief, trim, dark, sash, plinth } = k;
  const w = centre ? 1.848 : 1.649, a = w / 2, y = 3.114, rise = centre ? .756 : .65;
  sheet(dark, f, .293, y, -a, a, .064);
  sheet(k.glass, f, .361, y - .083, -a + .089, a - .089, .083);
  for (const s of [-1, 1]) {
    const u = s * (a + .115);
    cap(f, sash, s * (a - .038), 1.686, .102, .109, 2.855, .174);
    box(f, trim, u, 1.683, .152, .243, 2.992, .358);
    box(f, relief, u, 3.019, .178, .347, .128, .386);
    box(f, plinth, u, .398, .173, .379, .385, .432);
    box(f, trim, u, .633, .181, .334, .091, .454);
    const g = shift(f, s * w * .248, 0);
    sheet(sash, g, .343, .896, -w * .217, w * .217, .106);
    for (const h of [.413, .812]) box(g, dark, 0, h, .123, w * .417, .069, .056);
    dark.strut(f(.094 * s, 1.171, .216), f(.094 * s, 1.692, .216), .031, 5);
    for (const h of [1.171, 1.692]) dark.strut(f(.094 * s, h, .131), f(.094 * s, h, .216), .039);
  }
  cap(f, sash, 0, 1.479, .111, .091, 2.474, .116);
  box(f, sash, 0, 2.678, .136, w, .088, .138);
  for (let i = -3; i <= 3; i++) cap(f, dark, i * w / 8, 2.874, .116, .031, .324, .052);
  box(f, trim, 0, y, .107, w + .36, .113, .326);
  tympanum(shift(f, 0, .139), k.gold, y + .036, w, rise, .048);
  arch(f, relief, y + .031, .071, w - .083, rise - .051, .134, .193);
  arch(f, trim, y + .026, .223, w + .141, rise + .054, .059, .115);
  for (let j = 1; j <= 7; j++) {
    const t = j * Math.PI / 8;
    sash.strut(f(0, y + .049, .209), f(a * Math.cos(t), y + rise * Math.sin(t), .209), .034);
  }
  carving(k, f, y + rise + .193);
}

// Split triangular entablature. The address panel is below the peak.
function pediment(k: Historic, f: Face) {
  const { trim, relief } = k;
  const half = 1.837, y = 4.974, h = .661;
  relief.triangle(f(-half, y, .261), f(half, y, .261), f(0, y + h, .261));
  for (const s of [-1, 1]) {
    const x = s * 1.441;
    box(f, trim, x, 4.682, .174, .352, .642, .379);
    for (const [v, w] of [[4.363, .495], [4.463, .442], [4.908, .439], [4.978, .482]])
      box(f, relief, x, v, .239, w, .078, w - .036);
    for (const [v, d, t] of [[0, .301, .119], [.119, .337, .084], [.187, .298, .056]]) {
      trim.strut(f(s * half, y + v, d), f(0, y + h + v, d), .394, 4, t);
    }
    for (let i = 0; i < 8; i++)
      box(f, relief, s * (i + .5) * .198, y + .568 - i * .073, .389, .089, .095, .099);
  }
  box(f, trim, 0, 4.787, .142, 2.93, .613, .227);
  box(f, relief, 0, 4.461, .183, 2.271, .111, .371);
  box(f, k.gold, 0, 4.829, .277, 1.267, .528, .105);
  k.sign(f, k.sash, '方浜中路', 0, 4.946, .344, .831, .182);
  k.sign(f, k.sash, '59号', 0, 4.717, .344, .492, .167);
}

export function silverDoors(k: Historic, f: Face, w: number) {
  const { trim, plinth, relief } = k;
  k.pavingBlock(f, plinth, 0, .128, .619, w - .096, 1.372);
  k.pavingBlock(f, plinth, 0, .241, .498, w - .433, 1.071);
  k.pavingBlock(f, trim, 0, .346, .331, 8.446, .821);
  for (const s of [-1, 0, 1]) entrance(k, shift(f, s * 2.834, 0), s === 0);
  for (const s of [-1, 1]) {
    const u = 4.948 * s, g = shift(f, u, 0);
    k.window(f, u, .611, 1.092, 2.368, 2, false);
    for (let i = -4; i <= 4; i++) {
      const x = i * .141;
      k.dark.chain([g(x, .366, .163), g(x, .609, .264), g(x, 1.098, .264), g(x, 1.228, .172)], .024);
    }
    for (const h of [.556, .918, 1.134]) box(g, k.dark, 0, h, .243, 1.227, .028, .033);
    box(f, trim, s * 2.992, 4.681, .117, 2.728, .733, .284);
    for (const [h, t] of [[4.351, .104], [4.959, .118], [5.076, .103]]) {
      const span = h < 4.39 ? 4.238 : 4.407;
      box(f, relief, s * (1.622 + span / 2), h, .196, span, t, .362);
    }
  }
  pediment(k, f);
}
