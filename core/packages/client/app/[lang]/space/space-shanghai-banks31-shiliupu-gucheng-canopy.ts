import type { Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import { teaColumns } from './space-shanghai-banks31-shiliupu-gucheng-west-plan';
import type { Office } from './space-shanghai-banks31-shiliupu-kit';

// Keep the open centre, plank ceiling and ridged outer slopes concentric.
// The outer edge extends 41 cm past the longest line of columns.
export function canopy(k: Office, f: Face, wood: Members, cedar: Members, tile: Members) {
  const n = teaColumns.length;
  const opening = .393, ridge = .745;
  const p = (i: number, t: number, h: number) => {
    const [x, d] = teaColumns[i % n];
    return f(x * t, h, d * t);
  };
  for (let j = 0; j < n; j++) {
    const [x, d] = teaColumns[j];
    k.pavingBlock(f, k.dark, x, .072, d, .214, .214);
    wood.strut(f(x, .046, d), f(x, 2.968, d), .154, 9);
    for (const y of [.108, 2.796]) cedar.strut(f(x, y, d), f(x, y + .078, d), .192, 9);
    const u = j + 1;
    const eave = 1.118;
    for (const [a, b, top, bottom] of [[eave, ridge, 2.962, 3.411], [ridge, opening, 3.411, 3.078]]) {
      tile.quad(p(j, a, top), p(j, b, bottom), p(u, b, bottom), p(u, a, top));
      tile.strut(p(j, a, top), p(j, b, bottom), .078, 5);
      for (let i = 1; i <= 6; i++) {
        const t = a + (b - a) * i / 7, h = top + (bottom - top) * i / 7;
        const v = (b - a) / 31;
        k.dark.quad(p(j, t, h), p(j, t + v, h + .046), p(u, t + v, h + .046), p(u, t, h));
        tile.quad(p(j, t + v, h + .046), p(j, t + 2 * v, h + .016),
          p(u, t + 2 * v, h + .016), p(u, t + v, h + .046));
      }
    }
    // The bottom is finished in timber and is visible from both paths.
    cedar.quad(p(j, eave, 2.824), p(u, eave, 2.824), p(u, opening, 2.824), p(j, opening, 2.824));
    for (let t = 0; t < 14; t++) {
      const r = opening + .0469 * (t + .67);
      wood.quad(p(j, r, 2.817), p(j, r + .013, 2.817), p(u, r + .013, 2.817), p(u, r, 2.817));
    }
    wood.quad(p(j, eave, 2.824), p(j, eave, 2.962), p(u, eave, 2.962), p(u, eave, 2.824));
    cedar.quad(p(u, opening, 2.824), p(u, opening, 3.078), p(j, opening, 3.078), p(j, opening, 2.824));
    k.dark.strut(p(j, eave, 2.967), p(u, eave, 2.967), .062, 5);
    k.dark.strut(p(j, opening, 3.081), p(u, opening, 3.081), .069, 5);
    k.dark.strut(p(j, ridge, 3.412), p(u, ridge, 3.412), .096, 5);
    wood.strut(p(j, 1.029, 2.81), p(j, opening, 2.81), .127, 5);
    if (j % 3 === 1) {
      box(f, cedar, x * .706, 2.756, d * .706, .328, .117, .194);
      box(f, k.warm, x * .706, 2.692, d * .706, .265, .041, .152);
    }
  }
}
