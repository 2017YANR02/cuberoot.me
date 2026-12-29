import { evenCases, type EvenCase } from './even-paths';
import { scoreView, type EvenFrame } from './even-readout';

const gains = [.12, .95, 1, 1, .91, 1];

/** Compare the visible length of the edge strip with the entire row.
 * Exclude gaps and occluded pixels. Keep a reading only if the middle
 * and both corners are visible on at least two parallel scan lines. */
function edgeFraction(
  at: (x: number, y: number) => number,
  s: { x: number; y: number; ux: number; uy: number; a: number; b: number },
) {
  let sum = 0, count = 0;
  for (const u of [-.02, 0, .02]) {
    let left = 0, right = 0, center = 0, first = 57, end = -57;
    for (let i = -56; i <= 56; i++) {
      const t = i / 100;
      const c = at(s.x + t * s.ux - u * s.uy, s.y + t * s.uy + u * s.ux) & 15;
      if (c === s.a) {
        if (i < 0) left++; else right++;
        first = Math.min(first, i);
        end = i;
      }
      if (c === s.b) center++;
    }
    const amount = left + right + center;
    if (left < 8 || right < 8 || center < 35 || amount < 76 || end - first < 80) continue;
    sum += center / amount;
    count++;
  }
  return count >= 2 ? sum / count : undefined;
}

/** The swapped edge and its two corners form a stripe with equal
 * ends and an opposite middle. Find it without trusting a seam estimate
 * that may be off by a full sticker during a two-handed turn. */
function stripes(row: EvenFrame, order: number, side: number) {
  const { pose, frame: { ink, width, height } } = row;
  const at = (x: number, y: number) => x < 0 || x >= width || y < 0 || y >= height ? 15
    : ink[(x | 0) + width * (y | 0)];
  const span = side * .69, step = side / 28;
  const points = [];
  for (let y = Math.max(1, pose.y - span); y <= Math.min(height - 1, pose.y + span * .65); y += step) {
    for (let x = Math.max(1, pose.x - span); x <= Math.min(width - 1, pose.x + span); x += step) {
      const v = at(x, y);
      if ((v & 15) < 6 && (v >> 4) >= 1) points.push({ x, y, b: v & 15 });
    }
  }
  const found = [];
  for (const degree of [-32, -23, -15, -8, 0, 8, 15, 23, 32]) {
    const angle = degree * Math.PI / 180;
    for (const f of [.55, .66, .77, .88, .99, 1.10]) {
      const ux = side * f * Math.cos(angle), uy = side * f * Math.sin(angle);
      const d = .5 - .5 / order, ix = d * ux, iy = d * uy;
      for (const { x, y, b } of points) {
        const a = (b + 3) % 6;
        if ((at(x - ix, y - iy) & 15) !== a || (at(x + ix, y + iy) & 15) !== a) continue;
        let hits = 0, missing = 0, left = 0, right = 0;
        for (let j = 0; j < 2 * order; j++) {
          const t = (j + .5) / (2 * order) - .5;
          const corner = j < 2 || j >= 2 * order - 2;
          for (let k = -1; k <= 1; k++) {
            const u = k * .13 / order;
            const v = at(x + t * ux - u * uy, y + t * uy + u * ux), id = v & 15;
            const weight = (.49 + .51 * (v >> 4) / 15) * (corner ? 1.35 : 1);
            if (id === (corner ? a : b)) {
              hits += weight;
              if (j < 2) left += weight;
              if (j >= 2 * order - 2) right += weight;
            } else missing += id < 6 ? weight : .26;
          }
        }
        const contrast = (hits - missing) / (3 * (2 * order + 1.4));
        if (contrast < .52 || Math.min(left, right) < 2) continue;
        const dist = ((x - pose.x) ** 2 + (y - pose.y) ** 2) / (side * side);
        const extra = Number((at(x - .56 * ux, y - .56 * uy) & 15) === a)
          + Number((at(x + .56 * ux, y + .56 * uy) & 15) === a);
        // A pale background on either side of the yellow face can
        // resemble the two white corners of an exchange.
        const score = contrast - .19 * dist - .37 * Math.abs(1 - f) - .055 * extra - (a % 3 === 0 ? .33 : 0);
        found.push({ x, y, ux, uy, a, b, f, score });
      }
    }
  }
  const candidates: Stripe[] = [];
  for (const stripe of found.sort((a, b) => b.score - a.score)) {
    const { x, y, ux, uy, a, f } = stripe;
    if (candidates.some(t => a === t.a && Math.hypot(t.x - x, t.y - y) < side * .12 && Math.abs(f - t.f) < .19)) continue;
    const probe = (tx: number, ty: number, dx: number, dy: number, steps: number) => {
      const counts = new Float32Array(6);
      for (let k = 0; k < steps; k++) for (let h = 0; h < 7; h++) {
        const s = .11 * k, t = (h - 3) * .13;
        const u = tx + s * dx + t * dy, v = ty + s * dy - t * dx;
        const code = at(x + u * ux - v * uy, y + u * uy + v * ux);
        const c = code & 15;
        if (c < 6) counts[c] += gains[c] * (.51 + .49 * (code >> 4) / 15) / (7 * steps);
      }
      return counts;
    };
    candidates.push({
      ...stripe, fraction: edgeFraction(at, stripe),
      below: probe(0, .17, 0, 1, 4), above: probe(0, -.13, 0, -1, 4),
      left: probe(-.58, .4, -1, 0, 3), right: probe(.58, .4, 1, 0, 3),
    });
    if (candidates.length >= 5) break;
  }
  return candidates;
}

