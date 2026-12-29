import type { SquareMotion } from './square-motion';

export interface SquareStep {
  before: Uint8Array;
  after: Uint8Array;
  a: number;
  b: number;
  /** Sample where the layer turn crosses its midpoint. */
  at: number;
  margin: number;
}

export interface SquarePath {
  cuts: number[];
  steps: SquareStep[];
  paths: number;
  score: number;
  alternatives: number;
}

export function rangeOf(motion: SquareMotion, cuts: number[], j: number) {
  const begin = j ? cuts[j - 1] + 1 : motion.start;
  const finish = j < cuts.length ? cuts[j] : motion.end + 1;
  return { begin, finish };
}

export function probes(begin: number, finish: number, limit = 6) {
  const n = finish - begin, count = Math.min(n, limit);
  return Array.from({ length: count }, (_, k) => begin + Math.floor(n * (k + .5) / count));
}
