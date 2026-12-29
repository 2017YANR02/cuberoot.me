import { viewpoint } from './camera-fit';
import { ftoActions, gripPose } from './fto-actions';
import { denseFto } from './fto-dense';
import { fto, sampleFto, type FtoFrame } from './fto-observation';
import { readFtoPath, sameFtoState } from './fto-path';
import { estimateFtoPose } from './fto-pose';
import { ftoSilhouette } from './fto-silhouette';
import { balanceFto, stableFto } from './fto-stable';
import { traceFto } from './fto-trajectory';
import { playTurns, type Turn } from './geometry';
import { locatePuzzle, type PuzzleLocation } from './locator-model';
import type { CubePoseEstimate } from './locator-pose-estimator';
import type { MultiIssue, MultiResult, PixelFrame, VideoTurn } from './types';

const MAX_FRAMES = 640;
const BUDGET = 32 * 1024 * 1024;
const layer = (s: { move: number; display?: Turn }) => s.display ?? ftoActions[s.move];

/** The public input is time-stamped pixels plus an optional scramble. A
 * detector shared with the general tracker may pass source-pixel estimates.
 * Keep at most 32 MiB of downscaled pixels and discard them on finish. */
export function createFtoTracker(duration: number) {
  const started = performance.now();
  const frames: FtoFrame[] = [];
  const stride = Math.max(1, Math.ceil(duration * 30 / (MAX_FRAMES - 3)));
  const samples = Math.ceil(duration * 30 / stride) + 3;
  const edge = Math.min(192, Math.floor(Math.sqrt(BUDGET / (samples * 4))));
  let disabled = !(duration > 0 && duration <= 80);
  let input = 0, bytes = 0;

  function add(frame: PixelFrame, region?: PuzzleLocation, estimate?: CubePoseEstimate) {
    if (disabled) return;
    const index = input++;
    if (index % stride) return;
    if (!estimate && !region && index % 6 === 0 && arguments.length === 1) region = locatePuzzle(frame);
    const seed = estimate ?? (region && estimateFtoPose(frame, region));
    const sample = sampleFto(frame, edge, seed);
    bytes += sample.data.byteLength;
    if (bytes > BUDGET || frames.length >= MAX_FRAMES || (frames.length &&
        (sample.width !== frames[0].width || sample.height !== frames[0].height ||
        sample.time <= frames[frames.length - 1].time))) {
      disabled = true;
      frames.length = 0;
      return;
    }
    frames.push(sample);
  }

  function analyze(scramble: string, progress: (fraction: number) => void): MultiResult | undefined {
    if (frames.length < 5 || scramble.length > 12000) return;
    let opening: Uint8Array | undefined;
    if (scramble) {
      try {
        const tokens = fto.parse(scramble);
        if (!tokens.length || tokens.length > 2048) return;
        opening = playTurns(fto, tokens);
      } catch { return; }
    }
    const tracked = traceFto(frames, fraction => progress(.78 * fraction));
    if (!tracked) return;
    const coverage = tracked.filter(row => row.fit > .23 && row.total > 5).length / tracked.length;
    if (coverage < .52) return;
    let balanced: typeof tracked;
    const adjusted = () => balanced ??= balanceFto(frames, tracked);
    const still = (): MultiResult | undefined => {
      if (!sameFtoState(adjusted(), opening)) return;
      progress(1);
      return { event: 'fto', puzzle: 'fto', status: 'failed', issue: 'no-motion', scramble, moves: [],
        frames: tracked.length, frameTimes: tracked.map(row => row.time), elapsedMs: performance.now() - started, coverage };
    };
    if (!tracked.some(row => row.motion > .09)) {
      const result = still();
      if (result) return result;
    }
    const stable = stableFto(frames, tracked);
    function supported(p: ReturnType<typeof denseFto>) {
      return p && p.agreement >= .9 && p.steps.every(s => s.fit > .6 && s.overlap > 3 && (!s.move || s.gain >= -.5)) &&
        (p.joined || p.margin > .7) ? p : undefined;
    }
    const table = stable && ftoSilhouette(frames, stable);
    let fixed = stable && supported(denseFto(stable, table, opening));
    progress(.83);
    // A simultaneous wide turn can look like a slice followed by its
    // adjacent cap. Test the coupled transition before reporting two moves.
    const compareWide = fixed?.steps.some(s => ftoActions[s.move].token.includes('s'));
    let mobile = !fixed || compareWide ? (stable || adjusted()) : undefined;
    let moving = mobile && supported(denseFto(mobile, undefined, opening, table));
    // Regression can blur the short, clear pose between two genuine
    // changes of grip. Retry with the independently tracked frames.
    if (mobile && table && (!moving || opening && !moving.joined)) {
      const other = supported(denseFto(adjusted(), undefined, opening));
      if (other && (!moving || other.joined)) {
        mobile = adjusted();
        moving = other;
      }
    }
    if (fixed && moving) {
      if (moving.count < fixed.count && moving.agreement + .04 >= fixed.agreement &&
          (!fixed.joined || moving.joined)) fixed = undefined;
      else moving = undefined;
    }
    progress(.88);
    const rows = fixed ? stable! : moving ? mobile! : tracked;
    const path = fixed || moving || readFtoPath(tracked, opening);
    if (!path || path.agreement < .76) return still();
    const turns = path.steps.filter(step => step.move);
    const count = turns.length;
    const strong = turns.filter(s => s.margin > .15).length;
    const gains = turns.filter(s => s.gain > .25 && s.overlap > 3).length;
    // Unknown endpoints can only support a draft. Demand the same motion
    // from both directions, including any change of representative grip.
    if (!count || gains < .4 * count || (path.unknown &&
        (count < 2 || (path.mutual ?? 0) < .78 || path.agreement < .82 || strong < .35 * count))) return still();
    progress(.96);
    const times = rows.map(row => row.time);
    const n = rows.length;
    const fps = (n - 1) / (times[n - 1] - times[0]);
    const radius = Math.max(1, Math.round(.095 * fps));
    const moves: VideoTurn[] = [];
    const { pauses, steps } = path;
    const intervals = steps.flatMap((s, i) => {
      if (!s.move) return [];
      const a = pauses[i], b = pauses[i + 1];
      const from = Math.max(a.center, a.end - radius), to = Math.min(b.center, b.start + radius);
      let peak = from + 1;
      for (let j = peak + 1; j <= to; j++) if (rows[j].motion > rows[peak].motion) peak = j;
      const token = layer(s).token;
      const uncertain = s.overlap < 3 || s.fit < .5 || (!path.joined && path.margin < .4 && s.margin < .15);
      moves.push({ token, start: times[from], end: times[to], uncertain });
      return [{ from, to, peak, token, margin: s.margin, gain: s.gain, fit: s.fit }];
    });
    // Neither a near-solved opening nor a mostly hidden ending establishes
    // a complete solve. In those cases keep the trace without inventing a
    // scramble by reversing an isolated algorithm.
    let issue: MultiIssue | undefined;
    if (!path.finish.visible || path.unknown) issue = 'no-finish';
    else if (opening && !path.joined) issue = 'inconsistent';
    else if (!opening && (path.start.visible || !path.reverse)) issue = 'ambiguous';
    else if (coverage < .66 || path.agreement < (path.joined ? .8 : .85) ||
      (!path.joined && (path.margin < .4 || strong < .6 * count || gains < .7 * count)) ||
      moves.some(m => m.uncertain)) issue = 'ambiguous';

    const setup = scramble || (issue ? '' : turns.slice().reverse().map(s => layer(s).inverse).join(' '));
    if (!issue) {
      const replay = playTurns(fto, fto.parse([setup, path.initialGrip, ...moves.map(m => m.token)].join(' ')));
      if (replay.some((c, k) => c !== fto.solved[k])) issue = 'inconsistent';
    }
    // A visible solved opening also allows replay of a scramble in progress.
    // Require three independent faces before using an empty prefix setup.
    const prefix = !opening && issue === 'no-finish' && !path.unknown && !path.reverse &&
      path.start.faces >= 3 && path.start.score > .92 && path.start.total >= 18 &&
      path.agreement >= .85 && coverage > .7 && path.margin > .4 &&
      strong >= .6 * count && gains >= .7 * count && moves.every(m => !m.uncertain);
    let active = 0;
    const diagnostics: NonNullable<MultiResult['diagnostics']> = {
      version: fixed ? 'fto-dense-1' : moving ? 'fto-moving-2' : 'fto-grid-2',
      width: frames[0].width, height: frames[0].height,
      paletteOrder: path.paletteOrder,
      anchor: pauses[pauses.length - 1].center, finishScore: path.finish.score,
      candidates: path.candidates, matchFraction: path.agreement, intervals,
      track: rows.map(({ time, pose, fit, motion }, i) => {
        while (active + 1 < pauses.length && pauses[active + 1].start <= i) active++;
        const { x, y, scale, yaw, pitch, roll, perspective } = viewpoint(gripPose(pose, path.orientation[active]));
        return { time, pose: [x, y, scale, yaw, pitch, roll, perspective], fit, motion };
      }),
    };
    progress(1);
    return {
      event: 'fto', puzzle: 'fto', status: issue ? 'partial' : opening ? 'matched' : 'inferred',
      issue, scramble: setup, initialGrip: path.initialGrip, moves, frames: n, frameTimes: times,
      segment: prefix ? { kind: 'prefix', setup: '', start: times[pauses[0].start],
        end: times[pauses[pauses.length - 1].end] } : undefined,
      elapsedMs: performance.now() - started, coverage, diagnostics,
    };
  }

  function finish(scramble = '', progress: (fraction: number) => void = () => {}): MultiResult | undefined {
    if (disabled) return;
    disabled = true;
    try { return analyze(scramble.trim(), progress); }
    finally { frames.length = 0; }
  }
  return { add, finish };
}
