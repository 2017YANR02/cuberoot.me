import { loadAlg as loadSourceAlg, canonicalize3x3AlgFile, type AlgFile, type AlgPuzzle } from '@cuberoot/shared/alg';
import { alignAlgFile, trainingFile } from './alg_case_alignment';



export * from './alg_case_alignment';
/** Practice library entry point; source loading remains shared with other runtimes. */
export async function loadAlg(puzzle: AlgPuzzle, set: string, opts?: { fresh?: boolean }): Promise<AlgFile> {
  return alignAlgFile(await loadSourceAlg(puzzle, set, opts));
}

/** Unmatched source rows stay visible in the library but cannot become exercises. */
export async function loadTrainingAlg(puzzle: AlgPuzzle, set: string): Promise<AlgFile> {
  let file: AlgFile;
  try { file = await loadAlg(puzzle, set); }
  catch (error) {
    const cached = puzzle === '3x3' && set === 'zbll'
      ? await (await import('./double-zbll')).cachedDoubleZbllCases() : undefined;
    if (!cached) throw error;
    file = await alignAlgFile(canonicalize3x3AlgFile(cached));
  }
  return trainingFile(file);
}
