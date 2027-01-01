import { digit } from './space-shanghai-banks31-laobaidu-glyphs';
import { both, drain, sash, type PudianKit } from './space-shanghai-banks31-laobaidu-pudian-kit';
import { eaves, firstFloor, gate, pitch, stairs, type PudianRow } from './space-shanghai-banks31-laobaidu-pudian-plan';
import { cage } from './space-shanghai-banks31-laobaidu-windows';
import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

function portal(k: PudianKit, f: Face, no: number) {
  const { box, ivory, stone, aluminium, charcoal, enamel, lamp, pane } = k;
  const h = 2.891;
  for (let j = 0; j < 3; j++) {
    const depth = gate.depth - .261 * j;
    box(stone, f, 0, j ? firstFloor * j / 3 : -.372, depth / 2, gate.width - j * .063,
      j ? firstFloor / 3 : .372 + firstFloor / 3, depth);
  }
  box(charcoal, f, 0, firstFloor, .047, 2.097, 2.429, .161);
  for (const s of both) {
    const x = s * .461;
    box(ivory, f, s * 1.14, firstFloor, .114, .289, h - firstFloor, .422);
    box(stone, f, s * 1.14, firstFloor, .142, .322, .693, .436);
    box(aluminium, f, x, firstFloor + .022, .123, .889, 2.196, .072);
    sheet(pane, f, firstFloor + .571, 2.643, x - .381, x + .381, .174, no, 0, no + 1, 1);
    sheet(charcoal, f, firstFloor + .093, firstFloor + .496, x - .361, x + .361, .169);
    for (let i = -2; i <= 2; i++)
      sheet(charcoal, f, 1.042, 2.653, x - .014 + i * .127, x + .016 + i * .127, .202);
    for (const y of [1.351, 2.332]) sheet(enamel, f, y, y + .058, x - .384, x + .384, .219);
    box(aluminium, f, .143 * s, 1.261, .25, .051, .613, .093);
  }
  box(stone, f, 0, h, .542, gate.width + .264, .236, 1.251);
  box(ivory, f, 0, h + .184, .558, gate.width + .427, .117, 1.318);
  box(lamp, f, 0, h - .079, .651, .962, .084, .188);
  const u = 1.763, y = 2.437;
  box(enamel, f, u, y - .206, .072, .64, .408, .134);
  for (const s of both) {
    sheet(ivory, f, y + s * .178 - .01, y + s * .178 + .01, u - .293, u + .293, .155);
    sheet(ivory, f, y - .176, y + .172, u + s * .286 - .009, u + s * .286 + .009, .157);
  }
  for (const [i, c] of [...String(no)].entries()) {
    const a = u + (no < 10 ? 0 : (i - .5) * .183);
    if (c === '1') sheet(ivory, f, y - .121, y + .126, a - .012, a + .014, .177);
    else digit(ivory, f, +c, a, y, .171, .266);
  }
  // Mailboxes and wall bell below the unit number.
  box(aluminium, f, u, .946, .117, .731, .796, .261);
  for (let i = 0; i < 4; i++)
    sheet(charcoal, f, 1.066 + i * .192, 1.094 + i * .192, u - .263, u + .271, .258);
  box(enamel, f, .979, 1.518, .351, .136, .329, .093);
  sheet(ivory, f, 1.737, 1.789, .941, 1.016, .408);
}

export function northDoors(k: PudianKit, row: PudianRow) {
  const { ivory, charcoal, pane, at } = k;
  for (const { u, d, w, no } of stairs(row)) {
    const f = at(u, d, Math.PI);
    portal(k, f, no);
    const offset = w * .347;
    drain(k, f, -.936, eaves - .16);
    for (let i = 0; i < 6; i++) {
      const y = firstFloor + i * pitch;
      const n = no * 6 + i;
      if (i > 0) {
        const a = y + .418;
        sheet(charcoal, f, a, a + 1.749, -.718, .718, .027);
        sheet(pane, f, a + .058, a + 1.687, -.643, .643, .041, n, 0, n + 2, 1);
        sheet(ivory, f, a, a + 1.744, -.029, .029, .082);
        for (const h of [.127, 1.147]) sheet(ivory, f, a + h, a + h + .052, -.692, .692, .091);
      }
      for (const s of both) {
        const width = w > 9 ? 1.591 : 1.227;
        sash(k, f, s * offset, y + .906, width, 1.495, n + 5 + s, (n + s) % 9 === 0 && i > 1);
        if (!i) cage(k, f, s * offset, y + .889, width + .084, 1.573);
      }
    }
    for (const s of both) {
      const x = s * (offset - 1.074);
      for (let j = 0; j < 3; j++) {
        const v = 4.165 + pitch * j * 2;
        sheet(charcoal, f, v, v + .492, x - .177, x + .174, .037);
        for (const t of [0, .151, .304]) sheet(ivory, f, v + t + .069, v + t + .123, x - .166, x + .169, .071);
      }
    }
  }
}
