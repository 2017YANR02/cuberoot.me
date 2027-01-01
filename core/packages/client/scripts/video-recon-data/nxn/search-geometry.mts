import { cubeGeometry, rigidOrientations } from '../../../lib/video-recon/multi/cube-geometry.ts';
import { assert } from './job.mts';

function geometry(order: number) {
  const puzzle = cubeGeometry(order);
  const rotations = rigidOrientations(puzzle);
  const turns = new Map(puzzle.turns.map(t => [t.token, t]));
  return { puzzle, rotations, turns };
}

// Only invariant geometry is reusable. No observations or hypotheses from
// previous jobs may enter a new search.
const models = new Map<number, ReturnType<typeof geometry>>();
export function searchGeometry(order: number) {
  assert(Number.isInteger(order) && order >= 4 && order <= 7);
  if (!models.has(order)) models.set(order, geometry(order));
  return models.get(order)!;
}
