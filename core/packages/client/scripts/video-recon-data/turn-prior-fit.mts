import { cleanReconAlgForPlayer, stripReconAnnotations } from '@cuberoot/shared/recon-completion';
import { CUBE_ORIENTATIONS } from '@cuberoot/shared/timer/cube-orientation';
import {
  classes, contexts, facePermutation, outerTurnId, scale, turnContext, type TurnPriorGrid,
} from '../../lib/video-recon/multi/turn-prior-vocabulary.ts';

// Fix the smoothing and independent split rate before reading validation
// text. No model selection on validation or on any video labels.
export const fitSettings = { splitRate: 0.16, backoff: 18, uniformMix: 0.14, maxBonus: 2 };

/** Keep rotations as action boundaries with a known face map. Middle
 * and wide turns are deliberate context breaks on a reduced NxN. */
export function parseHistory(solution: string) {
  // Allow the player's group repeats while bounding their expansion,
  // including nested repeats and factors obscured by annotation marks.
  if (solution.length > 2048) return null;
  const text = stripReconAnnotations(solution.replace(/\/\/.*$/gm, ''));
  let growth = 1;
  for (const match of text.matchAll(/\)(\d+)/g)) {
    growth *= Number(match[1]);
    if (growth < 1 || growth > 32) return null;
  }
  const tokens = cleanReconAlgForPlayer(text).trim().split(/\s+/)
    .map(t => t.replace(/^[XYZ]/, c => c.toLowerCase()).replace(/2'$/, '2'));
  if (tokens.length > 256 || !tokens.every(t => /^(?:[URFDLB]w?|[urfdlbMESmesxyz])(?:2|')?$/.test(t))) return null;
  return tokens;
}

function variants(token?: string): [string[], number][] {
  if (!token) return [[[], 1]];
  if (outerTurnId(token) < 0 || !token.endsWith('2')) return [[[token], 1]];
  const { splitRate } = fitSettings;
  const face = token[0], inverse = face + "'";
  return [[[token], 1 - splitRate], [[face, face], splitRate / 2], [[inverse, inverse], splitRate / 2]];
}

/** Nearest later move first. Keep observed corrections like R R' intact.
 * Marginalize over a double being read as two quarter turns without
 * adding spurious long-range correlations to nearby doubles. */
function observe(counts: Float64Array, tokens: string[]) {
  const windows = [...tokens.map(variants), variants(), variants()];
  for (let i = 0; i < tokens.length; i++) {
    if (outerTurnId(tokens[i]) < 0) continue;
    for (const [a, p] of windows[i]) for (const [b, q] of windows[i + 1]) for (const [c, r] of windows[i + 2]) {
      const seq = [...a, ...b, ...c];
      for (let j = 0; j < a.length; j++) {
        const id = outerTurnId(a[j]);
        const row = turnContext(seq[j + 1], seq[j + 2]);
        const weight = p * q * r;
        counts[id] += weight;
        if (row > 0) counts[row * classes + id] += weight;
        if (row > classes) counts[Math.floor((row - 1) / classes) * classes + id] += weight;
      }
    }
  }
}

/** Rotate each entire n-gram through the proper rotation group. Average
 * the counts so a single observation never becomes 24 independent ones. */
function poolGrips(counts: Float64Array) {
  const pooled = new Float64Array(counts.length);
  for (const { value } of CUBE_ORIENTATIONS) {
    const map = facePermutation(value);
    for (let row = 0; row < contexts; row++) {
      const pair = row - 1 - classes;
      const rotated = row === 0 ? 0 : row <= classes ? 1 + map[row - 1]
        : 1 + classes + classes * map[Math.floor(pair / classes)] + map[pair % classes];
      for (let i = 0; i < classes; i++) pooled[row * classes + i] += counts[rotated * classes + map[i]];
    }
  }
  return pooled.map(n => n / CUBE_ORIENTATIONS.length);
}

function quantize(counts: Float64Array) {
  const { backoff, uniformMix, maxBonus } = fitSettings;
  const probs = new Float64Array(counts.length);
  for (let row = 0; row < contexts; row++) {
    const start = row * classes;
    const total = counts.subarray(start, start + classes).reduce((a, b) => a + b, 0);
    const shorter = row > classes ? Math.floor((row - 1) / classes) * classes : 0;
    for (let i = 0; i < classes; i++) {
      const prior = row ? probs[shorter + i] : 1 / classes;
      probs[start + i] = (counts[start + i] + backoff * prior) / (total + backoff);
    }
  }
  return Array.from(probs, p => {
    const score = Math.log(uniformMix + (1 - uniformMix) * p * classes);
    return Math.round(scale * Math.max(-maxBonus, Math.min(maxBonus, score)));
  });
}

export function fit(histories: string[][]): TurnPriorGrid {
  const counts = new Float64Array(classes * contexts);
  for (const tokens of histories) observe(counts, tokens);
  return { invariant: quantize(poolGrips(counts)), oriented: quantize(counts) };
}

/** Evaluate the actual quantized logits after a per-context softmax.
 * Tied ranks share credit, especially for the rotation-invariant prior. */
function measure(histories: string[][], grid: number[], depth: number) {
  let n = 0, nll = 0, top1 = 0, top3 = 0;
  for (const tokens of histories) for (let i = 0; i < tokens.length; i++) {
    const id = outerTurnId(tokens[i]);
    if (id < 0) continue;
    const start = classes * turnContext(depth >= 1 ? tokens[i + 1] : undefined, depth >= 2 ? tokens[i + 2] : undefined);
    const truth = grid[start + id];
    let mass = 0, better = 0, tied = 0;
    for (let j = 0; j < classes; j++) {
      const logit = grid[start + j];
      mass += Math.exp((logit - truth) / scale);
      if (logit > truth) better++;
      if (logit === truth) tied++;
    }
    n++;
    nll += Math.log(mass);
    top1 += better === 0 ? 1 / tied : 0;
    top3 += Math.max(0, Math.min(1, (3 - better) / tied));
  }
  if (!n) throw new Error('No outer moves to evaluate');
  return { depth, n, nll: nll / n, perplexity: Math.exp(nll / n), top1: top1 / n, top3: top3 / n };
}

export function evaluate(histories: string[][], grid: TurnPriorGrid) {
  return {
    uniform: measure(histories, Array(classes).fill(0), 0),
    invariant: [0, 1, 2].map(d => measure(histories, grid.invariant, d)),
    oriented: [0, 1, 2].map(d => measure(histories, grid.oriented, d)),
  };
}
