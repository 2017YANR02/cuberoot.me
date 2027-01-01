import type { ObserveCube } from './cube-preview';
import type { CameraPose } from './projection';
import { releaseEnd, recoverLocation } from './corner-release';
import { playTurns } from './geometry';
import { viewpoint } from './camera-fit';
import { imageChange, measureFrame, type Observation } from './pixels';
import type { MultiResult, PixelFrame } from './types';
import { clamp, cornerMap, cornerRGB, localize } from './corner-observation';
import { proposals, puzzle } from './corner-pose';
import { cornerSearch, type FrameProposals } from './corner-search';
import { readCorners } from './corner-readout';

const MAX_FRAMES = 420;
const MAX_DENSE_FRAMES = 360;
const BUDGET = 32 * 1024 * 1024;

/** Raised blacks plus clipped highlights can turn the mat into apparent
 * white stickers and wash out the hidden edge of the first turn. Estimate
 * a conservative black offset on sparse pixels, leaving edges untouched. */
function stickerColors(data: PixelFrame['data'], recent: number[]) {
  const histogram = new Uint16Array(256),
    saturation = new Uint16Array(1001);
  const stride = 4 * (Math.floor(data.length / 4 / 4096) | 1);
  let samples = 0,
    clipped = 0,
    dark = 0,
    bright = 0;
  for (let i = 0; i < data.length; i += stride) {
    if (data[i + 3] <= 192) continue;
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    histogram[(77 * r + 150 * g + 29 * b) >>> 8]++;
    const value = Math.max(r, g, b),
      low = Math.min(r, g, b);
    if (value >= 128) {
      saturation[Math.round(1000 * (1 - low / value))]++;
      bright++;
    }
    if (r >= 252 || g >= 252 || b >= 252) clipped++;
    if (r < 13 || g < 13 || b < 13) dark++;
    samples++;
  }
  if (samples >= 128 && clipped >= samples * 0.014 && dark < samples * 0.01) {
    let floor = 0,
      remaining = samples * 0.01;
    while (floor < 255 && (remaining -= histogram[floor]) > 0) floor++;
    if (floor >= 21) {
      const offset = Math.min(20, floor - 7);
      const table = Uint8Array.from({ length: 256 }, (_, i) => Math.max(0, i - offset));
      return (r: number, g: number, b: number) => cornerRGB(table[r], table[g], table[b]);
    }
  }
  // Some encoders wash out all six colours. Correct only moderate casts
  // sustained across frames, keeping monochrome input monochrome.
  if (bright < 128) return cornerRGB;
  let peak = 1000,
    count = bright * 0.005;
  while (peak > 0 && (count -= saturation[peak]) > 0) peak--;
  recent.push(peak);
  if (recent.length > 9) recent.shift();
  const median = recent.slice().sort((a, b) => a - b)[Math.floor(recent.length / 2)] / 1000;
  if (median >= 0.85 || median < 0.45) return cornerRGB;
  const boost = Math.min(1.4, 1 + 2.4 * (0.89 - median));
  return (r: number, g: number, b: number) => {
    const y = (77 * r + 150 * g + 29 * b) / 256;
    return cornerRGB(
      clamp(Math.round(y + (r - y) * boost), 0, 255),
      clamp(Math.round(y + (g - y) * boost), 0, 255),
      clamp(Math.round(y + (b - y) * boost), 0, 255),
    );
  };
}

/** Estimate non-content bars once. Keep all coordinates in the source view,
 * spending the same sample density on the active picture as an unboxed clip. */
