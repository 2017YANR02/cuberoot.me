import { box } from './space-shanghai-bund-bfc-kit';
import type { Lane, Terrace } from './space-shanghai-banks31-shiliupu-lane-kit';

// Ridge parallel to the street. The dark pantiles are laid on laths
// with an oversail. The later red-tile replacements have shorter eaves.
export function tiledRoof(k: Lane, t: Terrace, eave: number, rise: number, red = false,
  lip = red ? .21 : .449, divisions = 0, end = .066) {
  const { centre: f, w, d } = t;
  const tile = red ? k.terra : k.slate, ridge = red ? k.red : k.roof;
  const a = w / 2 + end, b = d / 2 + lip;
  const bottom = eave - .102, top = eave + rise;
  const p = (x: number, z: number, h = 0) => f(x, top - Math.abs(z) * rise / b + h, z);
  box(f, k.stain, 0, bottom + .031, 0, 2 * a - .023, .138, 2 * b - .061);
  for (const s of [-1, 1]) {
    const x = a * s, z = b * s;
    tile.quad(p(-x, z), p(x, z), p(x, 0), p(-x, 0), 0, 0, b, w);
    k.brick.triangle(p(x, -z), p(x, 0), p(x, z));
    box(f, tile, 0, eave - .028, z, 2 * a + .042, .128, .083);
    box(f, k.iron, 0, eave - .106, z + .025 * s, 2 * a + .047, .091, .129);
    const count = Math.ceil(w / (red ? .429 : .336));
    for (let i = 1; i < count; i++) {
      const u = w * (i / count - .5) * s;
      ridge.quad(p(u - .037 * s, z, .026), p(u + .037 * s, z, .026),
        p(u + .037 * s, 0, .026), p(u - .037 * s, 0, .026));
    }
    for (let j = 0; j <= divisions + 1; j++) {
      // Brick firebreaks interrupt the ridge. Each end of a terrace
      // is finished with lighter coping on the verge, above the render.
      const u = a * (2 * j / (divisions + 1) - 1), h = j && j <= divisions ? .267 : .096;
      k.brick.strut(p(u, z, -.043), p(u, 0, -.043), .207, 4, h * 2 + .149);
      ridge.strut(p(u, z, h), p(u, 0, h), .266, 4, .119);
    }
  }
  tile.strut(f(-a - .052, top + .049, 0), f(a + .052, top + .049, 0), .219, 7);
}

export function stack(k: Lane, t: Terrace, x: number, z: number, y: number) {
  const f = t.centre;
  box(f, k.brick, x, y - .491, z, .472, 1.548, .421);
  box(f, k.stain, x, y + .241, z, .551, .078, .552);
  box(f, k.terra, x, y + .389, z, .381, .247, .334);
  box(f, k.iron, x, y + .50, z, .207, .037, .182);
}
