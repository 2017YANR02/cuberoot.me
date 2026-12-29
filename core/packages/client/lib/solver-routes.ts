export const EVENT_ID = {
  '3x3': '333',
  '2x2x2': '222',
  pyraminx: 'pyram',
  skewb: 'skewb',
  sq1: 'sq1',
  sq2: 'sq2',
  ssq1: 'ssq1',
  bsq: 'bsq',
  clock: 'clock',
  ivy: 'ivy',
  '133': '133',
  '223': '223',
  '233': '233',
  '334': '334',
  '335': '335',
  '336': '336',
  '337': '337',
  '8p': '8p',
  '15p': '15p',
  sfl: 'sfl',
  ufo: 'ufo',
  cm2: 'cm2',
  cm3: 'cm3',
  heli: 'heli',
  helicv: 'helicv',
  ctico: 'ctico',
  dmd: 'dmd',
  gear: 'gear',
  mpyrso: 'mpyrso',
  dino: 'dino',
  crz3a: 'crz3a',
  bic: 'bic',
  sia123: 'sia123',
  sia222: 'sia222',
  baby_fto: 'baby_fto',
} as const;
export type SolvePuzzle = keyof typeof EVENT_ID;
/** Online solvers backed by native/cubing models, outside the csTimer fleet. */
export const NATIVE_SOLVER_IDS = ['baby_fto'] as const satisfies readonly SolvePuzzle[];
// The picker and the statistics page must invert the same solver routes.
export const PUZZLE_BY_EVENT: Readonly<Record<string, SolvePuzzle | undefined>> =
  Object.fromEntries((Object.keys(EVENT_ID) as SolvePuzzle[]).map(puzzle => [EVENT_ID[puzzle], puzzle]));
