/** The four three-move insertions used by both the F2L tutorial and classroom. */
export const BASIC_F2L = {
  'A+': { id: 'r-ui-r', name: 'A+', alg: "(R) (U') (R')" },
  'A-': { id: 'fi-u-f', name: 'A-', alg: "(F') (U) (F)" },
  'B+': { id: 'r-u-r', name: 'B+', alg: "(R) (U) (R')" },
  'B-': { id: 'fi-ui-f', name: 'B-', alg: "(F') (U') (F)" },
} as const;
