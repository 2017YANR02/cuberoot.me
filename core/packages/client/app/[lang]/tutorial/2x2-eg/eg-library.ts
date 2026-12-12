import { loadAlg, type AlgFile } from '@cuberoot/shared/alg';
import { CUBE_ORIENTATIONS } from '@cuberoot/shared/timer/cube-orientation';
import { AllFaces, Face } from '@cuberoot/visualcube';
import { normalizeAlg } from '@/lib/alg_normalize';
import { twoByTwoState } from '../lib/2x2-state';
import { EG_CASES, EG_SETS, egMoves, invertEg } from './lesson-data';

type EgAlgGroup = { turns: string[]; bracketed: boolean };
export type EgSolution = { prepare: string; alg: string; groups: EgAlgGroup[]; finish: string };
export type EgSolutions = ReadonlyMap<number, EgSolution>;

export const egTopTurns = ['', 'U', 'U2', "U'"];
const bottomTurns = ['', 'D', 'D2', "D'"];
const otherAlignmentTurns = AllFaces.filter(face => face !== Face.U)
  .flatMap(face => [Face[face], `${Face[face]}2`, `${Face[face]}'`]);
export const egAlignmentTurns = [...egTopTurns, ...otherAlignmentTurns];
const rotations = CUBE_ORIENTATIONS.map(({ value }) => value);
const pblSet = 'ortega-pbl';
const preparations = (bottoms: readonly string[]) => rotations.flatMap(rotation =>
  bottoms.flatMap(bottom => egTopTurns.map(top => egMoves(rotation, bottom, top))));
const egPreparations = preparations(['']);
const pblPreparations = preparations(bottomTurns);

function normalize(alg: string) {
  return normalizeAlg('2x2', alg).replaceAll("2'", '2');
}

export function egFinish(setup: string, turns: readonly string[] = egTopTurns) {
  return turns.find(turn => {
    const state = twoByTwoState(egMoves(setup, turn));
    return AllFaces.every(face => state[face].every(sticker => sticker === state[face][0]));
  });
}

function algGroups(notation: string, alg: string, setup: string, mnemonic?: readonly number[]): EgAlgGroup[] {
  if (notation.includes('(') && /^(?:[^()]|\([^()]+\))*$/.test(notation) && !/\)\s*[\d']/.test(notation)) {
    try {
      const groups = notation.split(/(\([^()]+\))/).map(part => part.trim()).filter(Boolean).flatMap(part => {
        const turns = normalize(part).split(' ').filter(Boolean);
        return turns.length ? [{ turns, bracketed: part.startsWith('(') }] : [];
      });
      if (groups.flatMap(group => group.turns).join(' ') === alg) return groups;
    } catch { /* The full formula parsed. Keep it playable if a display group cannot parse on its own. */ }
  }
  const turns = alg.split(' ');
  if (mnemonic && alg === invertEg(setup)) {
    let offset = 0;
    return mnemonic.map(count => {
      const start = offset;
      offset += Math.abs(count);
      return { turns: turns.slice(start, offset), bracketed: count > 0 };
    });
  }
  return [{ turns, bracketed: false }];
}

export function resolveEgSolutions(files: readonly AlgFile[]): EgSolutions {
  const library = new Map(files.map(file => [file.set, new Map(file.cases.map(entry => [entry.id, entry]))]));
  const solutions = new Map<number, EgSolution>();
  for (const entry of EG_CASES) {
    const { libraryId, setup, groups } = entry;
    if (libraryId === null) continue;
    const isPbl = entry.shape === 'o';
    const first = library.get(isPbl ? pblSet : entry.set)?.get(libraryId)?.algs[0]?.[0]?.alg;
    if (!first) continue;
    try {
      const alg = normalize(first);
      if (!alg) continue;
      const availablePreparations = isPbl ? pblPreparations : egPreparations;
      // Try the usual top alignment first. Some library algorithms end in a
      // different grip, or need a final face turn recorded separately.
      for (const turns of [egTopTurns, otherAlignmentTurns]) {
        for (const prepare of availablePreparations) {
          const finish = egFinish(egMoves(setup, prepare, alg), turns);
          if (finish === undefined) continue;
          solutions.set(libraryId, { prepare, alg, groups: algGroups(first, alg, setup, groups), finish });
          break;
        }
        if (solutions.has(libraryId)) break;
      }
    } catch (error) {
      console.warn(`Invalid preferred 2×2 EG algorithm for ${entry.set}/${entry.id}`, error);
    }
  }
  return solutions;
}

export async function loadEgSolutions(signal: AbortSignal): Promise<EgSolutions> {
  // Read through the public library's HTTP revalidation on every page load.
  const files = await Promise.all([...EG_SETS.map(({ id }) => id), pblSet].map(set => loadAlg('2x2', set, { signal })));
  return resolveEgSolutions(files);
}
