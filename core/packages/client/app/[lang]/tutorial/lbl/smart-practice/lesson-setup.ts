import { cubeMove } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { fillState } from '@cuberoot/puzzle-solvers/cross-trainer/fill';
import { invertAlg } from '@cuberoot/shared/alg-transform';
import { mergeAdjacentMoves } from '@cuberoot/shared/alg-notation';
import { cubieToFacelet, validateFacelet, type CubieCube } from '@cuberoot/shared/cube-facelet';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { smartCubeFixupState } from '@cuberoot/shared/smart-cube/scramble-hint';
import { orientCubeFacelets, orientedFaceColors } from '@cuberoot/shared/timer';
import type { LblLessonStageId } from '../lesson-runs';
import { drawSmartPracticeCase, type SmartPracticeCase } from '../smart-practice-cases';
import { lessonCanStart, PRACTICE_GRIP } from './lesson-guide';
import { lessonCase } from './lesson-case';

export type LessonSetupTarget = { facelets: string; title?: { zh: string; en: string } };
export type LessonSetupPath = { source: string; target: string };
export const MAX_LESSON_SETUP_MOVES = 22;

const bottomSlots = [4, 5, 6, 7];
const bottomPins = bottomSlots.map(slot => ({ slot, piece: slot, ori: 0 }));
const deviceColors = orientedFaceColors(PRACTICE_GRIP);
const inverseGrip = invertAlg(PRACTICE_GRIP);

function sampleEarlyStage(stage: 'cross' | 'corners' | 'middle', rng: () => number): string {
  const whiteEdges = [...bottomSlots];
  const edgePins = stage === 'cross' ? bottomSlots.map((_, slot) => ({
    slot, piece: whiteEdges.splice(Math.floor(rng() * whiteEdges.length), 1)[0], ori: 0,
  })) : bottomPins;
  const cube = fillState(edgePins, stage === 'middle' ? bottomPins : [], rng);
  const facelets = orientCubeFacelets(cubieToFacelet(cube), inverseGrip);
  return Array.from(facelets, face => deviceColors[face as keyof typeof deviceColors]).join('');
}

export function drawLessonSetupTarget(
  stage: LblLessonStageId,
  source: string,
  exercise?: SmartPracticeCase,
  previous?: string,
  rng = Math.random,
): LessonSetupTarget | undefined {
  if (stage === 'daisy') return undefined;
  if (exercise === undefined && (stage === 'cross' || stage === 'corners' || stage === 'middle')) {
    for (let attempt = 0; attempt < 32; attempt++) {
      const facelets = sampleEarlyStage(stage, rng);
      if (facelets !== source && facelets !== previous && validateFacelet(facelets) === null
        && lessonCanStart(stage, facelets)) return { facelets };
    }
    return undefined;
  }

  // Draw the taught case first so cases with more rotations do not appear more often.
  const drawn = exercise === undefined ? drawSmartPracticeCase(stage, rng) : undefined;
  const selected = exercise ?? drawn?.id;
  if (selected === undefined) return undefined;
  const states = [...new Set(lessonCase(stage, selected).presets.map(setup => smartCubeTargetFacelets(setup, PRACTICE_GRIP)))]
    .filter((state): state is string => state !== null && state !== source && lessonCanStart(stage, state, undefined, selected));
  const fresh = states.filter(state => state !== previous);
  const candidates = fresh.length ? fresh : states;
  const facelets = candidates[Math.floor(rng() * candidates.length)];
  return facelets ? { facelets, title: drawn?.example.title } : undefined;
}

/** Solve one relative state and verify the exact endpoint before showing the turns. */
export async function solveLessonSetupPath(
  { source, target }: LessonSetupPath,
  solve: (relative: CubieCube) => Promise<string>,
): Promise<string | null> {
  if (source === target) return '';
  const relative = smartCubeFixupState(source, target);
  if (!relative) return null;
  try {
    const alg = normalizeWcaScramble(await solve(relative));
    const moves = alg && mergeAdjacentMoves(alg).split(' ').filter(Boolean);
    return moves && moves.length <= MAX_LESSON_SETUP_MOVES && moves.reduce(cubeMove, source) === target
      ? moves.join(' ') : null;
  } catch {
    return null;
  }
}
