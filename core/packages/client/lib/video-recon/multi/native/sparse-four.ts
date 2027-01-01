import { checkReconCompletion } from '@cuberoot/shared/recon-completion';
import { orientFourReplay } from '../four-grip';
import { referenceSource, type MultiResult, type MultiReviewRequest } from '../types';
import { locate, nxn, type Camera, type Progress } from './camera';
import { openRecording, type Recording } from './source';

type SparseModule = {
  review(request: MultiReviewRequest, source: Recording,
    detect: (selection: unknown, context: Uint8Array) => ReturnType<typeof locate>,
    progress: Progress, inspection: (start: number, end: number) => Promise<Recording>,
    python: Camera['py']): Promise<MultiResult>;
};

/** Match the CLI's OpenCV detector and moving crops. The camera pilot
 * and the static view retain their original display-space sampling. */
function displayRecording(source: Recording): Recording {
  return {
    ...source,
    frames: (rect, size, stride, quality) => source.frames(rect, size, stride, quality,
      size === 384 ? 'canvas' : 'opencv'),
  };
}

/** Only selected pictures contribute moves. As in the CLI, an unknown
 * starting state may additionally be checked against the same clip's
 * inspection. No saved traces or supplied solution are inputs. */
export async function reviewSparseFour(camera: Camera, source: Recording, request: MultiReviewRequest,
  progress: Progress): Promise<MultiResult | undefined> {
  const frames = source.times.length;
  if (request.event !== '444' || request.crop || frames < 75 || frames > 2400) return;
  const { review }: SparseModule = await import(nxn + 'sparse-review.mjs');
  const input = request.scramble.trim();
  const display = displayRecording(source);
  const raw = await review(request, display, (selection, context) =>
    locate(camera, display, p => progress({ ...p, frames, fraction: .13 + .35 * p.fraction / .37 }),
      { selection, context }), progress,
    async (start, end) => displayRecording(await openRecording({ ...request, start, end })), camera.py);
  if (raw.status !== (input ? 'matched' : 'inferred') || !raw.scramble.trim() || (input && raw.scramble !== input)
      || raw.frames !== frames || !raw.moves.length || referenceSource(raw) || raw.segment || raw.savedReview) return;
  const result = orientFourReplay(raw);
  const solution = [result.initialGrip, ...result.moves.map(move => move.token)].filter(Boolean).join(' ');
  const proof = await checkReconCompletion({ event: '4x4', scramble: result.scramble, solution });
  if (proof.status !== 'solved') return;
  progress({ phase: 'verifying', fraction: .98, frames });
  return { ...result, localFour: true };
}
