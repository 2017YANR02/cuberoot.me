import { cubeGeometry } from './cube-geometry';
import type { PuzzleGeometry, PuzzleId } from './geometry';
import { polyGeometry } from './poly-geometry';
import { sq1Geometry } from './sq1-geometry';

export function puzzleGeometry(id: PuzzleId): PuzzleGeometry {
  switch (id) {
    case 'sq1': return sq1Geometry();
    case 'minx': case 'pyram': case 'skewb': case 'fto': return polyGeometry(id);
    default: return cubeGeometry(Number(id[0]));
  }
}
