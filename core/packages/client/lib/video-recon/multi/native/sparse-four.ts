import { checkReconCompletion } from '@cuberoot/shared/recon-completion';
import { EXCLUSION_GRAY } from '../../engine/source-crop';
import { orientFourReplay } from '../four-grip';
import { referenceSource, type MultiResult, type MultiReviewRequest } from '../types';
import type { Selection } from './survey';
import { locate, nxn, type Camera, type Progress } from './camera';
import { openRecording, type Recording } from './source';

type SparseModule = {
  review(request: MultiReviewRequest, source: Recording,
    detect: (selection: Selection) => ReturnType<typeof locate>,
    progress: Progress, inspection: (start: number, end: number) => Promise<Recording>,
    camera: Camera): Promise<MultiResult>;
};

/** Match the CLI's OpenCV detector and moving crops. The camera pilot
 * retains display-space sampling only for localization. */
function displayRecording(source: Recording): Recording {
  return {
    ...source,
    frames: (rect, size, stride, quality) => source.frames(rect, size, stride, quality,
      size === 384 ? 'canvas' : 'opencv'),
  };
}

// Keep ONNX detection on its original camera grid. The detector filters
// proposals by the selection before ranking them, then returns crop-local
// measurements. Only the resulting moving squares reach the turn reader.
async function locateSelection(camera: Camera, source: Recording, report: Progress, selection: Selection) {
  const { sensor } = source;
  if (!sensor) return locate(camera, source, report, { selection });
  const { x, y, width, height } = sensor;
  const survey: Recording = {
    ...source, width, height,
    frames: () => source.frames({ x: -x, y: -y, width, height }),
  };
  try {
    return await locate(camera, survey, report, {
      previewCrop: { x, y, width: source.width, height: source.height },
      selection: { ...selection, sensor: [x, y, width, height], exclusionGray: EXCLUSION_GRAY },
    });
  } catch (error) {
    // A distant subject can be too small at camera scale. Reuse the same
    // locator on the selected pixels alone, without widening the selection.
    if (!/No subject in selection|No usable detection|No initial position|No stable track|Unstable cube diameter/.test(String(error))) throw error;
    return locate(camera, source, report, { selection });
  }
}

/** Only selected pictures contribute moves. As in the CLI, an unknown
 * starting state may additionally be checked against the same clip's
 * inspection. No saved traces or supplied solution are inputs. */
export async function reviewSparseFour(camera: Camera, source: Recording, request: MultiReviewRequest,
  progress: Progress): Promise<MultiResult | undefined> {
  const frames = source.times.length;
  if (request.event !== '444' || frames < 75 || frames > 2400) return;
  const { review }: SparseModule = await import(nxn + 'sparse-review.mjs');
  const input = request.scramble.trim();
  const display = displayRecording(source);
  const tracking = source.tracking ? displayRecording({ ...source, ...source.tracking }) : display;
  const raw = await review(request, display, selection =>
    locateSelection(camera, tracking, p => {
      const inRange = p.frames > source.first && p.frames <= source.first + frames;
      progress({ ...p, frames, fraction: .04 + .44 * p.fraction / .37,
        trackingFrame: !source.tracking || inRange ? p.trackingFrame : undefined });
    }, source.tracking ? { ...selection, selectedStart: source.first, last: tracking.times.length } : selection), progress,
    async (start, end) => displayRecording(await openRecording({ ...request, start, end })), camera);
  if (raw.status !== (input ? 'matched' : 'inferred') || !raw.scramble.trim() || (input && raw.scramble !== input)
      || raw.frames !== frames || !raw.moves.length || referenceSource(raw) || raw.segment || raw.savedReview) return;
  const result = orientFourReplay(raw);
  const solution = [result.initialGrip, ...result.moves.map(move => move.token)].filter(Boolean).join(' ');
  const proof = await checkReconCompletion({ event: '4x4', scramble: result.scramble, solution });
  if (proof.status !== 'solved') return;
  progress({ phase: 'verifying', fraction: .98, frames });
  return { ...result, localFour: true };
}
