import { cubieToFacelet } from '@cuberoot/shared/cube-facelet';
import { m2pScrambleForFacelets } from '@/lib/m2p-scramble';
import { MAX_LESSON_SETUP_MOVES, solveLessonSetupPath, type LessonSetupPath } from './lesson-setup';

const worker = self as unknown as DedicatedWorkerGlobalScope;

worker.onmessage = async ({ data }: MessageEvent<LessonSetupPath>) => {
  const alg = await solveLessonSetupPath(data, relative => m2pScrambleForFacelets(cubieToFacelet(relative), {
    maxDepth: MAX_LESSON_SETUP_MOVES, probeMax: 300_000,
  }));
  worker.postMessage(alg);
};
