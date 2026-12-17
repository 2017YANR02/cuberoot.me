import type { CubieCube } from '../cube_facelet';
import { FACE_EDGES, f2lSlots, type FaceIdx } from '@cuberoot/puzzle-solvers/cross-trainer/model';

export const solvedEdge = (cube: CubieCube, edge: number) => cube.ep[edge] === edge && cube.eo[edge] === 0;
export const solvedCorner = (cube: CubieCube, corner: number) => cube.cp[corner] === corner && cube.co[corner] === 0;

/** A half-slot goal needs a piece in a different slot from every counted pair.
 * Two incomplete slots do not make another complete pair. */
export function stageProgress(cube: CubieCube, face: FaceIdx) {
  const crossEdges = FACE_EDGES[face].filter(edge => solvedEdge(cube, edge)).length;
  const slots = f2lSlots(face).map(({ name, corner, edge }) => ({
    name, corner: solvedCorner(cube, corner), edge: solvedEdge(cube, edge),
  }));
  const complete = slots.filter(slot => slot.corner && slot.edge).length;
  const half = slots.some(slot => slot.corner !== slot.edge);
  return { crossEdges, slots, complete, level: complete + (half ? 0.5 : 0) };
}
