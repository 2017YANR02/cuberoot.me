import { parseCubeAlg, invertAlg } from '@cuberoot/shared/alg-transform';
import { checkReconCompletion, normalizeReconMoveSuffixOrder, stripReconAnnotations } from '@cuberoot/shared/recon-completion';
import { supportsReplayMove } from '@cuberoot/puzzle-render-core/replay/mountReplayCube';
import { solutionLines } from '../recon-captions';
import { filmPuzzle, type ManualPlan } from './manual-timing';
import type { Clip } from './project';

export interface ManualInput {
  event: string;
  scramble: string;
  solution: string;
  pickupTime?: number | null;
  putdownTime?: number | null;
}

export async function manualReplay(input: ManualInput): Promise<NonNullable<Clip['replay']>> {
  const puzzle = filmPuzzle(input.event);
  if (!puzzle) throw Error('Unsupported event');
  const order = Number(puzzle[0]);
  const scramble = input.scramble.trim();
  const solution = input.solution.trim();
  let remaining = 4096;
  function expand(text: string) {
    const code = normalizeReconMoveSuffixOrder(stripReconAnnotations(text.replace(/\/\/[^\n]*/g, ' '))).trim();
    const moves: string[] = [];
    if (!code) return moves;
    for (const node of parseCubeAlg(code).experimentalExpand()) {
      // Historical big-cube records mix 3r (three layers) and 3R (only
      // the third layer). Canonicalize the former without changing the latter.
      const move = node.toString().replace(/^(\d+(?:-\d+)?)([urfdlb])/, (_, n, face) => n + face.toUpperCase() + 'w')
        .replace(/^([XYZ])/, c => c.toLowerCase());
      if (!move.trim()) continue;
      if (--remaining < 0 || !supportsReplayMove(move, order)) throw Error('Unsupported turn');
      moves.push(move);
    }
    return moves;
  }
  const stages: ManualPlan['stages'] = [];
  const inspection: string[] = [];
  const rows = solutionLines(solution);
  // Historical reconstructions bracket cancellations across stage boundaries.
  // Ignore only matched, unmodified cross-line pairs. Keep (R U)2 intact.
  const codes = rows.map(row => row.text.split('//')[0].split(''));
  const stack: [number, number][] = [];
  codes.forEach((line, i) => line.forEach((char, j) => {
    if (char === '(') stack.push([i, j]);
    if (char !== ')') return;
    const open = stack.pop();
    if (open && open[0] !== i && !/[0-9']/.test(line[j + 1] ?? '')) {
      codes[open[0]][open[1]] = line[j] = ' ';
    }
  }));
  for (const [i, { text, inspection: opening, seconds }] of rows.entries()) {
    const moves = expand(codes[i].join(''));
    if (!moves.length) continue;
    if (opening) {
      if (stages.length || moves.some(m => !/^[xyz]/.test(m))) throw Error('Invalid inspection');
      inspection.push(...moves);
      continue;
    }
    const comment = text.indexOf('//');
    stages.push({ moves, comment: comment < 0 ? '' : ' ' + text.slice(comment),
      seconds: seconds && Number.isFinite(seconds) ? seconds : undefined });
  }
  const turns = stages.flatMap(s => s.moves);
  if (!turns.some(m => !/^[xyz]/.test(m))) throw Error('Missing turns');
  const moves = [...inspection, ...turns].join(' ');
  const setup = expand(scramble || invertAlg(moves));
  if (!setup.length) throw Error('Missing setup');
  if (scramble) {
    const result = await checkReconCompletion({ event: order + 'x' + order, scramble: setup.join(' '), solution: moves });
    if (result.status !== 'solved') throw Error('Solution does not solve this scramble');
  }
  const time = (value?: number | null) => value != null && value >= 0 && Number.isFinite(value) ? value : undefined;
  return { solution, scramble, simulation: true, manual: { puzzle, stages, setup: [...setup, ...inspection],
    pickup: time(input.pickupTime), putdown: time(input.putdownTime) } };
}
