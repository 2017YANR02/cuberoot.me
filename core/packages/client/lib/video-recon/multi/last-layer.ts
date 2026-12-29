import { viewpoint } from './camera-fit';
import { rigidOrientations } from './cube-geometry';
import { applyTurn, playTurns, type PuzzleGeometry } from './geometry';
import type { GridEvidence } from './grid-readout';
import { gridTerminal } from './grid-verify';
import { matchLayers } from './last-layer-align';
import { withInitialTurn } from './last-layer-boundary';
import { continuousLayer, inspectLayer, type LayerEvidence } from './last-layer-evidence';
import { layerSampler } from './last-layer-pose';
import { poseCache, refineLayer, type LayerAlignment } from './last-layer-refine';
import { releasedLayer } from './last-layer-release';
import { stripEvidence } from './last-layer-strips';
import { sameState } from './search';
import type { MultiResult } from './types';

/** Validate the entry on all NxN stickers. An inner-layer exchange is
 * incompatible even if collapsing each strip to one sticker conceals it. */
function expand(puzzle: PuzzleGeometry, state: Uint8Array) {
  const n = Number(puzzle.id[0]), size = n * n;
  const group = (i: number) => i === 0 ? 0 : i === n - 1 ? 2 : 1;
  return Uint8Array.from(puzzle.solved, (_, i) =>
    state[9 * Math.floor(i / size) + 3 * group(Math.floor(i / n) % n) + group(i % n)]);
}

function verify(
  best: LayerAlignment, evidence: LayerEvidence, strips: ReturnType<typeof stripEvidence>, closeOrder: boolean,
) {
  const { summary: s, phases, challenges, original, sweeps } = evidence;
  if (s.fit < .77 || s.raw < .63 || s.center < .86 || s.strong < .72 || s.coverage < .46 ||
      s.contrast < .85 || s.jump > .55 || s.motion < .02 || s.repeated >= 2 ||
      s.excess > 4.5 || s.idleExcursion > 2 || s.unpaired >= 3) return;
  const uncertain = new Set<number>();
  let weak = 0, disputedPairs = 0;
  for (const [i, test] of challenges.entries()) {
    const raw = original[i];
    if (test.margin < 2 || test.pair < 2 || raw.margin < .6 || raw.pair < .6 ||
        test.leading < .25 || raw.leading <= 0 || test.prior < .35 || test.post < .35) return;
    const low = Math.min(phases[i].fit, phases[i + 1].fit);
    const immediate = phases[i].after + phases[i + 1].before;
    const missing = immediate < 1 && strips[i].local < .5;
    if (low < .48 || missing || raw.margin < 1.5 ||
        best.plan.turns[i].token.endsWith('2') && sweeps[i] < .15) uncertain.add(i);
    if (missing && ++weak > Math.max(1, Math.floor(challenges.length / 7))) return;
    if (test.swapped !== undefined) {
      if (strips[i].order < -.8 || test.swapped < -1 || (raw.swapped ?? 0) < -1.5) return;
      if (strips[i].order < .8 || test.swapped < .75 || (raw.swapped ?? 0) < .3 ||
          closeOrder && i === challenges.length - 2) {
        uncertain.add(i);
        uncertain.add(i + 1);
        disputedPairs++;
      }
    }
  }
  // An order ambiguity flags both turns but represents one disputed boundary.
  if (uncertain.size > .5 * challenges.length || uncertain.size - disputedPairs > .4 * challenges.length) return;
  return uncertain;
}

/** Optional fallback for the end of a reduced solve. No scramble, clip
 * identifier, reference pose or reconstruction enters either alignment.
 * A common PLL proposes a sequence, then separate image samples must
 * support it against local edits as well as other whole algorithms. */
