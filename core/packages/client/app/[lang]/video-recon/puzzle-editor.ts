import { translateFtoFaceConvention } from '@cuberoot/puzzle-render-core/engine/fto/ftoEifMoves';
import { checkReconCompletion } from '@cuberoot/shared/recon-completion';
import { decodeUrlAlg } from '@/lib/cubedb-url';
import { buildReconSubmitQuery } from '@/lib/sim-recon-link';
import { wcaToReconEvent } from '@/lib/wca-events';
import { puzzleGeometry } from '@/lib/video-recon/multi/puzzles';
import { usesCubeReplay, videoPuzzle, type MultiResult } from '@/lib/video-recon/multi/types';

// The 4x4 simulator uses M/E/S for both inner layers. cubing.js accepts
// the explicit block as one turn. Keep the suffix and stage comments intact.
const fourSlices = { M: '2-3Lw', E: '2-3Dw', S: '2-3Fw' };
function fourEditorNotation(text: string) {
  return text.replace(/\/\/[^\n]*|\b([MES])(?=2?'?(?:\s|$))/g,
    (match, slice: keyof typeof fourSlices | undefined) => slice ? fourSlices[slice] : match);
}

/** The public editor uses its own parsers and face conventions. Check the
 * actual URL payload, including the opening grip, before offering a link. */
export async function matchedPuzzleEditor(result: MultiResult, inputScramble: string, notation?: string) {
  if (result.status !== 'matched' || result.issue || !inputScramble.trim() || !result.moves.length ||
    result.moves.some(move => move.uncertain) || result.puzzle !== videoPuzzle(result.event) ||
    result.puzzle === '333' || result.puzzle === 'minx') return;

  const event = wcaToReconEvent(result.event);
  const moves = [result.initialGrip, ...result.moves.map(m => m.token)].filter(Boolean).join(' ');
  const encode = (text: string) => result.puzzle === '444' ? fourEditorNotation(text) : text;
  const query = buildReconSubmitQuery(event, encode(inputScramble), encode(notation ?? moves), { fromSimulator: true });
  const params = new URLSearchParams(query);
  const scramble = decodeUrlAlg(params.get('scramble') ?? '');
  const solution = decodeUrlAlg(params.get('alg') ?? '');
  const puzzle = puzzleGeometry(result.puzzle);
  const original = (value: string) => puzzle.parse(value).join(' ');
  const roundTrip = (value: string) => original(result.puzzle === 'fto' ? translateFtoFaceConvention(value, 'simulator') :
    usesCubeReplay(result) ? value.replace(/\/\/[^\n]*/g, '')
      .replace(/\b(\d*)([rufldb])(?=2?'?(?:\s|$))/g, (_, n, face) => n + face.toUpperCase() + 'w') : value);
  if (original(result.scramble) !== original(inputScramble) || roundTrip(scramble) !== original(inputScramble) ||
    roundTrip(solution) !== original(moves)) return;
  const check = await checkReconCompletion({ event, scramble, solution });
  if (check.status === 'solved') return { href: `/recon/submit?${query}`, solution };
}