interface Stripe {
  a: number; b: number; x: number; y: number; f: number; score: number;
  fraction?: number;
  below: Float32Array; above: Float32Array; left: Float32Array; right: Float32Array;
}

const hit = (v: Float32Array, c: number) => 1.8 * v[c] - .8 * Math.max(...v);
function stripeScore(s: Stripe, item: EvenCase, direction: number) {
  const { state, grip: { colors } } = item;
  const face = direction > 0 ? 2 : 5;
  if (s.a !== colors[state[16 * face]] || s.b !== colors[state[16 * face + 1]]) return 0;
  return s.score + .80 * hit(s.below, colors[face]) + .57 * hit(s.above, colors[0])
    + .30 * hit(s.left, colors[direction > 0 ? 4 : 1]) + .30 * hit(s.right, colors[direction > 0 ? 1 : 4]);
}

interface Evidence { index: number; value: number; contrast: number; fraction?: number }
export interface Hypothesis extends EvenCase {
  direction: number;
  reverse: boolean;
  strength: number;
  rank: number;
  evidence: Evidence[];
}

function hypotheses(cases: EvenCase[], samples: { row: EvenFrame; bands: Stripe[] }[], reverse: boolean) {
  const result: Hypothesis[] = [];
  for (const item of cases) {
    let best: Hypothesis | undefined;
    for (const direction of [1, -1]) {
      const evidence: Evidence[] = [];
      for (const { row, bands } of samples) {
        let value = 0, contrast = 0, fraction: number | undefined;
        for (const s of bands) {
          const v = stripeScore(s, item, direction);
          if (v > value) { value = v; contrast = s.score; fraction = s.fraction; }
        }
        if (value > 0) evidence.push({ value, contrast, index: row.index, fraction });
      }
      evidence.sort((a, b) => b.value - a.value);
      if (!evidence.length) continue;
      const strength = evidence[0].value + .14 * ((evidence[1]?.value ?? 0) + (evidence[2]?.value ?? 0));
      if (!best || strength > best.strength) best = { ...item, direction, reverse, strength, evidence, rank: strength };
    }
    if (best) result.push(best);
  }
  return result.sort((a, b) => b.strength - a.strength);
}