function pictureBounds(frame: PixelFrame, edge: number) {
  const { data, width: w, height: h } = frame;
  function margin(start: number, length: number, step: number, count: number, stride: number) {
    const limit = Math.floor(length * 0.35),
      delta = Math.max(1, Math.floor(count / 96));
    for (let i = 0; i < limit; i++) {
      for (let j = 0; j < count; j += delta) {
        const k = 4 * (start + i * step + j * stride);
        if (data[k + 3] > 192 && Math.max(data[k], data[k + 1], data[k + 2]) > 14) return i;
      }
    }
    return 0;
  }

  const x = margin(0, w, 1, h, w),
    y = margin(0, h, w, w, 1);
  const width = w - x - margin(w - 1, w, -1, h, w);
  const height = h - y - margin(w * (h - 1), h, -w, w, 1);
  if (
    width < 0.45 * w ||
    height < 0.45 * h ||
    Math.max(w - width, h - height) < 4 ||
    width * height > 1024 * 1024
  )
    return;
  const scale = Math.min(1, edge / Math.max(width, height));
  return { x, y, width, height, scale, sourceWidth: w, sourceHeight: h };
}
function contentFrame(frame: PixelFrame, rect: ReturnType<typeof pictureBounds>) {
  if (!rect) return frame;
  const { width, height, x, y } = rect;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let j = 0; j < height; j++) {
    const p = ((y + j) * frame.width + x) * 4;
    data.set(frame.data.subarray(p, p + width * 4), j * width * 4);
  }
  return { time: frame.time, data, width, height };
}
/** Specialised centreless-cube pass. The only evidence accepted here is
 * RGBA pixels, presentation timestamps and an optional user setup. Keep
 * two quantised channels and release the decoder's frame synchronously.
 * Returning undefined allows the general reconstruction to take over. */
