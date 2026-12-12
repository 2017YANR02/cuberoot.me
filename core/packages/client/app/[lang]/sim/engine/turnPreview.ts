import { applyAnimFrame, type PieceAnim } from './pieceAnim';

export interface TurnPreview {
  seek(progress: number): void;
  release(): void;
  resume?(ticks: number, instant: boolean): boolean;
}

/** Use the tween plans without committing a move or modifying history.
 * A compound FTO token can rotate the same pivot more than once. */
export function previewPieceTurns(cube: { beginMove(move: unknown): PieceAnim[] }, moves: readonly unknown[]): TurnPreview {
  const plans: PieceAnim[][] = [];
  function release() {
    for (let i = plans.length - 1; i >= 0; i--) applyAnimFrame(plans[i], 0);
  }
  for (const move of moves) {
    const plan = cube.beginMove(move);
    plans.push(plan);
    if (moves.length > 1) applyAnimFrame(plan, 1);
  }
  return {
    seek(progress) {
      if (plans.length > 1) release();
      const position = progress * plans.length;
      for (let i = 0; i < position; i++) applyAnimFrame(plans[i], position - i);
    },
    release,
  };
}
