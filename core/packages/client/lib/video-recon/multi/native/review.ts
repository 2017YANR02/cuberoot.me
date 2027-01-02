import { background as backgroundField, calibrate } from './observations';
import { trials } from './trials';
import { cubeGeometry } from '../cube-geometry';
import { measuredGaps } from './gaps';
import { parallelReaders, readers } from './readers';
import { sparseRate } from './reader-order.mjs';
import { measure, replay, stitch, type Files } from '../../../../scripts/video-recon-data/nxn/shared.mts';
import { bytes, json, write } from '../../../../scripts/video-recon-data/nxn/job.mts';
import { type Camera, loadCamera, locate, observe, type Progress, previewFrame, readFrame } from './camera';
import { openRecording, type Recording } from './source';
import type { MultiResult, MultiReviewRequest } from '../types';
import { pickup } from './pickup';
import { reviewSparseFour } from './sparse-four';
import { reviewTimeLimitMs } from '../time-budget';
import { videoPuzzle } from '../types';

async function readGrid(camera: Camera, source: Recording, request: MultiReviewRequest, progress: Progress) {
  const started = performance.now();
  const { stableBoxes, ...track } = await locate(camera, source, progress);
  const calibrationProgress: Progress = packet =>
    progress({ ...packet, fraction: .645 + .035 * packet.fraction / .55 });
  const initial = await readView(track, 'initial');
  if (initial || !stableBoxes || source.order < 6) return initial;
  return readView({ ...track, boxes: stableBoxes }, 'stable');

  async function readView(view: typeof track, mode: 'initial' | 'stable' | 'opencv' | 'pickup',
    corrected?: Awaited<ReturnType<typeof pickup>>): Promise<MultiResult | undefined> {
    const stabilized = mode === 'stable', opencv = mode === 'opencv';
    const { times, fps } = source, frames = times.length;
    const { scramble, officialSeconds } = request;
    const order = Number(request.event[0]);
    const retry = !!stableBoxes && order >= 6;
    const record: Progress = corrected || opencv ? calibrationProgress : !stabilized ? progress : packet =>
      progress({ ...packet, fraction: .64 + .04 * (packet.fraction - .38) / .17 });
    const files: Files = new Map();
    write(files, 'input.json', JSON.stringify({ order, scramble }));
    write(files, 'boxes.json', JSON.stringify({ ...view, first: source.first, lastExclusive: source.first + frames }));
    write(files, 'crop.json', JSON.stringify({ frames, fps, first: source.first, side: 320 }));
    const { pixels, motion, change } = corrected ?? await observe(camera, source, view.boxes, record, opencv);
    write(files, 'motion.json', change);
    const frame = corrected?.frame ?? readFrame(pixels);
    // Calibrate on the original timeline even if only the opening was
    // remeasured or the motion search skips repeated exposures.
    const ink = calibrate(camera.images,camera.kernel,frames,frame);
    measure(files, frame, corrected ? undefined : officialSeconds, preview => record({ phase: 'tracking', fraction: .55, frames, preview }));
    const { first, last } = json(files, 'window');
    const all = corrected ? [corrected.plan(files)] : trials(fps, first, last, order);
    const plans = opencv ? all.filter(plan => plan.name === 'camera') :
      retry ? all.filter(plan => plan.stabilize === stabilized) : all;
    const start = corrected || opencv || stabilized ? .68 : .6;
    const end = corrected || opencv ? .69 : retry && !stabilized ? .64 : .96;
    const background = () => backgroundField(camera.images,view.boxes,frame);
    const preparedMs = performance.now() - started;
    let stopReaders!: () => void;
    const verified = new Promise<void>(resolve => { stopReaders = resolve; });
    const gaps = order === 5 && mode === 'initial' ? measuredGaps(files, frames) : undefined;
    const pending = readers(plans, files, { pixels, motion, ink, background, gaps }, (step, sample) => {
      const index = sample ? corrected?.kept[sample.index] ?? sample.index : 0;
      const fraction = start + (end - start) * (step + index / frames) / plans.length;
      let preview;
      if (sample) {
        try { preview = previewFrame(frame(index), { ...sample, frame: source.first + index, time: times[index] }); }
        catch { /* Previewing is optional. The readers validate each frame. */ }
      }
      progress({ phase: 'searching', frames, fraction, preview });
    }, verified);
    let complete = false;
    let remeasure: Promise<MultiResult | undefined> | undefined;
    const opening = order === 4 && mode === 'initial';
    const prepareOpening = () => pickup(camera, source, view, files, frame).catch(() => undefined);
    // A repeated exposure needs its own optical flow. Prepare that data
    // alongside the first pair of searches, but keep the shared plan's
    // priority. A rejected camera pass still allows the opening correction.
    const earlyOpening = opening && parallelReaders(2 * pixels.size) ? prepareOpening() : undefined;
    async function verify(name: string, calibrated: boolean, outputs: Files[], recover?: () => Promise<boolean>) {
      files.set(name + '/window.json', bytes(files, 'window.json'));
      try {
        for (const output of outputs) for (const [file, value] of output) files.set(file, value);
        corrected?.expand(files, name);
        await stitch(files, name);
        let method = name, joined = json(files, name + '/joined');
        complete = true;
        if (joined.join.differences && recover && await recover()) {
          method = 'gap';
          await stitch(files, method);
          joined = json(files, method + '/joined');
        }
        if (joined.scramble === scramble && joined.order === order && joined.frames === frames &&
            joined.replay === 'solved' && joined.uniform && joined.join.differences === 0 &&
            (!officialSeconds || joined.last - joined.first >= .8 * officialSeconds * fps)) {
          const result = await replay(files, method, Math.round(performance.now() - started), camera.kernel.play.bind(camera.kernel));
          if (result.status === 'matched' && result.steps > 0 && result.moves.length && result.frames === frames &&
              result.scramble === scramble && !result.referenceSource && !result.referenceOnly && !result.segment && !result.savedReview) {
            progress({ phase: 'verifying', fraction: .98, frames });
            return { ...result, localNxN: (calibrated ? 'camera' : method) as MultiResult['localNxN'] };
          }
        }
      } catch {
        // Invalid observations cannot contribute a result. Try the next plan.
      } finally {
        // Only the next two recovery passes consume a prior graph from this job.
        for (const key of files.keys()) {
          if (!key.includes('/') || key.endsWith('.path') || key.endsWith('/window.json')) continue;
          if (key.startsWith(name + '/') && plans.some(plan => plan.prior === name) && /\.(frontier|tip)$/.test(key)) continue;
          files.delete(key);
        }
      }
    }
    for await (const { plan: { name, calibrated }, outputs, recover } of pending) {
      if (outputs) {
        const result = await verify(name, calibrated, outputs, recover);
        if (result) return result;
      }
      if (name === 'camera' && opening) {
        try {
          const fixed = await (earlyOpening ?? prepareOpening());
          if (fixed) {
            const result = await readView(fixed.view, 'pickup', fixed);
            if (result) return result;
          }
        } catch {
          // No usable stationary opening or compacted path. Keep the
          // original recording and its remaining camera trials intact.
        }
      }
      // JPEG and interpolation rounding can change a detector box by one pixel.
      // Keep this calibration separate from the original frontier. Overlap
      // re-measurement with the remaining native passes when both sets of
      // pixels fit. Reserve a full second pass on lower concurrency devices.
      if (name === 'camera' && mode === 'initial' && order < 6) {
        const parallel = parallelReaders(2 * pixels.size);
        const elapsed = performance.now() - started;
        if (elapsed + (parallel ? preparedMs : elapsed) >= reviewTimeLimitMs(order)) continue;
        remeasure = locate(camera, source, calibrationProgress, 'opencv')
          .then(view => readView(view, 'opencv'))
          .then(match => {
            if (match) stopReaders();
            return match;
          })
          .catch(() => undefined);
        if (!parallel) await remeasure;
      }
    }
    const alternative = await remeasure;
    if (!complete && !alternative) throw Error('Grid search did not finish');
    return alternative;
  }
}