export function createCornerTracker(duration: number, observe?: ObserveCube) {
  const started = performance.now();
  const frames: Observation[] = [];
  const recent: number[] = [];
  const planned = clamp(Math.ceil(duration * 30) + 3, 1, MAX_FRAMES);
  const edge = Math.min(210, Math.floor(Math.sqrt(BUDGET / (planned * 2))));
  const period = duration * 30 > MAX_FRAMES - 3 ? duration / (MAX_FRAMES - 3) : 0;
  let rect: ReturnType<typeof pictureBounds>;
  let next = 0,
    bytes = 0;
  let disabled = !(duration > 0 && duration <= 75);

  const extra: Observation[] = [],
    extraRecent: number[] = [];
  let useExtra = duration <= 6,
    extraBytes = 0;
  function disableExtra() {
    useExtra = false;
    extra.length = 0;
    extraBytes = 0;
  }
  // Both clocks pass through the same decoder. Keep each main observation
  // once, with a separate colour history so auxiliary frames cannot perturb
  // the default result. Dropping extra evidence never drops the main path.
  function addDense(frame: PixelFrame & { extra?: true }) {
    if (!frame.extra || disabled || !useExtra) return;
    if (!frames.length) return disableExtra();
    const { width, height, time } = frame;
    if (
      !Number.isFinite(time) ||
      time <= frames[frames.length - 1].time ||
      (extra.length && time <= extra[extra.length - 1].time) ||
      width < 2 ||
      height < 2 ||
      frame.data.length !== width * height * 4 ||
      (rect && (rect.sourceWidth !== width || rect.sourceHeight !== height))
    )
      return disableExtra();
    const content = contentFrame(frame, rect);
    const obs = measureFrame(content, edge, stickerColors(content.data, extraRecent));
    extraBytes += obs.ink.byteLength + obs.light.byteLength;
    if (
      bytes + extraBytes > BUDGET ||
      frames.length + extra.length >= MAX_DENSE_FRAMES ||
      obs.width !== frames[0].width ||
      obs.height !== frames[0].height
    )
      return disableExtra();
    extra.push(obs);
  }
  function add(frame: PixelFrame) {
    if (disabled || frame.time + 1e-7 < next) return;
    if (!frames.length) rect = pictureBounds(frame, edge);
    if (rect && (rect.sourceWidth !== frame.width || rect.sourceHeight !== frame.height)) {
      disabled = true;
      frames.length = 0;
      return disableExtra();
    }
    const content = contentFrame(frame, rect);
    const obs = measureFrame(content, edge, stickerColors(content.data, recent));
    bytes += obs.ink.byteLength + obs.light.byteLength;
    if (
      bytes > BUDGET ||
      frames.length >= MAX_FRAMES ||
      (frames.length &&
        (obs.width !== frames[0].width ||
          obs.height !== frames[0].height ||
          obs.time <= frames[frames.length - 1].time))
    ) {
      disabled = true;
      frames.length = 0;
      return disableExtra();
    }
    if (period) next = frames.length ? next + period : frame.time + period;
    frames.push(obs);
    if (
      useExtra &&
      (bytes + extraBytes > BUDGET ||
        frames.length + extra.length > MAX_DENSE_FRAMES ||
        (extra.length && extra[extra.length - 1].time >= frame.time))
    )
      disableExtra();
  }
  function analyze(scramble: string, progress: (fraction: number) => void): MultiResult | undefined {
    if (frames.length < 5) return;
    let opening: Uint8Array | undefined;
    if (scramble) {
      if (scramble.length > 12000) return;
      try {
        opening = playTurns(puzzle, puzzle.parse(scramble));
      } catch {
        return;
      }
    }
    // Try a second, motion-sensitive locator only on short clips where the
    // primary track jumps by roughly a cube width between consecutive views.
    // A small, discontinuous track is more likely to be a distraction.
    const initial = localize(frames);
    const lost =
      frames.length <= 180 &&
      initial.spots.some(
        (p, i) =>
          i && Math.hypot(p.x - initial.spots[i - 1].x, p.y - initial.spots[i - 1].y) > 0.9 * initial.side,
      );
    const first = lost && initial.side < 0.18 * frames[0].width;
    type Pass = 'primary' | 'recover' | 'dense';
    const methods: Pass[] = lost ? (first ? ['recover', 'primary'] : ['primary', 'recover']) : ['primary'];
    // A denser search needs a close subject and real additional samples.
    // It is reserved for a failed track or an ambiguous apparent half turn.
    if (
      useExtra &&
      extra.length >= Math.max(4, 0.4 * frames.length) &&
      initial.side >= Math.max(16, 0.17 * Math.min(frames[0].width, frames[0].height))
    )
      methods.push('dense');
    const budget = methods.length + Number(methods.includes('dense'));
    for (const [i, pass] of methods.entries()) {
      const dense = pass === 'dense';
      const samples = dense ? frames.concat(extra).sort((a, b) => a.time - b.time) : frames;
      const portion = (value: number) => progress((i + value * (dense ? 2 : 1)) / budget);
      const region = pass === 'primary' ? initial : recoverLocation(samples, dense);
      const candidate = attempt(samples, region, opening, scramble, portion, dense, methods.includes('dense'));
      if (!candidate) continue;
      progress(1);
      return candidate.output;
    }
    progress(1);
  }
  function attempt(
    samples: Observation[],
    region: ReturnType<typeof localize>,
    opening: Uint8Array | undefined,
    scramble: string,
    portion: (v: number) => void,
    dense: boolean,
    allowExtra: boolean,
  ) {
    const { side, spots, background } = region;
    const recover = !!background;

    if (side < 12 || spots.filter((s) => s.score > 0.21).length < 0.48 * samples.length) return;
    const changes = samples.map((frame, i) => {
      if (!i) return 0;
      const { x, y } = spots[i];
      return imageChange(samples[i - 1], frame, { x, y, size: side * 1.42, confidence: 1 });
    });
    if (!changes.some((value) => value > 0.095)) return;
    // Reuse one extra channel. The pose extractor consumes these pixels
    // synchronously and retains only a few candidate projections per view.
    const channel = background ? new Uint8Array(background.length) : undefined;
    const show = (i: number, pose: CameraPose, state?: Uint8Array, reverse?: boolean) => {
      const sample = samples[i];
      observe?.(sample.time, rect ? rect.sourceWidth * rect.scale : sample.width, rect
        ? { ...pose, x: pose.x + rect.x * rect.scale, y: pose.y + rect.y * rect.scale }
        : pose, state, reverse);
    };
    const input = samples.map((obs, i) => {
      if ((i & 3) === 0) portion(0.04 + (0.77 * i) / samples.length);
      if (background && channel) {
        for (let j = 0; j < channel.length; j++) {
          const v = obs.ink[j],
            c = v & 15;
          channel[j] = c === background[j] ? c | (Math.floor((v >>> 4) * 0.09) << 4) : v;
        }
        obs = { ...obs, ink: channel };
      }
      const poses = proposals(cornerMap(obs, spots[i], side));
      if (observe && poses.length) show(i, poses[0]);
      return { time: obs.time, movement: changes[i], poses };
    });
    portion(0.82);
    const times = samples.map((f) => f.time);
    const release = releaseEnd(input);
    // Prefer all available samples on a stable track. On a broken one
    // try the corroborated release first, avoiding stationary distractors.
    const counts = [input.length];
    if (release < input.length - 1) {
      if (recover) counts.unshift(release);
      else counts.push(release);
    }
    for (const [i, count] of counts.entries()) {
      if (i) portion(0.94);
      const trajectory = cornerSearch(input.slice(0, count), opening, recover, observe && show);
      if (!trajectory) continue;
      const result = verify(trajectory, times, changes, opening, scramble, dense);
      if (!result) continue;
      if (!dense && allowExtra && result.ambiguous) {
        return refineHalfTurns(result, input, count, opening, scramble, recover) ?? result;
      }
      return result;
    }
  }
  // With a plausible main track, reuse its poses. Inspect extra frames
  // only around unresolved half turns. The refined search must still
  // pass every confidence check and match every main-track plateau.
  function refineHalfTurns(
    result: NonNullable<ReturnType<typeof verify>>,
    input: FrameProposals[],
    count: number,
    opening: Uint8Array | undefined,
    scramble: string,
    recover: boolean,
  ) {
    const more = frames.concat(extra).sort((a, b) => a.time - b.time);
    const windows = result.output.moves.filter((m) => m.token.includes('2'));
    const { side, spots } = localize(more);
    const kept: typeof input = [],
      indices: number[] = [];
    let mainIndex = 0,
      last = 0;
    for (const [j, item] of more.entries()) {
      const main = frames[mainIndex] === item;
      if (!main && !windows.some((m) => item.time >= m.start - 0.16 && item.time <= m.end + 0.16)) continue;
      const movement = j ? imageChange(more[last], item, { ...spots[j], size: 1.42 * side, confidence: 1 }) : 0;
      const poses = main ? input[mainIndex++].poses : proposals(cornerMap(item, spots[j], side));
      kept.push({ time: item.time, movement, poses });
      indices.push(j);
      last = j;
    }
    const until = kept.filter((f) => f.time <= input[count - 1].time).length;

    if (until <= count) return;
    const path = cornerSearch(kept.slice(0, until), opening, recover);
    if (!path) return;
    const fine = verify(
      path,
      kept.map((f) => f.time),
      kept.map((f) => f.movement),
      opening,
      scramble,
      true,
    );

    if (
      !fine?.physical ||
      fine.signature.length !== result.signature.length ||
      fine.signature.some((k, j) => k !== result.signature[j])
    )
      return;
    const r = fine.output,
      d = r.diagnostics!;
    // Intervals use the full source clock. Each tracked
    // observation keeps its own timestamp, including gaps.
    d.anchor = indices[d.anchor];
    for (const q of d.intervals) {
      q.from = indices[q.from];
      q.to = indices[q.to];
      q.peak = indices[q.peak];
    }
    r.frames = more.length;
    r.frameTimes = more.map((f) => f.time);

    return fine;
  }
  function verify(
    trajectory: NonNullable<ReturnType<typeof cornerSearch>>,
    times: number[],
    changes: number[],
    opening: Uint8Array | undefined,
    scramble: string,
    dense: boolean,
  ) {
    const base = readCorners(trajectory, times, scramble, opening);
    if (!base || !credible(base, times.length)) return;
    let r = base;
    if (!base.stationary && base.hasMiddle) {
      const detail = readCorners(trajectory, times, scramble, opening, true);
      if (detail?.physical && credible(detail, times.length)) r = detail;
    }
    const coverage = (r.coverage * r.poses.length) / times.length;
    const steps = r.intervals;
    const moves = steps.map(({ token, from, to }, i) => {
      // A state change is sampled between neighbouring timestamps. Expand
      // by up to one sample, without overlapping the adjacent turn.
      const before = steps[i - 1]?.to ?? 0,
        after = steps[i + 1]?.from ?? times.length - 1;
      const start = Math.max((times[before] + times[from]) / 2, times[Math.max(0, from - 1)]);
      const end = Math.min((times[after] + times[to]) / 2, times[Math.min(times.length - 1, to + 1)]);
      return { token, start, end, uncertain: false };
    });
    const diagnostics: NonNullable<MultiResult['diagnostics']> = {
      version: dense ? 'corner-dense-2' : 'corner-grid-2',
      width: rect ? Math.round(rect.sourceWidth * rect.scale) : frames[0].width,
      height: rect ? Math.round(rect.sourceHeight * rect.scale) : frames[0].height,
      anchor: r.anchor,
      finishScore: r.finishScore,
      candidates: trajectory.candidates,
      matchFraction: r.matchFraction,
      intervals: steps.map(({ from, to, token, margin, localMargin, fit }) => {
        let peak = from + 1;
        for (let i = peak + 1; i <= to; i++) if (changes[i] > changes[peak]) peak = i;
        return { from, to, token, margin, fit, peak, gain: localMargin, historyGain: margin - localMargin };
      }),
      track: r.poses.map(({ x, y, scale }, i) => {
        const { yaw, pitch, roll } = viewpoint({ ...r.basis[i], x, y, scale, perspective: 0 });
        return {
          time: times[i],
          pose: [
            x + (rect ? rect.x * rect.scale : 0),
            y + (rect ? rect.y * rect.scale : 0),
            scale,
            yaw,
            pitch,
            roll,
            0,
          ],
          fit: r.stats[i].agreement,
          motion: changes[i],
        };
      }),
    };
    const result: MultiResult = {
      event: '222',
      puzzle: '222',
      status: opening ? 'matched' : 'inferred',
      scramble: r.setup,
      initialGrip: r.grip || undefined,
      moves,
      frames: times.length,
      frameTimes: times,
      elapsedMs: performance.now() - started,
      coverage,
      diagnostics,
    };
    return {
      output: result,
      ambiguous: r.ambiguous && !r.physical,
      physical: r.physical,
      signature: r.signature,
    };
  }
  function finish(scramble = '', progress: (fraction: number) => void = () => {}): MultiResult | undefined {
    if (disabled) return;
    disabled = true;
    try {
      return analyze(scramble.trim(), progress);
    } finally {
      frames.length = 0;
      disableExtra();
    }
  }
  return { add, addDense, finish };
}

function credible(r: NonNullable<ReturnType<typeof readCorners>>, count: number) {
  const coverage = (r.coverage * r.poses.length) / count;
  // The endpoint is assumed during the reverse search, so it must also
  // be independently visible. Reject clips with no multicoloured start,
  // mutually inconsistent time directions or unsupported layer changes.
  if (
    r.initial < 2 ||
    r.terminal < 2 ||
    r.finishScore < 0.62 ||
    coverage < 0.55 ||
    r.activeCoverage < 0.76 ||
    // A fixed view additionally requires a direct physical layer match
    // at every plateau. In that case allow a little more hand occlusion.
    r.matchFraction < (r.stationary ? 0.8 : 0.84) ||
    r.mutual < 0.82 ||
    !r.sameOpening ||
    !r.sameFinish
  )
    return false;
  const steps = r.intervals;
  const strong = steps.filter((s) => s.localMargin > 0.25).length;
  if (
    strong < 0.6 * steps.length ||
    steps.some((s) => s.margin < 0.08 || (!s.agreement && (s.localMargin < 0.08 || !s.visible || s.fit < 0.64)))
  )
    return false;

  return true;
}
