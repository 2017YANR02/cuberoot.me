import { Alg } from 'cubing/alg';
import { J_ALG, LEFT, LEFT_SUNE, MIDDLE_LEFT, MIDDLE_RIGHT, RIGHT, RIGHT_SUNE } from './content';

export function opensOnLeft(alg: string): boolean {
  return sideTurn(new Alg(alg).expand().toString().split(/\s+/)[0]) === 'L';
}

export function sideTurn(move: string): 'L' | 'R' | undefined {
  if (/^L(?:\d+)?'?$/.test(move)) return 'L';
  if (/^R(?:\d+)?'?$/.test(move)) return 'R';
}

type Cue = { zh: string; en: string };
export type LblAlgMove = { notation: string; cue: Cue; index: number };
const cue = (zh: string, en: string): Cue => ({ zh, en });
const up = cue('上', 'Up');
const hook = cue('勾', 'Hook');
const down = cue('下', 'Down');
const back = cue('回', 'Back');
const doubleFlick = cue('连拨', 'Double flick');
const insertionFlicks: Record<string, Cue> = {
  [MIDDLE_RIGHT]: cue('右手拨', 'Right-hand flick'),
  [MIDDLE_LEFT]: cue('左手拨', 'Left-hand flick'),
};
const trigger = [up, hook, down, back];
const sune = [up, hook, down, hook, up, doubleFlick, down];
const singleMoves: Record<string, Cue> = {
  R: up, "L'": up, "R'": down, L: down,
  U: cue('左', 'Left'), "U'": cue('右', 'Right'),
  U2: doubleFlick, R2: cue('上上', 'Up twice'),
  F: cue('压', 'Lower'), "F'": cue('提', 'Lift'),
  f: cue('双压', 'Lower two'), "f'": cue('双提', 'Lift two'),
  y: cue('左转体', 'Rotate left'), "y'": cue('右转体', 'Rotate right'),
  d: cue('对齐', 'Match colors'), "d'": cue('对齐', 'Match colors'), d2: cue('对齐', 'Match colors'),
};

// Match complete taught sequences before individual moves. U/U′ mean 勾 or 回
// within a trigger; they must not receive those names globally.
const sequences = [
  { moves: RIGHT_SUNE.split(' '), cues: sune },
  { moves: LEFT_SUNE.split(' '), cues: sune },
  { moves: RIGHT.split(' '), cues: trigger },
  { moves: LEFT.split(' '), cues: trigger },
];

/** Presentation only: the player and practice checker retain the original alg. */
export function getLblAlgGroups(step: string, alg: string): LblAlgMove[][] {
  const moves = new Alg(alg).expand().toString().split(/\s+/).filter(Boolean);
  const makeGroup = (start: number, length: number, cues?: Cue[]) =>
    moves.slice(start, start + length).map((notation, offset) => ({
      notation, index: start + offset, cue: cues?.[offset] ?? singleMoves[notation] ?? cue(notation, notation),
    }));

  // Group the taught J algorithm into three phrases, followed by a separate top alignment.
  if (step === 'corner-position') {
    const body = J_ALG.split(' ');
    const groups: LblAlgMove[][] = [];
    for (let start = 0; start < moves.length;) {
      if (body.every((move, offset) => moves[start + offset] === move)) {
        groups.push(makeGroup(start, 4), makeGroup(start + 4, 4, trigger), makeGroup(start + 8, body.length - 8));
        start += body.length;
      } else {
        const alignment = start === moves.length - 1;
        groups.push(makeGroup(start, 1, [alignment ? cue('顶层对齐', 'Align the top') : cue('眼放左', 'Headlights to the left')]));
        start++;
      }
    }
    return groups;
  }

  const insertionFlickAfterAlignment = step === 'middle' ? insertionFlicks[alg.replace(/^U'? /, '')] : undefined;
  const groups: LblAlgMove[][] = [];
  for (let start = 0; start < moves.length;) {
    const sequence = sequences.find(item => item.moves.every((move, offset) => moves[start + offset] === move));
    const length = step === 'cross' && start >= 3
      ? Math.min(3, moves.length - start) : sequence?.moves.length ?? 1;
    const preparation = /^U(?:2|')?$/.test(moves[start])
      && ((['corners', 'yellow-face', 'sune-learning'].includes(step) && start === 0) || step === 'yellow-cross'
        || (step === 'middle' && start === 0 && (insertionFlickAfterAlignment || /^d(?:2|')?$/.test(moves[1]))));
    const wallPlacement = step === 'edge-position' && start === 0 && /^y(?:2|')?$/.test(moves[start]);
    const finalAlignment = step === 'edge-position' && start === moves.length - 1 && /^U(?:2|')?$/.test(moves[start]);
    const insertionFlick = step === 'middle' && start === 0 ? insertionFlicks[alg]
      : start === 1 ? insertionFlickAfterAlignment : undefined;
    groups.push(makeGroup(start, length, sequence?.cues
      ?? (insertionFlick ? [insertionFlick]
        : wallPlacement ? [cue('转体调整', 'Reorient')]
        : finalAlignment ? [cue('顶层对齐', 'Align the top')]
          : preparation ? [cue('转顶层', 'Turn top')] : undefined)));
    start += length;
  }
  return groups;
}

/** Only complete taught algorithms label the third practice row. */
export function getLblPracticeSegments(moves: LblAlgMove[]) {
  const named = [
    { alg: J_ALG, name: cue('J公式', 'J algorithm') },
    { alg: RIGHT_SUNE, name: cue('右小鱼', 'Right Sune') },
    { alg: LEFT_SUNE, name: cue('左小鱼', 'Left Sune') },
    { alg: RIGHT, name: cue('右公式', 'Right trigger') },
    { alg: LEFT, name: cue('左公式', 'Left trigger') },
  ].map(item => ({ ...item, tokens: item.alg.split(' ') }));
  const segments: { moves: LblAlgMove[]; name?: Cue }[] = [];
  for (let i = 0; i < moves.length;) {
    const match = named.find(item => item.tokens.every((token, offset) =>
      moves[i + offset]?.notation === token && moves[i + offset].index === moves[i].index + offset));
    if (match) {
      segments.push({ moves: moves.slice(i, i + match.tokens.length), name: match.name });
      i += match.tokens.length;
    } else {
      const previous = segments.at(-1);
      if (previous && !previous.name) previous.moves.push(moves[i]);
      else segments.push({ moves: [moves[i]] });
      i++;
    }
  }
  return segments;
}
