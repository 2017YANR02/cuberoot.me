import { loadAlg as loadSourceAlg, canonicalize3x3AlgFile, type AlgFile, type AlgPuzzle } from '@cuberoot/shared/alg';
import { alignAlgFile, trainingFile } from './alg_case_alignment';

export * from './alg_case_alignment';
/** Practice library entry point; source loading remains shared with other runtimes. */
export async function loadAlg(puzzle: AlgPuzzle, set: string, opts?: { fresh?: boolean }): Promise<AlgFile> {
  return alignAlgFile(await loadSourceAlg(puzzle, set, opts));
}

// Mounting a hosted session can request the same set several times before
// the first render settles. Share the request and alignment, never a failure.
const pendingSets = new Map<string, Promise<AlgFile>>();
export function loadTrainingAlg(puzzle: AlgPuzzle, set: string): Promise<AlgFile> {
  const key = puzzle + '/' + set;
  const pending = pendingSets.get(key);
  if (pending) return pending;
  const request = prepareTrainingSet(puzzle, set).finally(() => pendingSets.delete(key));
  pendingSets.set(key, request);
  return request;
}

/** Unmatched source rows stay visible in the library but cannot become exercises. */
async function prepareTrainingSet(puzzle: AlgPuzzle, set: string): Promise<AlgFile> {
  let file: AlgFile;
  try { file = await alignAlgFile(await loadSourceAlg(puzzle, set, { practiceCache: true })); }
  catch (error) {
    const cached = puzzle === '3x3' && set === 'zbll'
      ? await (await import('./double-zbll')).cachedDoubleZbllCases() : undefined;
    if (!cached) throw error;
    file = await alignAlgFile(canonicalize3x3AlgFile(cached));
  }
  const training = trainingFile(file);
  if (!training.cases.length) throw new Error('No usable cases: ' + set);
  return training;
}
