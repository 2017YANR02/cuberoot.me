// Join complete and complementary optical tracks in source frame order.
// Scoring sees only recovered state, turn evidence and timing.
import { assert, signature as bytesKey } from './reader-host.mjs';
import { applyTurn } from '../../../lib/video-recon/multi/geometry.ts';
import { cube, G, advance, turns, inverse, atomic, parseTrack, resolveWideSlices } from './turns.mjs';

const identity = Uint8Array.from(cube.solved.keys());
const signature = (s) => {
  const place = s.indexOf(0),
    g = G.find((r) => r.to[place] === 0);
  return bytesKey(applyTurn(s, g));
};
const canonical = (a) => {
  let labels = identity;
  const states = [signature(labels)],
    acts = [];
  for (const item of a.items) {
    labels = advance(labels, item.token);
    if (!item.turn) continue;
    states.push(signature(labels));
    acts.push(item);
  }
  return { states, acts };
};
function measure(record) {
  const { states, acts } = canonical(record);
  const corrections = [],
    unpaired = [];
  for (let k = 2; k < states.length; k++) {
    if (states[k] !== states[k - 2]) continue;
    const gap = acts[k - 1].i - acts[k - 2].i;
    if (states[k + 1] === states[k - 1] || states[k - 3] === states[k - 1]) {
      if (states[k + 1] === states[k - 1])
        corrections.push({ at: k - 1, gap, reach: acts[k].i - acts[k - 2].i });
      continue;
    }
    unpaired.push({ at: k - 1, gap });
  }
  // An oscillation with a clear return and a nontrivial intervening hold
  // differs from a stray inverse pair inserted to explain one occluded frame.
  const distinct = corrections.filter((a) => a.reach >= 5).length;
  const edits = unpaired.reduce((s, x) => s + (x.gap <= 2 ? 0.85 : x.gap <= 6 ? 0.65 : 0.35), 0);
  const support = Math.log(1 + record.across);
  const original = record.score;
  const held = corrections.reduce(
    (sum, a) => sum + (a.reach >= 5 ? Math.log1p(Math.min(25, a.reach)) : 0),
    0,
  );
  // Use a diminishing return for holds longer than one second, and a
  // modest per-turn cost to avoid overcounting fast simultaneous movement.
  // A short inner action is physically a single slice, especially during
  // centre formation. Colour ambiguity alone is not evidence against it.
  const inside = acts.filter((a) => /^2[UDRLFB]/.test(atomic(a.token)));
  const paired = inside.filter((a) => {
    const i = acts.indexOf(a),
      prev = acts[i - 1];
    if (!prev || a.i - prev.i > 3) return false;
    const x = atomic(prev.token),
      y = atomic(a.token);
    return (
      /^[UDRLFB]w'?$/.test(x) &&
      turns.get(x).spins[0].axis.findIndex((x) => x) !== -1 &&
      turns.get(x).spins[0].axis.findIndex((x) => x) === turns.get(y).spins[0].axis.findIndex((x) => x)
    );
  }).length;
  const score =
    original +
    held -
    edits +
    0.25 * support -
    record.count / 6 +
    (0.75 * inside.length + 1.3 * paired) +
    17 * (record.stats.confidence - 0.75);
  return {
    ...record,
    score,
    selection: { original, corrections, unpaired, edits, support, distinct, held, paired },
  };
}

const solved = new Set(G.map((g) => applyTurn(cube.solved, g).join('')));
const single = /^2[UDRLFB]/;
// Diagnostic only. Keep the nearest legal forward/backward state pairs when
// exact fusion fails, with frames and actions so the first divergence can be
// inspected in the source video. This never relaxes the exact splice rule.
function nearestPair(forward, back) {
  // Compare in forward sticker order so the reported indices stay stable.
  // Rotate the indices once instead of allocating a new cube for every pair.
  const orientations = G.map(g => ({ token: g.token, from: applyTurn(identity, g) }));
  const keep = [];
  const remember = (candidate) => {
    keep.push(candidate);
    keep.sort((a, b) => a.mismatch - b.mismatch || a.frameGap - b.frameGap);
    if (keep.length > 8) keep.length = 8;
  };
  for (const f of forward) {
    for (const fa of f.items) {
      for (const r of back) {
        for (const ra of r.items) {
          if (ra.i <= fa.i) continue;
          const frameGap = ra.i - fa.i;
          for (const { token, from } of orientations) {
            const worst = keep[7];
            const limit = worst ? worst.mismatch - Number(frameGap >= worst.frameGap) : from.length;
            let mismatch = 0;
            for (let i = 0; i < from.length && mismatch <= limit; i++) {
              if (ra.after[from[i]] !== fa.after[i]) mismatch++;
            }
            if (mismatch > limit) continue;
            const faces = [0, 0, 0, 0, 0, 0];
            const first = [];
            for (let i = 0; i < from.length; i++) {
              if (ra.after[from[i]] === fa.after[i]) continue;
              faces[i >> 4]++;
              if (first.length < 16) first.push(i);
            }
            remember({
              mismatch,
              frameGap,
              orientation: token,
              forward: { key: f.key, frame: fa.i, time: fa.at, action: fa.token },
              reverse: { key: r.key, frame: ra.i, time: ra.at, action: ra.token },
              mismatchesByFace: faces,
              firstMismatchStickerIndices: first,
            });
          }
        }
      }
    }
  }
  return {
    comparedForwardTracks: forward.length,
    comparedReverseTracks: back.length,
    pairs: keep,
  };
}

