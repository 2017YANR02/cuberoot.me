import { loadAlg as loadSourceAlg, canonicalize3x3AlgFile, type AlgCase, type AlgFile, type AlgPuzzle } from '@cuberoot/shared/alg';
import { preparePsf2lExtraScrambles, preparePsf2lSlotScrambles, psf2lExtraReady } from './psf2l-extra-scramble';
import { replaceOuterDAdjustment } from './trainer-scramble';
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
  // Prepare the selected slot pairs before either entry point draws its first case.
  if (puzzle === '3x3' && set === 'psf2l') {
    await preparePsf2lSlotScrambles(training.cases, replaceOuterDAdjustment);
  }
  return training;
}

/** Prepare only the requested draws, including those requested by a printable sheet. */
export async function preparePseudoSlots(cases: readonly AlgCase[]): Promise<void> {
  const pending = cases.filter(c => !psf2lExtraReady(c.setup));
  if (!pending.length) return;
  const f2l = await loadTrainingAlg('3x3', 'f2l');
  await preparePsf2lExtraScrambles(pending, f2l.cases, replaceOuterDAdjustment);
  if (pending.some(c => !psf2lExtraReady(c.setup))) throw new Error('PSF2L extra scramble unavailable');
}
