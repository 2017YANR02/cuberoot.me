import type { ReconSolve } from '@cuberoot/shared/types';
import { getReconScramble } from '@cuberoot/shared/recon-completion';
import { localizeCompName } from '@/lib/comp-localize';
import { displayCuberName } from '@/lib/cuber-name-display';
import { formatReconSingle, formatRound } from '@/lib/recon-utils';
import { toWcaEventId } from '@/lib/wca-events';
import { manualReplay } from './manual';
import { filmPuzzle } from './manual-timing';
import { parseScore, type Clip, type Project } from './project';

export async function filmFromRecon(solve: ReconSolve, clip: Clip, zh: boolean): Promise<Partial<Project>> {
  const event = toWcaEventId(solve.event);
  const solution = solve.solution || solve.recon;
  if (!filmPuzzle(event) || solve.recordType === 'timing' || !solution?.trim()) throw Error('Missing solution');
  const scramble = getReconScramble(solve);
  const { pickupTime, putdownTime } = solve;
  // Keep failed imports editable without silently inferring a different scramble.
  const replay = await manualReplay({ event, solution, scramble, pickupTime, putdownTime })
    .catch(() => ({ solution, scramble }));
  const value = formatReconSingle(solve.event, solve.value, solve.rawTime);
  const published = parseScore(value);
  const precise = String(solve.rawTime);
  const score = published && !published.plus && published.raw && solve.rawTime && solve.rawTime > published.raw
    && parseScore(precise)?.cs === published.cs ? precise : published ? value : clip.score;
  return {
    event, person: displayCuberName(solve.person ?? '', zh), iso2: solve.personCountry ?? '',
    competition: solve.compWcaId ? localizeCompName(solve.compWcaId, solve.comp || solve.compWcaId, zh) : solve.comp || '',
    round: formatRound(solve.round, solve.solveNum),
    format: 'Single', clips: [{ ...clip, score, replay }],
  };
}
