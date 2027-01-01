import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';

// Surviving transoms, boards and railings sit in front of the sealed
// street openings. Keep some of the original upper lights exposed.
export function casement(k: Lane, f: Face, w: number, y: number, h: number,
  style: 'glass' | 'board' | 'bars' | 'blank', ornate = false) {
  const { iron, stain } = k;
  const half = w / 2, rail = y + h * .776;
  const closed = style === 'board' || style === 'blank';
  const cover = closed ? style === 'board' ? k.wood : k.shutter : k.glass;
  sheet(iron, f, y - .039, y + h + .059, -half - .066, half + .066, .026);
  sheet(cover, f, y, y + h, -half, half, .048, 0, 0, w, h);
  if (closed) {
    for (let j = 1; j < 5; j++) {
      const u = w * (j / 5 - .5);
      sheet(style === 'board' ? k.red : k.roof, f, y, y + h, u - .008, u + .009, .067);
    }
  } else {
    sheet(stain, f, rail - .035, rail + .048, -half, half, .071);
    for (const t of [-1, 1]) {
      const u = w * t / 6;
      sheet(stain, f, y, y + h, u - .034, u + .036, .077);
    }
    if (style === 'bars') {
      for (let j = -3; j <= 3; j++) {
        const u = w * j * .133;
        sheet(iron, f, y, y + h, u - .018, u + .018, .146);
      }
      for (const n of [.23, .64]) sheet(iron, f, y + h * n, y + h * n + .043, -half, half, .154);
    }
  }
  box(f, ornate ? k.lime : k.stain, 0, y - .042, .069, w + .217, .091, .186);
  if (!ornate) return;
  for (const s of [-1, 1]) cap(f, k.lime, s * (half + .095), y + h / 2, .047, .13, h + .102, .132);
  box(f, k.brick, 0, y + h + .123, .084, w + .417, .166, .231);
}

// Piers, lintels and old sandstone thresholds remain when the shutters
// have been blocked in. A few fronts retain the metal rolling door.
export function closedShop(k: Lane, f: Face, w: number, style: number) {
  const a = w / 2, roll = style % 5 === 0, top = style % 3 ? 2.719 : 2.476;
  const field = roll ? k.roof : style % 4 ? k.shutter : k.lime;
  box(f, k.stain, 0, 1.376, .045, w + .219, 2.768, .113);
  sheet(field, f, .071, top, -a, a, .121, 0, 0, w, top);
  if (roll) {
    for (let i = 1; i < 17; i++) {
      const y = top * i / 17;
      sheet(k.shutter, f, y, y + .027, -a, a, .136);
    }
    box(f, k.iron, 0, .187, .135, w + .038, .127, .125);
    cap(f, k.iron, 0, .562, .149, .21, .077, .094);
  } else if (style % 3 === 0) {
    sheet(k.glass, f, top, 2.721, -a, a, .116);
    for (let i = 1; i <= 6; i++) {
      const u = w * (i / 7 - .5);
      sheet(k.stain, f, top, 2.736, u - .028, u + .027, .157);
    }
    box(f, k.stain, 0, top + .017, .143, w + .031, .098, .125);
  } else {
    sheet(k.roof, f, .071, top - .019, -.024, .029, .137);
    for (const y of [.351, 1.939]) sheet(k.brick, f, y, y + .051, -a, a, .145);
  }
  for (const s of [-1, 1]) cap(f, k.brick, s * (a + .126), 1.412, .068, .165, 3.002, .192);
  box(f, k.lime, 0, 2.895, .089, w + .411, .281, .216);
  k.pavingBlock(f, k.brick, 0, .082, .144, w + .374, .398);
}

export function drain(k: Lane, f: Face, u: number, top: number, out: number) {
  const g = shift(f, u, .117);
  k.roof.chain([g(0, -.091, .212), g(0, .101), g(0, top - .602), g(0, top - .153, out - .104)], .131, 6);
  for (const y of [.289, top - 1.212]) box(g, k.iron, 0, y, -.017, .174, .073, .217);
}

export function grille(k: Lane, f: Face, x: number, y: number, span: number) {
  const g = shift(f, x, .029);
  for (const s of [-1, 1]) {
    const u = s * span / 2;
    k.iron.strut(g(u, y - .448), g(u, y, .581), .046);
    k.iron.strut(g(u, y + .934), g(u, y + .934, .581), .052);
    box(g, k.iron, u, y + .468, .572, .068, .989, .072);
  }
  box(g, k.roof, 0, y, .249, span + .131, .079, .672);
  box(g, k.slate, 0, y + .983, .256, span + .214, .107, .741);
  const n = Math.round(span / .131);
  for (let i = 1; i < n; i++) {
    const u = (i / n - .5) * span;
    sheet(k.iron, g, y, y + .959, u - .012, u + .015, .579);
  }
  sheet(k.iron, g, y + .457, y + .504, -span / 2, span / 2, .592);
}
