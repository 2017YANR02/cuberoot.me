import { createParser } from 'nuqs';
import type { GripName, HandSide } from '../engine/hands/handsRig';

export type Regrips = Record<number, Partial<Record<HandSide, GripName | 'hold'>>>;

const values = ['home', 'up', 'down', 'half', 'halfDown', 'hold'] as const;
export const regrips = createParser<Regrips>({
  parse(text) {
    const edits: Regrips = {};
    if (!text) return edits;
    for (const part of text.split('.')) {
      const match = /^([1-9]\d{0,2})([LR])([0-5])$/.exec(part);
      if (!match) return null;
      const i = Number(match[1]) - 1;
      const hand = match[2] as HandSide;
      if (edits[i]?.[hand]) return null;
      edits[i] = { ...edits[i], [hand]: values[+match[3]] };
    }
    return edits;
  },
  serialize(edits) {
    return Object.entries(edits).flatMap(([i, edit]) => (['L', 'R'] as const).flatMap(side => {
      const grip = edit[side];
      return grip ? [(+i + 1) + side + values.indexOf(grip)] : [];
    })).join('.');
  },
  eq: (a, b) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([i, edit]) =>
    edit.L === b[+i]?.L && edit.R === b[+i]?.R),
});

export function editGrip(edits: Regrips, i: number, side: HandSide, grip?: GripName | 'hold') {
  const next = { ...edits, [i]: { ...edits[i] } };
  if (grip) next[i][side] = grip;
  else delete next[i][side];
  if (!Object.keys(next[i]).length) delete next[i];
  return next;
}
