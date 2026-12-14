import { ivyDisplayState } from '@cuberoot/puzzle-solvers/ivy';

// Hold the completed face down. Read where the top sticker on L and R
// points, then the home faces of the three centers visible at U, F and R.
// The two unseen centers have only one order consistent with even parity.
export function readIvyFinish(setup: string): string {
  const { petals, centers } = ivyDisplayState(setup);
  if (centers[5] !== 5 || petals[2][5] !== 5 || petals[3][5] !== 5) {
    throw new Error('An Ivy finish requires a solved D face');
  }
  const faces = 'URFBLD';
  const corners = [petals[1].indexOf(0), petals[0].indexOf(0)];
  return [...corners, centers[0], centers[2], centers[1]].map(face => faces[face]).join('');
}

export function printIvyReading(reading: string) {
  return reading.slice(0, 2) + ' / ' + reading.slice(2);
}

type Finish = { setup: string; depth: number; solutions: string[] };
let index: ReadonlyMap<string, Finish> | undefined;

// This is CubeRoot's practice index, independent of the five reconstructions.
// Each edge costs one 120-degree turn. Map insertion order gives a FIFO
// traversal, so all ties at depth n arrive before we extend depth n + 1.
export function ivyFinishIndex(): ReadonlyMap<string, Finish> {
  if (index) return index;
  const rows = new Map<string, Finish>();
  rows.set(readIvyFinish(''), { setup: '', depth: 0, solutions: [''] });
  for (const row of rows.values()) {
    for (const move of ["R'", 'R', "L'", 'L']) {
      const setup = (row.setup + ' ' + move).trim();
      const key = readIvyFinish(setup);
      const depth = row.depth + 1;
      const previous = rows.get(key);
      if (previous && previous.depth < depth) continue;
      const inverse = move.endsWith("'") ? move[0] : move + "'";
      const solutions = row.solutions.map(rest => (inverse + ' ' + rest).trim());
      if (previous) previous.solutions.push(...solutions);
      else rows.set(key, { setup, depth, solutions });
    }
  }
  index = rows;
  return index;
}
