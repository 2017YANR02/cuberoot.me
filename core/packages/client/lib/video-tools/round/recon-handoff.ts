import type { ReconSolve } from '@cuberoot/shared/types';
import { getReconScramble } from '@cuberoot/shared/recon-completion';

// Entering the isolated video tool reloads the document. Carry just the
// public film fields across that navigation, never media or private solves.
const key = 'round-film.reconstruction';
export function handoffReconstruction(solve: ReconSolve) {
  try {
    sessionStorage.removeItem(key);
    if (solve.visibility && solve.visibility !== 'public') return;
    const { id, official, event, person, personCountry, comp, compWcaId, round, solveNum,
      rawTime, value, pickupTime, putdownTime } = solve;
    const record: ReconSolve = { id, official, event, person, personCountry, comp, compWcaId, round, solveNum,
      rawTime, value, pickupTime, putdownTime, solution: solve.solution || solve.recon, scramble: getReconScramble(solve) };
    sessionStorage.setItem(key, JSON.stringify({ record, expires: Date.now() + 600_000 }));
  } catch { /* Direct links and storage-disabled browsers use the API. */ }
}

export function takeReconstruction(id: number): ReconSolve | undefined {
  try {
    const data = sessionStorage.getItem(key);
    if (!data) return;
    sessionStorage.removeItem(key);
    const { record, expires } = JSON.parse(data);
    if (expires > Date.now() && record?.id === id) return record;
  } catch { /* Ignore stale or unavailable storage. */ }
}
