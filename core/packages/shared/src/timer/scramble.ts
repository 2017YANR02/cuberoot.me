const FACES = ['U', 'D', 'L', 'R', 'F', 'B'] as const;
const SUFFIXES = ['', "'", '2'] as const;

const AXIS: Record<(typeof FACES)[number], number> = {
  U: 0,
  D: 0,
  L: 1,
  R: 1,
  F: 2,
  B: 2,
};

function randomIndex(length: number, rng: () => number): number {
  const value = rng();
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value >= 1) return length - 1;
  return Math.floor(value * length);
}

/**
 * Generates a canonical random-move face-turn sequence of the requested length.
 *
 * The candidate set is filtered before sampling, so even a deterministic or
 * stuck RNG cannot emit the same face twice or three moves on one axis.
 */
export function randomFaceMoves(count: number, rng: () => number, order = 3): string[] {
  const target = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const moves: string[] = [];
  let lastFace: (typeof FACES)[number] | undefined;
  let previousAxisFace: (typeof FACES)[number] | undefined;

  for (let index = 0; index < target; index++) {
    const candidates = FACES.filter((face) => (
      face !== lastFace
      && !(order === 1 && lastFace && AXIS[face] === AXIS[lastFace])
      && !(lastFace !== undefined && AXIS[face] === AXIS[lastFace] && face === previousAxisFace)
    ));
    const face = candidates[randomIndex(candidates.length, rng)];
    const depth = order < 4 ? 1 : 1 + randomIndex(Math.floor(order / 2), rng);
    const suffix = SUFFIXES[randomIndex(SUFFIXES.length, rng)];
    const turn = order === 1 ? ['y', 'x', 'z'][AXIS[face]]
      : depth === 1 ? face : `${depth > 2 ? depth : ''}${face}w`;
    moves.push(turn + suffix);
    previousAxisFace = lastFace !== undefined && AXIS[face] === AXIS[lastFace]
      ? lastFace
      : undefined;
    lastFace = face;
  }

  return moves;
}

// Simulator, scramble generator and timer share wide-turn notation and lengths.
export function randomMoveScrambleNxN(order: number, rng = Math.random): string {
  if (!Number.isInteger(order) || order < 1) return '';
  const length = order >= 5 ? 20 * (order - 2) : Math.max(20, 9 * order);
  return randomFaceMoves(length, rng, order).join(' ');
}

/** Generates the lightweight 20-move 3x3 scramble used by CubeRoot's timer. */
export function scramble333(rng: () => number): string {
  return randomFaceMoves(20, rng).join(' ');
}