export function boundaries(rows: EvenFrame[], order: number, side: number) {
  const cases = evenCases();
  const cache = new Map<number, Stripe[]>();
  const scan = (sample: EvenFrame[]) => sample.map(row => {
    let bands = cache.get(row.index);
    if (!bands) { bands = stripes(row, order, side); cache.set(row.index, bands); }
    return { row, bands };
  });
  function search(sample: EvenFrame[], reverse: boolean) {
    const count = Math.max(4, Math.ceil(sample.length * .11));
    const ends = reverse ? sample.slice(-count) : sample.slice(0, count);
    const options = hypotheses(cases, scan(ends), reverse);
    if (!options.length || options[0].strength < 1) return [];
    // The predicted row has the same permutation at both orders. A
    // four-group scan distinguishes a strip occupying 1/2 from one
    // occupying 2/3 of the full width, independently of the move scores.
    const four = order === 4 ? options[0] :
      hypotheses(cases, ends.map(row => ({ row, bands: stripes(row, 4, side) })), reverse)[0];
    if (four && (order === 4 || four.strength > options[0].strength + .06)) {
      const widths = four.evidence.slice(0, 3).flatMap(e =>
        e.contrast >= .44 && e.fraction !== undefined ? [e.fraction] : []);
      if (widths.length >= 2) {
        const mean = widths.reduce((sum, v) => sum + v, 0) / widths.length;
        if (order === 4 ? mean > 7 / 12 && Math.min(...widths) > .54
          : mean < .56 && Math.max(...widths) < 7 / 12) return [];
      }
    }
    return options;
  }
  /** Locate the last solved plateau. A dropped cube may keep rotating
   * after the solve. Discard those frames and use the first sustained
   * central split as a guide to where the last parity sequence began. */
  function suffix() {
    const n = rows.length;
    const good = (r: EvenFrame, limit: number) => r.solved.finish > .45 && r.solved.fit > limit && r.solved.mass >= 12;
    let anchor = n - 1;
    while (anchor > n * .60 && !good(rows[anchor], .94)) anchor--;
    if (anchor <= n * .60) return;
    for (let i = anchor - 1; i > n * .45 && anchor - i <= 2; i--) if (good(rows[i], .908)) anchor = i;
    const first = rows.findIndex((r, i) => r.split > .58 && i < anchor - 6 &&
      Math.max(rows[i + 1].split, rows[i + 2].split, rows[i + 3].split) > .52);
    if (first < 2) return;
    const min = first - Math.max(6, Math.ceil((anchor - first) * .76));
    let score = 0, start = -1;
    for (let i = Math.max(0, min); i <= first - 2; i++) {
      const option = hypotheses(cases, scan(rows.slice(i, i + 4)), false)[0];
      if (!option || option.evidence[0].index > first - 2) continue;
      const at = Math.min(...option.evidence.filter(p => p.value >= .75 * option.evidence[0].value).map(p => p.index));
      const offset = (first - at) / (anchor - at);
      // The first one or two moves typically produce the split. Prefer
      // a recent appearance of the stripe to an earlier, similar one
      // before unrelated last-layer turns.
      const value = option.strength - 2.1 * Math.max(0, Math.abs(offset - .19) - .08);
      if (value > score) { score = value; start = at; }
    }
    if (start < 0 || score < 1.12 || anchor - start < 15) return;
    return rows.slice(start, anchor + 2);
  }
  return { suffix, search };
}

export function shortlist(rows: EvenFrame[], options: Hypothesis[]) {
  const n = rows.length, reach = Math.min(36, Math.round(n * .24));
  // Once a stripe is established, retain a slightly weaker alternative
  // grip. Shadowed orange and red can be ambiguous at the boundary.
  return options.filter(q => q.strength >= .85 && q.evidence.some(e => e.contrast > .54)).map(q => {
    const scores = [];
    for (let j = 0; j < reach; j++) {
      const row = rows[q.reverse ? n - 1 - j : j];
      let best = -Infinity;
      for (const o of row.options) {
        const value = scoreView(o, q.physical);
        best = Math.max(best, value + .74 * (value - o.finish) + .66 * (value - row.solved.finish) - .36 * o.loss);
      }
      scores.push(best);
    }
    scores.sort((a, b) => b - a);
    const image = scores.slice(0, 4).reduce((v, x, i) => v + x / (i + 1), 0);
    return { ...q, rank: q.strength + .12 * image };
  }).sort((a, b) => b.rank - a.rank).slice(0, 4);
}
