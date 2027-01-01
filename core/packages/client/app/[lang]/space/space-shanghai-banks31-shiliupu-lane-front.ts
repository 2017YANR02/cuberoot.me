import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { casement, closedShop, drain, grille } from './space-shanghai-banks31-shiliupu-lane-windows';

export function frontage(k: Lane, f: Face, width: number, top: number, bays: number,
  offset: number, finish: 'timber' | 'brick' | 'white', overhang = .353) {
  const step = width / bays, side = width / 2;
  const timber = finish === 'timber', wall = timber ? k.red : finish === 'brick' ? k.brick : k.lime;
  const band = timber ? k.stain : k.brick;
  // Overhanging plank-clad upper rooms over the older masonry shops.
  // Several sections have been covered in plain white render.
  box(f, wall, 0, (top + 3.211) / 2, overhang / 2, width - .025, top - 3.201, overhang);
  box(f, band, 0, 3.248, overhang * .501, width - .016, .184, overhang + .091);
  const g = shift(f, 0, overhang);
  box(g, band, 0, 4.051, .037, width - .014, .116, .117);
  box(g, band, 0, top - .208, .054, width - .006, .127, .145);
  for (let i = 0; i < bays; i++) {
    const j = i + offset, u = (i + .5 - bays / 2) * step;
    const bay = shift(f, u, 0), h = shift(g, u, 0);
    if (j % 7 === 3) {
      casement(k, bay, step * .482, .912, 1.598, 'bars', true);
      if (overhang > .295) grille(k, bay, .054, .913, step * .524);
    } else {
      closedShop(k, bay, step - (j % 4 === 0 ? 1.315 : .747), j);
    }
    const head = Math.min(5.865, top - .327);
    const shade = j % 6 === 1 ? 'glass' : j % 5 === 0 ? 'blank' : 'board';
    casement(k, h, step * (j % 3 ? .496 : .615), 4.178, head - 4.178, shade, finish === 'brick');
    if (timber) {
      for (const s of [-1, 1]) {
        const x = s * (step * .398);
        sheet(k.stain, h, 3.329, top - .075, x - .016, x + .015, .036);
      }
      for (let r = 1; r < 5; r++) {
        const x = step * (r / 5 - .5);
        sheet(k.stain, h, 3.337, 3.996, x - .012, x + .013, .043);
      }
    }
    const pier = shift(bay, -.481 * step + .045, 0);
    cap(pier, band, 0, 1.481, .069, .118, 3.385, .181);
    if (overhang > .249) band.strut(pier(0, 2.703, .079), pier(0, 3.178, overhang + .019), .091);
    cap(h, band, -.479 * step + .021, (3.336 + top) / 2, .022, .092, top - 3.363, .127);
  }
  if (width > 5.25) drain(k, f, side - .212, 3.231, overhang);
}

// Courtyard faces have small grilled lights and filled-in doors. These
// also handle the short gable ends tucked against the neighbouring roof.
export function rear(k: Lane, f: Face, width: number, top: number, n: number, seed: number,
  rich = false) {
  const step = width / n;
  box(f, k.brick, 0, .176, .021, width - .039, .862, .112);
  box(f, k.stain, 0, 3.209, .036, width + .016, .117, .152);
  for (let j = 0; j < n; j++) {
    const i = j + seed;
    const g = shift(f, step * (j + .5 - n / 2), 0);
    const a = Math.min(1.619, step * .496);
    if (rich) {
      if (i % 3 === 1) closedShop(k, g, Math.min(1.452, step * .587), i);
      else casement(k, g, a, .906, 1.551, i % 4 === 3 ? 'blank' : 'bars');
    } else {
      const door = i % 4 === 1, lo = door ? .011 : 1.023;
      sheet(k.stain, g, lo, 2.471, -a / 2 - .053, a / 2 + .053, .087);
      sheet(door ? k.shutter : k.glass, g, lo + .049, 2.413, -a / 2, a / 2, .106);
      sheet(k.iron, g, lo, 2.471, -.029, .033, .124);
      sheet(k.stain, g, 1.954, 2.007, -a / 2, a / 2, .128);
    }
    casement(k, g, a * .914, top - 2.335, 1.609,
      i % 7 === 1 ? 'board' : i % 4 ? 'glass' : 'blank', rich && i % 3 === 0);
  }
}
