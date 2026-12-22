/** Practice can consume a recorded case or a retest without loading the site assistant. */
export interface ReplayF2lCases {
  recorded?: { set: 'f2l' | 'adv-f2l' | 'oll' | 'pll' | 'zbll'; id: number };
  retest?: { set: 'f2l' | 'adv-f2l'; id: number };
}

export type PracticeRole = keyof ReplayF2lCases;
export type ReplayAttemptSource = { scope: string; role: PracticeRole };
