import type { AlgPuzzle } from '../alg_catalog';

/** Route identities only: importing a directory must not load a question bank or solver. */
export const RECOGNITION_TRAINING_SETS = {
  pll: { puzzle: '3x3', zh: 'PLL 识别', en: 'PLL recognition' },
  oll: { puzzle: '3x3', zh: 'OLL 识别', en: 'OLL recognition' },
  coll: { puzzle: '3x3', zh: 'COLL 识别', en: 'COLL recognition' },
  ell: { puzzle: '3x3', zh: 'ELL 识别', en: 'ELL recognition' },
  zbll: { puzzle: '3x3', zh: 'ZBLL 识别', en: 'ZBLL recognition' },
  '1lll': { puzzle: '3x3', zh: '1LLL 识别', en: '1LLL recognition' },
  cll: { puzzle: '2x2', zh: 'CLL 识别', en: 'CLL recognition' },
  eg1: { puzzle: '2x2', zh: 'EG1 识别', en: 'EG1 recognition' },
  eg2: { puzzle: '2x2', zh: 'EG2 识别', en: 'EG2 recognition' },
  f2l: { puzzle: '3x3', zh: 'F2L 识别', en: 'F2L recognition' },
  zbls: { puzzle: '3x3', zh: 'ZBLS 识别', en: 'ZBLS recognition' },
  ollcp: { puzzle: '3x3', zh: 'OLLCP 识别', en: 'OLLCP recognition' },
  cmll: { puzzle: '3x3', zh: 'CMLL 识别', en: 'CMLL recognition' },
  pbl: { puzzle: 'sq1', zh: 'SQ1 PBL 识别', en: 'SQ1 PBL recognition' },
  'sq1-shape': { puzzle: 'sq1', zh: 'SQ1 形状命名', en: 'SQ1 shape naming' },
} as const;

export type RecognizeSetId = keyof typeof RECOGNITION_TRAINING_SETS;

export const FORMULA_RECOGNITION_IDS = (Object.keys(RECOGNITION_TRAINING_SETS) as RecognizeSetId[])
  .filter(id => id !== 'sq1-shape');

export function recognitionPuzzle(id: string) {
  return Object.prototype.hasOwnProperty.call(RECOGNITION_TRAINING_SETS, id)
    ? RECOGNITION_TRAINING_SETS[id as RecognizeSetId].puzzle : undefined;
}

export const LSLL_ALG_SET_METADATA = {
  puzzle: '3x3',
  slug: 'lsll',
  meta: { zh: 'LSLL', en: 'LSLL' },
} as const;

export const VIRTUAL_ALG_SET_METADATA = [LSLL_ALG_SET_METADATA] as const satisfies readonly {
  puzzle: AlgPuzzle;
  slug: string;
  meta: { zh: string; en: string };
}[];

export const VIRTUAL_ALG_SET_PARAMS: ReadonlyArray<{ puzzle: string; set: string }> =
  VIRTUAL_ALG_SET_METADATA.map(({ puzzle, slug }) => ({ puzzle, set: slug }));

/** Virtual scopes own separate persisted sessions; normal sets share their set session. */
export function virtualTrainingSessionId(puzzle: string, set: string, scope: string | null, drill: boolean): string {
  if (!VIRTUAL_ALG_SET_METADATA.some(meta => meta.puzzle === puzzle && meta.slug === set)) return set;
  if (!scope || scope === 'zbls-r1') scope = 'zbls';
  return drill ? `${set}:drill` : scope ? `${set}:${scope}` : set;
}