function stateIndex() {
  const memo = new Map();
  return function index(a) {
    const existing = memo.get(a);
    if (existing) return existing;
    const s = Uint8Array.from(a, Number);
    const variants = G.map((g) => applyTurn(s, g).join(''));
    let value = 0;
    for (const k of variants) {
      if (memo.has(k)) {
        value = memo.get(k);
        break;
      }
    }
    if (!value) value = memo.size + 1;
    for (const k of variants) memo.set(k, value);
    return value;
  };
}
function axis(tok) {
  const t = turns.get(atomic(tok));
  if (!t) return -1;
  return t.spins[0].axis.findIndex((x) => x !== 0);
}
function assess(items, prior, index) {
  const moves = items.filter((a) => a.turn);
  let priorScore = 0,
    confidence = 0,
    cost = 0,
    repeat = 0,
    bad = 0,
    slices = 0,
    flips = 0;
  for (let i = 0; i < moves.length; i++) {
    const a = moves[i],
      act = atomic(a.token);
    const before = moves[i - 1];
    let hit = prior.get(index(a.after));
    priorScore += Math.log(1 + (hit ?? 0));
    confidence += a.fit;
    if (single.test(act)) {
      slices++;
      cost += 0.7;
    }
    if (before) {
      const gap = a.i - before.i;
      if (gap <= 0) {
        cost += 1.6;
        bad++;
      }
      if (axis(a.token) === axis(before.token)) {
        repeat++;
        if (repeat >= 2) cost += 0.23;
        if (single.test(act) || single.test(atomic(before.token))) cost += 0.75;
        if (act === inverse(atomic(before.token))) {
          flips++;
          cost += 0.16;
        }
      } else repeat = 0;
    }
  }
  return { cost, slices, bad, flips, priorScore, confidence: confidence / moves.length };
}

/** A result is offered only if replay returns to a solved puzzle.
 * It remains an estimate, especially across occluded opposite turns. */
