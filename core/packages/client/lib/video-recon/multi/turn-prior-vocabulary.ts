import { orientedFaceColors } from '@cuberoot/shared/timer/cube-orientation';

// Only the reduced cube's outer turns. Both signs of a half turn reach
// the same state. The image likelihood still scores their paths separately.
export const outerTurns: readonly string[] = [...'URFDLB'].flatMap(face => [face, face + "'", face + '2']);
const ids = new Map<string, number>();
outerTurns.forEach((token, id) => {
  ids.set(token, id);
  if (token.endsWith('2')) ids.set(token + "'", id);
});
export const classes = outerTurns.length;
export const contexts = 1 + classes + classes * classes;
export const scale = 32;
export interface TurnPriorGrid { invariant: number[]; oriented: number[] }

export function outerTurnId(token?: string) {
  return token === undefined ? -1 : ids.get(token) ?? -1;
}

/** Relabel the whole window with one grip. For example, x U = F x. */
export function facePermutation(rotation: string) {
  const shown = orientedFaceColors(rotation);
  return outerTurns.map(token => outerTurnId(shown[token[0] as keyof typeof shown] + token.slice(1)));
}

const rotations = new Map<string, number[]>();
for (const axis of 'xyz') for (const suffix of ['', "'", '2', "2'"]) {
  const token = axis + suffix;
  rotations.set(token, facePermutation(token.replace("2'", '2')));
}

/** Row 0 is the marginal. The next 18 rows condition on one future
 * action. All remaining rows condition on two in playback order. */
export function turnContext(next?: string, after?: string) {
  const near = outerTurnId(next);
  const far = outerTurnId(after);
  if (near >= 0) return far < 0 ? 1 + near : 1 + classes + near * classes + far;
  // A rotation can be commuted past the following turn. A slice or a
  // wide turn is a boundary, never two invented outer turns.
  const rotation = next && rotations.get(next);
  return rotation && far >= 0 ? 1 + rotation[far] : 0;
}