export function readLastLayerRows(
  source: GridEvidence[], puzzle: PuzzleGeometry, text: string, progress: (fraction: number) => void, clipped: boolean,
): MultiResult | undefined {
  const begin = performance.now();
  if (!/^[4567]/.test(puzzle.id) || source.length < 12 || source.length > 310) return;
  if (source.some((r, i) => !Number.isFinite(r.frame.time) || i > 0 && r.frame.time <= source[i - 1].frame.time)) return;
  const sampler = layerSampler(puzzle);
  const settled = gridTerminal(source);
  const release = settled ? undefined : releasedLayer(source, puzzle, sampler, f => progress(f * .42));
  const terminal = settled ?? release?.terminal;
  if (!terminal || terminal.anchor < 10) return;
  const rows = release?.rows ?? source, original = release?.original ?? source;
  const { results, candidates } = matchLayers(rows, terminal.anchor, f => progress(release ? .42 + f * .22 : f * .64));
  if (!results.length || results[0].score < -.18) return;
  const cache = poseCache(rows, sampler), check = release ? poseCache(original, sampler) : cache;
  const anchor = Math.min(rows.length - 1, terminal.anchor + Number(terminal.plateau));
  const refined: LayerAlignment[] = [];
  for (const [i, fit] of results.slice(0, 10).entries()) {
    if (results[0].score - fit.score > .95) break;
    const item = refineLayer(fit, anchor, cache);
    if (item) refined.push(item);
    progress(.64 + .028 * (i + 1));
  }
  refined.sort((a, b) => b.score - a.score);
  const winner = refined[0];
  if (!winner || winner.score < .11 || winner.coarse < -.22) return;
  const close = refined.filter(other => winner.score - other.score < .025);
  for (const other of close.slice(1)) {
    if (winner.plan.body !== other.plan.body || !sameState(winner.plan.states[0], other.plan.states[0])) return;
  }
  // Tied endpoint-equivalent paths can disagree about a final commuting
  // pair. Require a simultaneous view of both strips to change the order.
  const candidatesByOrder = close.map(fit => {
    const best = withInitialTurn(fit, original, sampler, check);
    const evidence = inspectLayer(best, original, sampler, check);
    const strips = stripEvidence(puzzle, original, best, evidence);
    const witnessed = strips.at(-2)!.order >= .8;
    return { best, evidence, strips, witnessed };
  });
  const { best, evidence, strips } = candidatesByOrder.find(c => c.witnessed) ?? candidatesByOrder[0];
  if (best.score < .11 || best.coarse < -.22) return;
  const uncertain = verify(best, evidence, strips, close.length > 1);
  if (!uncertain) return;
  const { plan, intervals } = best;
  const start = intervals[0].from, end = intervals.at(-1)!.to;
  if (start < (release?.from ?? 0) || !continuousLayer(original, best, evidence.motions)) return;
  const turns = plan.turns.map(t => t.token);
  const initial = expand(puzzle, plan.states[0]);
  const setup = plan.turns.slice().reverse().map(t => t.inverse.replace("2'", '2')).join(' ');
  if (sameState(initial, puzzle.solved) || !sameState(playTurns(puzzle, puzzle.parse(setup)), initial) ||
      !sameState(playTurns(puzzle, puzzle.parse(turns.join(' ')), initial), puzzle.solved)) return;
  if (!clipped && start <= 1 && text) {
    let opening;
    try { opening = playTurns(puzzle, puzzle.parse(text)); } catch { return; }
    if (!rigidOrientations(puzzle).some(t => sameState(applyTurn(opening, t), initial))) return;
  }
  const { summary, poses, motions, challenges, phases } = evidence;
  const moves = intervals.map(({ from, to }, i) => ({
    token: turns[i], start: rows[from].frame.time, end: rows[to].frame.time,
    uncertain: uncertain.has(i), ...(uncertain.has(i) && { inferredTiming: true as const }),
  }));
  progress(1);
  return {
    event: puzzle.id, puzzle: puzzle.id, status: 'partial', issue: 'ambiguous', scramble: text || setup,
    moves, segment: { kind: 'suffix', start: rows[start].frame.time, end: rows[end].frame.time, setup },
    frames: rows.length, coverage: summary.coverage * (end - start + 1) / rows.length,
    elapsedMs: performance.now() - begin,
    diagnostics: {
      version: 'grid-reduced-pll-1', width: rows[0].frame.width, height: rows[0].frame.height,
      anchor: end, candidates, finishScore: terminal.confidence, matchFraction: summary.fit,
      track: rows.map(({ frame, fit }, i) => {
        const v = viewpoint(poses[i]);
        return {
          time: frame.time, fit, motion: motions[i],
          pose: [v.x, v.y, v.scale, v.yaw, v.pitch, v.roll, v.perspective],
        };
      }),
      intervals: intervals.map(({ from, to }, i) => ({
        token: turns[i], from, to, peak: Math.round((from + to) / 2), fit: phases[i].fit,
        margin: challenges[i].margin, gain: challenges[i].post, historyGain: challenges[i].prior,
      })),
    },
  };
}
