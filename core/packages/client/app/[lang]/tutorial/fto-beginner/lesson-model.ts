import type { FtoPieceFocus } from '@/components/AlgPlayer/player-setup';
import type { Msg } from '@/i18n/tr';
import { invertFtoEifAlgorithm } from '@cuberoot/shared/fto-notation';

export type Phase = { alg: string; title: Msg; note: Msg; ftoPieceFocus?: FtoPieceFocus };
export type Lesson = {
  id: string;
  title: Msg;
  phases: readonly Phase[];
  setup: string;
  sourceSeconds?: number;
  view?: { x: number; y: number; z: number };
};
export type Chapter = { id: string; title: Msg; lessons: readonly Lesson[] };

const flips: Readonly<Record<string, string>> = {
  S: "R' L R L'",
  "S'": "L R' L' R",
  H: "R U' R' U",
  "H'": "U' R U R'",
};

export const words = (zh: string, en: string): Msg => ({ zh, en });

export function phase(alg: string, zh: string, en: string, noteZh: string, noteEn: string): Phase {
  return {
    alg: alg.split(' ').map(move => flips[move] ?? move).join(' '),
    title: words(zh, en),
    note: words(noteZh, noteEn),
  };
}

export function lesson(
  id: string,
  title: Msg,
  phases: readonly Phase[],
  options?: Partial<Pick<Lesson, 'setup' | 'view' | 'sourceSeconds'>>,
): Lesson {
  return {
    id, title, phases,
    setup: options?.setup ?? invertFtoEifAlgorithm(phases.map(item => item.alg).join(' ')),
    view: options?.view,
    sourceSeconds: options?.sourceSeconds,
  };
}
