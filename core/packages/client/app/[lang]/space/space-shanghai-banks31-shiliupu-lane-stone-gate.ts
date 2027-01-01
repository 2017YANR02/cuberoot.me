import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { arch, disk, tympanum } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';

// Carved stone heads over black double leaves, after the old city lane
// photographs. The narrow version fits the space between two return walls.
export function stoneGate(k: Lane, f: Face, width: number, blocked = false) {
  const half = Math.min(.948, (width - .926) / 2), pier = half + .134;
  const rise = .369 + .461 * half, lintel = 3.178;
  const { lime, brick, iron, stain, shutter, roof } = k;
  k.pavingBlock(f, roof, 0, .083, .146, 2 * pier + .421, .479);
  box(f, iron, 0, 1.514, .039, 2 * half + .109, 2.936, .129);
  for (const s of [-1, 1]) {
    const edge = shift(f, s * pier, .064);
    k.pavingBlock(edge, brick, 0, 2.924, .082, .284, .289);
    k.pavingBlock(edge, roof, 0, .591, .096, .346, .329);
    cap(edge, lime, 0, 1.639, .217, .217, 2.158, .151);
    for (const h of [.568, 2.534, 2.664, 2.82]) {
      const w = h === 2.664 ? .304 : .367;
      box(edge, h === 2.664 ? brick : lime, 0, h, .138, w, .084, w);
    }
    for (const u of [-.069, .069]) sheet(brick, edge, .687, 2.438, u - .012, u + .012, .297);
    box(edge, brick, 0, 3.095, .112, .327, .481, .344);
    box(edge, roof, 0, 3.296, .116, .433, .134, .421);
    const leaf = shift(f, s * half / 2, .113);
    if (blocked) {
      sheet(shutter, leaf, .077, 2.681, -.489 * half, .489 * half, .016);
      for (const h of [.619, 1.917]) sheet(brick, leaf, h, h + .039, -.484 * half, .484 * half, .035);
    } else {
      for (let j = 0; j < 5; j++) {
        const u = half * (j - 2) * .192;
        sheet(k.slate, leaf, .113, 2.684, u - .09 * half, u + .09 * half, .017);
      }
      for (const h of [.284, 2.374]) box(leaf, stain, 0, h, .042, .963 * half, .117, .067);
      const handle = shift(f, .157 * s, .173);
      disk(handle, roof, 1.181, .003, .084, 12);
      arch(handle, k.brick, 1.105, .017, .121, .069, .017, .035, 10, true);
    }
  }
  box(f, lime, 0, 2.901, .153, 2 * half + .137, .36, .339);
  box(f, brick, 0, lintel - .083, .124, 2 * pier + .326, .174, .377);
  box(f, roof, 0, lintel + .023, .136, 2 * pier + .537, .122, .423);
  const a = pier - .022;
  tympanum(f, brick, lintel, 2 * a, rise, .146);
  arch(f, lime, lintel, .063, 2 * a, rise, .147, .255, 16);
  arch(f, roof, lintel, .078, 2 * a + .268, rise + .134, .061, .277, 16);
  for (let i = 1; i < 14; i++) {
    const angle = i * Math.PI / 14;
    const x = Math.cos(angle), y = Math.sin(angle);
    lime.strut(f(.127 * x, lintel + .112 * y, .212), f(a * x, lintel + rise * y, .212), .035);
  }
  disk(f, lime, lintel + .129, .249, .146, 14);
  disk(f, brick, lintel + .128, .27, .085, 12);
}
