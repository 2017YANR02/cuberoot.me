import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Office } from './space-shanghai-banks31-shiliupu-kit';

// Slope the two tiled planes and the short gable returns together. The
// north service building and the tea room have different proportions.
export function cottageRoof(k: Office, f: Face, tile: Members, w: number, d: number,
  eave: number, rise: number, lip: number) {
  const ridge = k.roof, a = w / 2 + lip, b = d / 2 + lip;
  box(f, tile, 0, eave - .159, 0, a * 2 + .034, .33, b * 2 + .011);
  const p = (x: number, z: number) => f(x, eave + rise * (1 - Math.abs(x) / a), z);
  const count = Math.ceil(b * 2 / .263);
  for (const s of [-1, 1]) {
    tile.quad(p(0, b * s), p(a * s, b * s), p(a * s, -b * s), p(0, -b * s));
    tile.triangle(p(-a * s, b * s), p(a * s, b * s), p(0, b * s));
    const face = shift(f, 0, s * b, s > 0 ? 0 : Math.PI);
    for (const r of [-1, 1]) {
      const x = a * r;
      tile.strut(face(0, eave + rise, 0), face(x, eave, 0), .212, 5);
      ridge.strut(face(0, eave + rise + .114, 0), face(x, eave + .114, 0), .154, 5);
    }
    for (let i = 0; i < count; i++) {
      const z = b * (2 * (i + .5) / count - 1);
      const h = .025 + .008 * Math.cos(i * 2.109);
      (i % 3 ? tile : ridge).strut(f(a * s, eave + h, z), f(0, eave + rise + h, z), .096, 5);
    }
    box(f, tile, s * a, eave - .026, 0, .232, .337, b * 2 + .354);
    for (const i of [-1, 1]) {
      const g = shift(f, s * a, i * b);
      box(g, tile, 0, eave - .234, 0, .264, .559, .328);
      box(g, ridge, 0, eave + .178, 0, .367, .084, .432);
      tile.strut(g(0, eave - .376), g(-s * lip, eave - .919, -i * lip), .201, 5);
    }
  }
  tile.strut(p(0, b + .129), p(0, -b - .129), .279, 7);
}