export async function reviewTrackedCube(request: MultiReviewRequest, report: Progress): Promise<MultiResult | undefined> {
  const started = performance.now();
  const { event, scramble } = request;
  if (scramble.trim()) {
    try {
      const moves = cubeGeometry(Number(event[0])).parse(scramble);
      if (!moves.length || moves.length > 2048) throw Error();
    } catch {
      throw Object.assign(Error('Invalid setup'), { issue: 'invalid-scramble' });
    }
  }
  const progress: Progress = packet => report({ ...packet, localNxN: true });
  const source = await openRecording(request);
  try {
    const sparse = event === '444' && source.times.length >= 75 && source.times.length <= 2400;
    // Keep the general unseeded analysis for clips outside the four-layer reader's range.
    if (!scramble.trim() && !sparse) return;
    progress({ phase: 'decoding', fraction: .01, frames: 0 });
    const camera = await loadCamera();
    const first = sparse && (!scramble.trim() || sparseRate(source.fps));
    const trySparse = async () => {
      try { return await reviewSparseFour(camera, source, request, progress); }
      catch (error) { if (!scramble.trim()) throw error; }
    };
    let result: MultiResult | undefined = first ? await trySparse() : undefined;
    if (!result && scramble.trim()) {
      try { result = await readGrid(camera, source, request, progress); }
      catch (error) { if (first || !sparse) throw error; }
    }
    if (!result && sparse && !first) result = await trySparse();
    const elapsedMs = Math.round(performance.now() - started);
    if (result) return { ...result, elapsedMs };
    return { event, puzzle: videoPuzzle(event), scramble, issue: 'inconsistent', status: 'failed', elapsedMs,
      frames: source.times.length, frameTimes: source.times, coverage: 0, moves: [] };
  } finally { source.close(); }
}
