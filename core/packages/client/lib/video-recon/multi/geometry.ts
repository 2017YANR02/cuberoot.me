/** Physical sticker slots in simulator coordinates, Y up, +Z toward the solver.
 * A unit of length is one third of a standard cube's outer width. */
export type Vec3 = readonly [number, number, number];
export type PuzzleId = '222' | '333' | '444' | '555' | '666' | '777' | 'pyram' | 'skewb' | 'minx' | 'fto' | 'sq1';
export interface Slot {
  center: Vec3;
  normal: Vec3;
  /** Vertices of the visible sticker cap, cyclic winding. */
  vertices: readonly Vec3[];
}
export interface Spin {
  axis: Vec3;
  /** Signed right-handed angle in radians, from start to finish. */
  radians: number;
  /** Source indices, including any stickers that rotate in place. */
  slots: readonly number[];
}
export interface Turn {
  token: string;
  inverse: string;
  /** Preserve physical NxN layers when projecting a turn to reduced sticker slots. */
  cube?: { axis: number; mask: number; quarters: number; root: string };
  /** Source to destination permutation. */
  to: Uint16Array;
  spins: readonly Spin[];
  /** A whole puzzle reorientation. */
  rotation?: boolean;
  /** A setup-only or redundant move excluded from the default search. */
  setupOnly?: boolean;
  /** Shape-dependent gate, e.g. a blocked Square-1 slice. */
  legal?: (state: Uint8Array) => boolean;
}
export const EMPTY = 255;
export interface PuzzleGeometry {
  id: PuzzleId;
  /** Lowercase sRGB hex, no '#'. */
  palette: readonly string[];
  slots: readonly Slot[];
  /** Per-slot palette indices. Empty locations use EMPTY. */
  solved: Uint8Array;
  turns: readonly Turn[];
  /** Strict parser, rejects unknown notation and unsupported layer widths. */
  parse: (text: string) => string[];
}
export function applyTurn(state: Uint8Array, turn: Turn): Uint8Array {
  if (turn.legal && !turn.legal(state)) throw new RangeError('Blocked turn ' + turn.token);
  const next = new Uint8Array(state.length);
  for (let i = 0; i < state.length; i++) next[turn.to[i]] = state[i];
  return next;
}

export function playTurns(puzzle: PuzzleGeometry, sequence: string[], state: Uint8Array = puzzle.solved): Uint8Array {
  const turns = new Map(puzzle.turns.map(t => [t.token, t]));
  for (const token of sequence) {
    const turn = turns.get(token);
    if (!turn) throw new RangeError('Unknown turn ' + token);
    state = applyTurn(state, turn);
  }
  return state;
}
