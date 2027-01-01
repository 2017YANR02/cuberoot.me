import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';

// The grille is independent of the window. Its paired outriggers
// meet the brick reveals, leaving space for a projecting bottom rail.
function grille(k: Lane, f: Face, w: number, y: number, h: number, mesh: boolean) {
  const a = w / 2, d = mesh ? .248 : .163;
  for (const v of [y - .036, y + h]) {
    box(f, k.iron, 0, v, d, w + .114, .052, .053);
    if (mesh) for (const s of [-1, 1]) k.iron.strut(f(s * a, v, d), f(s * a, v, .039), .044);
  }
  const n = Math.ceil(w / .183);
  for (let i = 0; i <= n; i++) {
    const u = w * (i / n - .5);
    sheet(k.iron, f, y, y + h, u - .016, u + .016, d + .012);
  }
}

function sash(k: Lane, f: Face, w: number, low: number, high: number, seed: number) {
  const a = w / 2;
  const metal = seed % 4 ? k.frame : k.lime;
  const v = high - (seed % 2 ? .372 : .431);
  const shut = seed % 13 === 0;
  sheet(k.iron, f, low - .071, high + .064, -a - .072, a + .072, .027);
  sheet(shut ? k.shutter : k.glass, f, low, high, -a, a, .046, 0, 0, 3, 1);
  sheet(metal, f, v - .031, v + .031, -a, a, .084);
  const m = w < 1.47 ? 2 : 3;
  for (let i = 0; i <= m; i++) {
    const u = w * (i / m - .5);
    sheet(metal, f, low, high, u - .031, u + .031, .088);
  }
  cap(f, k.roof, 0, low - .062, .123, w + .209, .103, .233);
  if (shut || seed % 9 !== 4) return;
  const s = shift(f, -a, .132, .432);
  sheet(k.iron, f, low, v, -a, -a + w / m, .065);
  sheet(k.glass, s, low, v, 0, w / m, 0);
  box(s, metal, w / m, (low + v) / 2, 0, .054, v - low, .046);
  for (const y of [low, v]) cap(s, metal, w / m / 2, y, 0, w / m, .048, .046);
}

export function light(k: Lane, f: Face, w: number, y: number, high: boolean, seed: number, bars: boolean) {
  const low = y + (high ? 1.493 : .933), top = y + 2.426;
  sash(k, f, w, low, top, seed);
  if (bars) {
    grille(k, f, w + .066, low, top - low, y < .5);
    box(f, k.shutter, 0, top + .098, .082, w + .334, .137, .257);
  }
}

export function stair(k: Lane, f: Face, w: number, step: number, levels: number, eave: number) {
  box(f, k.brick, 0, (eave + .681) / 2, .053, w + .241, eave - .681, .166);
  for (let i = 1; i < levels; i++) {
    const y = i * step + .918;
    box(f, k.shutter, 0, y, .133, w - .102, 2.051, .123);
    const g = shift(f, 0, .175);
    sash(k, g, w - .343, y - .868, y + .817, 2);
    sheet(k.iron, g, y - .425, y - .371, -w / 2 + .13, w / 2 - .13, .101);
  }
  const l = w * .423;
  sheet(k.iron, f, .119, 2.548, -l, l, .183);
  sheet(k.glass, f, 2.136, 2.507, -l + .071, l - .071, .215);
  for (let i = -2; i <= 2; i++) {
    const x = l * i * .327;
    sheet(k.frame, f, 2.112, 2.528, x - .02, x + .02, .241);
  }
  box(f, k.frame, 0, 2.1, .222, l * 2, .069, .051);
  box(f, k.frame, 0, 1.094, .222, .064, 1.939, .077);
  for (const s of [-1, 1]) {
    const u = s * l;
    box(f, k.shutter, u, 1.224, .158, .158, 2.561, .352);
    box(f, k.frame, u / 2, 1.608, .188, l - .119, .926, .055);
    sheet(k.glass, f, 1.223, 1.987, u / 2 - l * .381, u / 2 + l * .381, .231);
    k.frame.strut(f(s * .098, .802, .247), f(s * .098, 1.104, .247), .041, 6);
    for (let i = 0; i < 4; i++) {
      const x = u / 2 + (i - 1.5) * l * .188;
      sheet(k.frame, f, .183, 1.097, x - .017, x + .017, .224);
    }
  }
  box(f, k.shutter, 0, 2.631, .227, w + .444, .148, .618);
  box(f, k.roof, 0, 2.713, .227, w + .527, .046, .653);
  k.pavingBlock(f, k.roof, 0, .163, .198, w + .201, .475);
}
