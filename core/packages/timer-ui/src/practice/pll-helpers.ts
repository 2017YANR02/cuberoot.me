// Ported from packages/client-vite/src/utils/pllHelpers.ts
import type { PllCaseInstance } from './scramble-generator';

export const PLL_LETTERS = ['A', 'E', 'F', 'G', 'H', 'J', 'N', 'R', 'T', 'U', 'V', 'Y', 'Z'] as const;

const PLL_LETTER_SET = new Set(PLL_LETTERS);
const SINGLE_LETTER_PLL_SET = new Set(['E', 'F', 'H', 'T', 'V', 'Y', 'Z']);
const TWO_LETTER_PLL_PREFIX_SET = new Set(['A', 'G', 'J', 'N', 'R', 'U']);

export const isPllLetter = (l: string): boolean => PLL_LETTER_SET.has(l as typeof PLL_LETTERS[number]);
export const isSingleLetterPll = (l: string): boolean => SINGLE_LETTER_PLL_SET.has(l);
export const isTwoLetterPllPrefix = (l: string): boolean => TWO_LETTER_PLL_PREFIX_SET.has(l);

export const validPllSuffixes: Record<string, string[]> = {
  A: ['a', 'b'],
  G: ['a', 'b', 'c', 'd'],
  J: ['a', 'b'],
  N: ['a', 'b'],
  R: ['a', 'b'],
  U: ['a', 'b'],
};

export const isHelpKey = (key: string): boolean =>
  new Set(['-', 'F1', '?', 's', 'S', '/']).has(key);

export const allPllCaseNames = new Set([
  'Aa', 'Ab', 'E', 'F', 'Ga', 'Gb', 'Gc', 'Gd',
  'H', 'Ja', 'Jb', 'Na', 'Nb', 'Ra', 'Rb',
  'T', 'Ua', 'Ub', 'V', 'Y', 'Z',
]);

export const D_TURN_OPTIONS = ['', 'd', 'd2', "d'"];
export const COLOR_SHIFTS = [0, 1, 2, 3];

export const CUBE_COLORS = ['white', 'yellow', 'blue', 'green', 'orange', 'red'] as const;
export const DEFAULT_ALLOWED_CROSS_COLORS = ['w'];

export const randomCrossColor = (allowed: string[]): string => {
  const a = allowed.length === 0 ? DEFAULT_ALLOWED_CROSS_COLORS : allowed;
  return randomElement(a);
};

export const randomElement = <T>(arr: T[]): T =>
  arr[Math.floor(Math.random() * arr.length)];

export const shuffle = <T>(arr: T[]): T[] => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const getRotationArray = (pllFirstLetter: string): string[] => {
  switch (pllFirstLetter) {
    case 'H': return [''];
    case 'N':
    case 'E':
    case 'Z': return ['', 'y'];
    default:  return ['', 'y', 'y2', "y'"];
  }
};

export const allPllKeys = (pllMap: Record<string, unknown>): string[] => {
  const plls = Object.keys(pllMap);
  const keys: string[] = [];
  for (const pll of plls) {
    const rots = getRotationArray(pll[0]);
    for (const rot of rots) {
      keys.push(`${pll}/${rot}`);
    }
  }
  return keys;
};

export const keyToCase = (
  key: string, dTurn: string, colorShift: number, crossColor: string
): PllCaseInstance => {
  const split = key.lastIndexOf('/');
  return { name: key.slice(0, split), rotation: key.slice(split + 1), dTurn, colorShift, crossColor };
};

export const caseToKey = (pllCase: PllCaseInstance): string =>
  `${pllCase.name}/${pllCase.rotation}`;

export const keysToCases = (
  keys: string[], allowedCrossColors: string[], includeNoAuf = true,
  turnOptions: string[] = D_TURN_OPTIONS,
): PllCaseInstance[] => {
  const dTurns = includeNoAuf ? turnOptions : turnOptions.slice(1);
  return keys.map((k) =>
    keyToCase(k, randomElement(dTurns), randomElement(COLOR_SHIFTS), randomCrossColor(allowedCrossColors))
  );
};

export interface RecognitionResult {
  pllCase: PllCaseInstance;
  started: string;
  finished: string;
  mistake: string;
}

export const resultTimeMs = (r: RecognitionResult): number =>
  new Date(r.finished).getTime() - new Date(r.started).getTime();

const isBetter = (r1: RecognitionResult, r2: RecognitionResult): boolean => {
  if (!r1.mistake && r2.mistake) return true;
  if (r1.mistake && !r2.mistake) return false;
  return resultTimeMs(r1) < resultTimeMs(r2);
};

export const resultsToEvalResults = (results: RecognitionResult[]): RecognitionResult[] => {
  const keyToWorst: Record<string, RecognitionResult> = {};
  for (const r of results) {
    const key = caseToKey(r.pllCase);
    if (!keyToWorst[key] || isBetter(keyToWorst[key], r)) {
      keyToWorst[key] = r;
    }
  }
  return Object.values(keyToWorst).sort((a, b) => (isBetter(b, a) ? -1 : 1));
};

export const evalResultsToNewQueue = (
  resultsSorted: RecognitionResult[],
  allowedCrossColors: string[],
  turnOptions: string[] = D_TURN_OPTIONS,
): PllCaseInstance[] => {
  const queue: PllCaseInstance[] = [];
  const count = resultsSorted.length;
  resultsSorted.forEach(({ pllCase }, index) => {
    const repeats = index < count * 0.15 ? 4 : index < count * 0.3 ? 3 : index < count * 0.5 ? 2 : 1;
    // For fixed-orientation sets, the only legal turn is the empty string.
    const turns = shuffle(turnOptions.length > repeats ? turnOptions.slice(1) : [...turnOptions]);
    const shifts = shuffle([...COLOR_SHIFTS]);
    for (let i = 0; i < repeats; i++) {
      queue.push({
        name: pllCase.name, rotation: pllCase.rotation, dTurn: turns[i % turns.length] ?? '',
        colorShift: shifts[i], crossColor: randomCrossColor(allowedCrossColors),
      });
    }
  });
  return shuffle(queue);
};
