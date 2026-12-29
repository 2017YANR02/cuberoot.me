import { border, type GridEvidence } from './grid-readout';
import { layerPlans, type LayerPlan } from './last-layer-plans';

export interface LayerInterval { from: number; to: number }
export interface LayerFit {
  plan: LayerPlan;
  score: number;
  intervals: LayerInterval[];
}

function sample(row: GridEvidence) {
  let mass = 0;
  const cells: number[] = [];
  for (const k of border) if (row.counts[k] > .02) {
    cells.push(k);
    mass += row.counts[k];
  }
  const confidence = Math.min(1, Math.max(.2, 2 * row.centerScore / Math.max(.1, row.mass) + .25));
  const weight = confidence / Math.max(8, mass);
  return { cells, votes: row.fixed, mass, weight };
}

/** Jointly fit the beginning, turn boundaries and idle spans. A missing
 * intermediate image cannot count as evidence of a different turn. */
export function layerAligner(rows: GridEvidence[], anchor: number) {
  const start = Math.max(0, anchor - 92), n = anchor + 1 - start;
  const obs = rows.slice(start, anchor + 1).map(sample);
  const values = new Float32Array(32 * n), path = new Int8Array(32 * n);
  const scores = new Float32Array(32 * n);
  return (plan: LayerPlan): LayerFit | undefined => {
    const { turns, states } = plan, m = turns.length;
    if (m >= n || m >= 32) return;
    for (let k = 0; k <= m; k++) {
      const state = states[k];
      for (let t = k; t < n - m + k; t++) {
        const { cells, votes, weight, mass } = obs[t];
        let hits = -.075 * mass;
        for (let j = 0; j < cells.length; j++) {
          const i = cells[j];
          hits += votes[i * 6 + state[i]];
        }
        values[k * n + t] = Math.max(-2, 10 * weight * hits);
      }
    }
    for (let t = 0; t < n - m; t++) {
      scores[t] = values[t] + (t ? .45 * values[t - 1] : 0) + (t > 1 ? .3 * values[t - 2] : 0);
    }
    for (let k = 1; k <= m; k++) {
      const twice = turns[k - 1].token.endsWith('2');
      const typical = twice ? 2.85 : 1.7;
      for (let t = k; t < n - m + k; t++) {
        const i = k * n + t;
        let best = t === k ? -Infinity : scores[i - 1] + .45 * values[i] - .38;
        let duration = 0;
        const max = Math.min(t - k + 1, twice ? 6 : 4);
        for (let d = 1; d <= max; d++) {
          const penalty = .21 * (d - typical) ** 2;
          let s = scores[i - n - d] + values[i] - penalty;
          for (let j = 1; j < d; j++) {
            s += .28 * Math.max(values[i - j], values[i - n - j]) - .16;
          }
          if (s > best) { best = s; duration = d; }
        }
        scores[i] = best;
        path[i] = duration;
      }
    }
    const intervals: LayerInterval[] = [];
    let t = n - 1;
    for (let k = m; k > 0; k--) {
      while (t > 0 && !path[k * n + t]) t--;
      const d = path[k * n + t];
      if (!d) return;
      intervals.unshift({ from: start + t - d, to: start + t });
      t -= d;
    }
    return { plan, score: scores[(m + 1) * n - 1] / (m + 2), intervals };
  };
}

export function matchLayers(rows: GridEvidence[], anchor: number, progress: (fraction: number) => void) {
  const align = layerAligner(rows, anchor);
  const results: LayerFit[] = [];
  let candidates = 0;
  for (const plan of layerPlans()) {
    const fit = align(plan);
    if (fit && (results.length < 16 || fit.score > results[15].score)) {
      results.push(fit);
      results.sort((a, b) => b.score - a.score);
      if (results.length > 16) results.pop();
    }
    if (!(++candidates & 255)) progress(Math.min(.99, candidates / 5000));
  }
  return { results, candidates };
}