export function fuse(start, tracks) {
  const rows = tracks
    .map((t) => parseTrack(t.key, t.lines, t.reverse))
    .filter(Boolean)
    .filter((r) => r.items.some((a) => a.turn));
  const forward = rows.filter((r) => !r.reverse),
    back = rows.filter((r) => r.reverse);
  const index = stateIndex();
  const table = new Map(),
    groups = new Map(),
    freq = new Map();
  let combinations = 0;
  for (const row of [...forward, ...back]) {
    let state = row.reverse ? cube.solved : start,
      words = [];
    const seen = new Set();
    for (const [i, a] of row.items.entries()) {
      const before = state;
      state = advance(state, a.token);
      assert.equal(state.join(''), a.after);
      a.before = before.join('');
      a.color = index(row.reverse ? a.before : a.after);
      if (a.turn) {
        words.push(a.color);
        seen.add(a.color);
      }
      a.signature = (row.reverse ? words.slice().reverse() : words).join(',');
      if (!row.reverse) {
        const next = row.items[i + 1];
        const f = table.get(a.after) || [];
        f.push({
          row,
          i,
          from: a.i,
          to: next ? Math.max(a.i, Math.min(next.i, next.fromIndex ?? next.i) - 1) : a.i + 3,
        });
        table.set(a.after, f);
      }
    }
    for (const id of seen) freq.set(id, (freq.get(id) || 0) + 1);
  }
  function store(f, r, j, join, overlap) {
    const cut = f.row.items[f.i];
    const post = r ? r.items[j] : null;
    const sequence = cut.signature + (post ? ',' + post.signature : '');
    const firstR = post ? post.i + 1 : Infinity;
    if (firstR <= cut.i) return;
    const date = post ? Math.max(0, firstR - cut.i - 1) : 0;
    const quality = r ? Math.min(6, overlap) - 0.35 * date : 10;
    const ref = {
      f: f.row.key,
      r: r?.key ?? null,
      fStep: f.i + 1,
      rStep: j + 1,
      join,
      overlap,
      i: cut.i,
      at: cut.at,
      quality,
    };
    combinations++;
    let g = groups.get(sequence);
    if (!g) {
      g = { sequence, edges: [], best: ref };
      groups.set(sequence, g);
    }
    g.edges.push(ref);
    if (quality > g.best.quality) g.best = ref;
  }
  for (const row of forward) {
    const a = row.items.at(-1);
    if (solved.has(a.after)) store({ row, i: row.items.length - 1 }, null, -1, '', null);
  }
  for (const r of back) {
    for (const [j, a] of r.items.entries()) {
      const from = (r.items[j + 1]?.i ?? a.i - 2) + 1;
      const state = Uint8Array.from(a.after, Number);
      for (const g of G) {
        const hit = table.get(applyTurn(state, g).join(''));
        if (!hit) continue;
        for (const f of hit) {
          const span = Math.min(a.i, f.to) - Math.max(from, f.from) + 1;
          if (span < -3) continue;
          store(f, r, j, inverse(g.token), span);
        }
      }
    }
  }
  const classes = [];
  for (const group of groups.values()) {
    const { f, r, fStep, rStep, join } = group.best;
    const prefix = forward.find((t) => t.key === f).items.slice(0, fStep);
    const suffix = r
      ? back
          .find((t) => t.key === r)
          .items.slice(0, rStep)
          .reverse()
          .map((t) => ({
            ...t,
            token: inverse(t.token),
            i: t.i + 1,
            at: +(t.at + 0.04).toFixed(5),
            readBackwards: true,
          }))
      : [];
    const actions = [
      ...prefix,
      ...(join
        ? [{ i: prefix.at(-1).i, at: prefix.at(-1).at, alignment: true, token: join, turn: false }]
        : []),
      ...suffix,
    ];
    let state = start;
    const items = actions.map(({ before, after, signature, color, ...a }) => {
      state = advance(state, a.token);
      if (after) assert.equal(state.join(''), a.readBackwards ? before : after);
      return { ...a, after: state.join('') };
    });
    assert(solved.has(state.join('')));
    const seq = items
      .filter((t) => t.turn)
      .map((t) => index(t.after))
      .join(',');
    assert.equal(seq, group.sequence);
    const evidence = group.edges,
      across = new Set(evidence.map((e) => e.f + '/' + e.r)).size;
    const direct = evidence.some((e) => !e.r);
    const stats = assess(items, freq, index);
    const count = items.filter((t) => t.turn).length;
    const score =
      (stats.priorScore - 1.9 * count) * 0.4 - stats.cost + Math.log(1 + across) * 0.5 + stats.confidence * 5;
    classes.push({
      initial: start.join(''),
      key: 'class-' + classes.length,
      reverse: false,
      count,
      score,
      across,
      direct,
      stats,
      example: group.best,
      joins: evidence.length,
      words: items.map((a) => a.token).join(' '),
      items,
    });
  }
  classes.sort((a, b) => b.score - a.score);

  const ranked = classes
    .filter((c) => c.items.every((item, i, a) => !i || item.at + 1e-4 >= a[i - 1].at))
    .map(measure)
    .sort((a, b) => b.score - a.score);
  // Consult uncompressed paths as well. Two profiles can have the same
  // intermediate observations even when written as one half turn.
  resolveWideSlices(ranked[0], start, (state, from, to, requireRun = false) => {
    const wanted = index(state);
    const scores = [];
    for (const r of tracks) {
      if (r.reverse) continue;
      let count = 0,
        sum = 0;
      for (const line of r.lines) {
        const cells = line.split(/\s+/);
        const frame = Number(cells[0]);
        if (frame < from - 1) continue;
        if (frame > to) break;
        if (Number(cells[3]) > 0.4 && index(cells.at(-1)) === wanted) {
          count++;
          sum += Number(cells[3]);
        }
      }
      if (count) scores.push({ key: r.key, fit: sum / count, count });
    }
    if (!requireRun) return scores.some((r) => r.key !== ranked[0].example.f);
    return scores.filter((r) => r.count >= 2).sort((a, b) => b.fit - a.fit);
  });
  const ratings = ranked.map(({ words, items, ...r }) => r);
  // Intermediate attempts only need to know whether the two paths met.
  // Defer the full mismatch report until the caller records a final failure.
  return {
    best: ranked[0], combinations, ratings,
    get diagnostics() { return ranked.length ? undefined : nearestPair(forward, back); },
  };
}
