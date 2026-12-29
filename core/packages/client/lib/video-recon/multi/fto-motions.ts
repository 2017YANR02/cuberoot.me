import { composeGrip, ftoActions, ftoGrips, relativeAction, undoGrip } from './fto-actions';
import { fto } from './fto-observation';
import type { Turn } from './geometry';

function motion(action: number, grip: number, price: number, wide?: Turn) {
  const to = ftoActions[action].to.map(i => ftoGrips[grip].to[i]);
  const inverse = new Uint16Array(to.length);
  to.forEach((j, i) => inverse[j] = i);
  return { to, inverse, action, grip, price, wide };
}

// The first 25 entries are a hold and the face/slice turns. An entire
// regrip has no puzzle action. A wide turn is the opposite cap together
// with a regrip, verified on every sticker against simulator geometry.
export const ftoMotions = [
  ...ftoActions.map((_, i) => motion(i, 0, 1)),
  ...ftoGrips.slice(1).map((_, i) => motion(0, i+1, 2)),
  ...fto.turns.filter(t => t.token.includes('w')).map(turn => {
    for (const [i, cap] of ftoActions.entries()) {
      const grip = ftoGrips.findIndex(g => cap.to.every((j, k) => g.to[j] === turn.to[k]));
      if (grip >= 0) return motion(i, grip, 1.7, turn);
    }
    throw new Error('Missing physical FTO wide turn ' + turn.token);
  }),
];

export function physicalLayer(index: number, grip: number) {
  const movement = ftoMotions[index];
  const action = relativeAction[grip][movement.action];
  if (!movement.wide) return ftoActions[action];
  const wide = ftoMotions.find(m => m.wide && m.action === action)?.wide;
  if (!wide) throw new Error('Missing FTO wide turn in playback grip');
  return wide;
}

/** Resolve each camera-frame transition into one common naming frame.
 * The known grip is at the beginning for forward search, at the end for
 * reverse search. This conversion does not use any scramble moves. */
export function nameFtoMotions(turns: { action: number }[], anchor: number, forward: boolean) {
  const grips: number[] = [];
  if (forward) {
    grips.push(anchor);
    for (const { action } of turns) grips.push(composeGrip[grips[grips.length-1]][ftoMotions[action].grip]);
  } else {
    grips[turns.length] = anchor;
    for (let i = turns.length - 1; i >= 0; i--) {
      const change = ftoMotions[turns[i].action].grip;
      grips[i] = composeGrip[grips[i+1]][undoGrip[change]];
    }
  }
  const moves = turns.map(({ action }, i) => relativeAction[grips[i]][ftoMotions[action].action]);
  return { grips, moves };
}
