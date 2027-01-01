// Interpret Yau edge-pairing gestures without consulting any recorded solve.
// Preserve the original annotation and enforce identity on 96 distinct stickers.
import { assert, signature as bytesKey } from './reader-host.mjs';
import { cubeGeometry, rigidOrientations } from '../../../lib/video-recon/multi/cube-geometry.ts';
import { applyTurn, playTurns } from '../../../lib/video-recon/multi/geometry.ts';
export const cube = cubeGeometry(4),
  G = rigidOrientations(cube),
  turns = new Map(cube.turns.map((t) => [t.token, t]));
const p = cube;
const cache = new Map();
export function tokens(word) {
  if (cache.has(word)) return cache.get(word);
  const result = p.parse(word);
  if (cache.size < 4096) cache.set(word, result);
  return result;
}
export function advance(s, word) {
  for (const w of tokens(word)) s = applyTurn(s, turns.get(w));
  return s;
}
export const inverse = (t) =>
  tokens(t)
    .map((t) => turns.get(t).inverse)
    .reverse()
    .join(' ');
function asForward(row) {
  if (!row.reverse) return row.items;
  return row.items
    .slice()
    .reverse()
    .map((b) => ({
      ...b,
      token: inverse(b.token),
      i: b.i + 1,
      at: +(b.at + 0.04).toFixed(5),
      readBackwards: true,
      ...(b.original ? { original: b.original.slice().reverse().map(inverse) } : {}),
    }));
}
export function uniformCenters(s) {
  for (let i = 0; i < 96; i += 16) for (const j of [6, 9, 10]) if (s[i + 5] !== s[i + j]) return false;
  return true;
}
export function atomic(seq) {
  const a = tokens(seq).filter((t) => !turns.get(t).rotation);
  assert(a.length <= 1);
  return a[0] || '';
}

const id = Uint8Array.from(cube.solved.keys());
const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const rotated = G.map((g) => [g.token, applyTurn(id, g)]);
const axis = (tok) => turns.get(atomic(tok))?.spins[0].axis.findIndex((x) => x !== 0) ?? -1;
const simple = (s) => /^[UDRLFB]'?$/.test(s);
const broad = (s) => /^[UDRLFB]w'?$/.test(s);
const three = (s) => /^3[UDRLFB]w'?$/.test(s);
const pair = /^2([UDRLFB])('?)$/;
const opposite = { R: 'L', L: 'R', U: 'D', D: 'U', F: 'B', B: 'F' };
function relative(a, b) {
  return rotated.find(([tok, s]) => eq(advance(s, b), advance(id, a)))?.[0];
}

function normalize(raw, start, initialUp) {
  const out = [];
  let s = start,
    reached = uniformCenters(s);
  const emit = (a) => {
    s = advance(s, a.token);
    out.push({ ...a, after: s.join('') });
    reached = reached || uniformCenters(s);
  };
  const rewrite = (segment, pieces, interpretation) => {
    const old = segment.map((a) => a.token).join(' '),
      fresh = pieces.map((a) => a.token).join(' ');
    assert.deepEqual(advance(id, old), advance(id, fresh));
    for (const a of pieces)
      emit({ ...a, interpretation, asSeen: old, estimated: true, turn: Boolean(atomic(a.token)) });
  };
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i],
      b = raw[i + 1],
      c = raw[i + 2],
      prev = out.at(-1);
    const x = a.token,
      y = b?.token ?? '',
      z = c?.token ?? '';
    const after = advance(s, x);
    // The obscured member of a simultaneous opposite turn may first become
    // visible a few frames later. If unresolved, transcribe lower before upper
    // as a convention while retaining the optical order and its uncertainty.
    if (
      i === 0 &&
      simple(x) &&
      simple(y) &&
      y[0] === opposite[x[0]] &&
      b.i - a.i <= 3 &&
      Math.min(a.mass, b.mass) < 18 &&
      initialUp
    ) {
      const h = initialUp[axis(x)] * ('RUF'.includes(x[0]) ? 1 : -1);
      if (h > 0.4) {
        rewrite(
          [a, b],
          [
            { ...a, token: y },
            { ...b, token: x },
          ],
          'occluded-opposite-order',
        );
        i++;
        continue;
      }
    }
    // While centres are still being built, opposite wide quarters in a
    // quick sequence can continue a single hand-driven half-turn.
    if (
      !reached &&
      broad(x) &&
      broad(y) &&
      x[0] === opposite[y[0]] &&
      b.i - a.i <= 4 &&
      c &&
      axis(z) === axis(x) &&
      c.i - b.i <= 2
    ) {
      const half = x.replace("'", '') + '2';
      const rotation = relative(x + ' ' + y, half);
      if (rotation != null) {
        rewrite([a, b], [{ ...b, token: (rotation + ' ' + half).trim() }], 'opposing-wide-quarters');
        i++;
        continue;
      }
    }
    if (
      three(x) &&
      /^[UDRLFB]w2'?$/.test(y) &&
      simple(z) &&
      axis(x) === axis(y) &&
      axis(y) === axis(z) &&
      c.i - a.i <= 4
    ) {
      const rotation = relative([x, y, z].join(' '), y);
      if (rotation != null) {
        rewrite([a, b, c], [{ ...b, token: (rotation + ' ' + y).trim() }], 'wide-half-with-compensation');
        i += 2;
        continue;
      }
    }
    const split = pair.exec(x);
    if (split && uniformCenters(s) && !uniformCenters(after)) {
      let t = after,
        restore = -1;
      for (let j = i + 1; j <= i + 7 && j < raw.length; j++) {
        t = advance(t, raw[j].token);
        if (uniformCenters(t)) {
          restore = j - i;
          break;
        }
      }
      if (restore >= 3) {
        const [, face, dir] = split;
        rewrite(
          [a],
          [
            { ...a, token: face + 'w' + dir, i: a.i - 1, at: +(a.at - 0.04).toFixed(5) },
            { ...a, token: face + (dir ? '' : "'") },
          ],
          'edge-pairing-adjustment',
        );
        continue;
      }
    }
    if (reached && a.original?.length === 2 && a.reason === 'complementary-half') {
      const [one, two] = a.original;
      const oldFirst = { ...a, token: one, i: a.fromIndex, at: a.from },
        oldSecond = { ...a, token: two };
      if (simple(one) && three(two) && broad(y) && axis(y) === axis(one) && b.i - a.i <= 4) {
        rewrite([a, b], [oldFirst, { ...a, token: y }, { ...b, token: two }], 'outer-wide-outer');
        i++;
        continue;
      }
      if (
        prev &&
        broad(atomic(prev.token)) &&
        axis(prev.token) === axis(one) &&
        ((three(one) && simple(two)) || (simple(one) && three(two) && a.i - a.fromIndex >= 3))
      ) {
        rewrite([a], [oldFirst, oldSecond], 'wide-change-and-adjustment');
        continue;
      }
    }
    // If a half-turn proposal already breaks the outer-turn sequence, the
    // next quarter may be the completion of one turn. Keep its record.
    if (
      reached &&
      uniformCenters(s) &&
      /^[UDRLFB]2'?$/.test(x) &&
      simple(y) &&
      x[0] === y[0] &&
      b.i - a.i <= 10 &&
      b.i - a.i > 2
    ) {
      const tok = inverse(y);
      if (prev && c && axis(prev.token) !== axis(x) && axis(z) !== axis(x)) {
        rewrite([a, b], [{ ...b, token: tok }], 'same-layer-reversal');
        i++;
        continue;
      }
    }
    emit(a);
  }
  assert.deepEqual(s, advance(start, raw.map((a) => a.token).join(' ')));
  return out;
}

// Resolve a subdivision after ranking the optical paths so a single
// gesture never receives a second search penalty for how it is written.
// Mark inferred subdivisions so the original evidence remains available.
export function resolveWideSlices(best, start, supported) {
  if (!best) return;
  let state = start,
    reached = uniformCenters(start);
  const { items } = best;
  for (let k = 0; k < items.length; k++) {
    const a = items[k],
      b = items[k + 1],
      prev = items[k - 1];
    if (
      !reached &&
      a.reason === 'complementary-half' &&
      !a.interpretation &&
      !a.readBackwards &&
      b &&
      simple(b.token) &&
      !b.original &&
      !b.interpretation &&
      !b.readBackwards
    ) {
      const [first, second] = a.original;
      // A trailing outer turn can undo only the outer portion of the
      // second wide move, leaving a single inner layer in motion.
      if (
        broad(first) &&
        broad(second) &&
        first[0] === opposite[second[0]] &&
        b.token === inverse(second.replace('w', '')) &&
        a.i > a.fromIndex &&
        (!prev || prev.i < a.fromIndex) &&
        b.i > a.i &&
        b.i - a.i <= 3
      ) {
        const middle = advance(state, first);
        if (supported(middle.join(''), a.fromIndex, a.i)) {
          const slice = '2' + second.replace('w', '');
          const asSeen = [first, second, b.token].join(' ');
          assert.deepEqual(advance(id, a.token + ' ' + b.token), advance(id, first + ' ' + slice));
          const mark = { interpretation: 'wide-slice-adjustment', asSeen, estimated: true };
          items[k] = { ...a, ...mark, token: first, i: a.fromIndex, at: a.from, after: middle.join('') };
          items[k + 1] = { ...b, ...mark, token: slice, from: a.at, fromIndex: a.i };
        }
      }
    }
    // An inner quarter and a same-side wide half have the same net
    // permutation as the opposite wide quarter followed by its outer
    // quarter. They differ between those instants. Require independent
    // support for both the intermediate and the subsequent state.
    const inner = pair.exec(a.token);
    if (
      inner &&
      b &&
      b.token.replace("'", '') === inner[1] + 'w2' &&
      b.i - a.i >= 2 &&
      b.i - a.i <= 5 &&
      [a, b].every((t) => !t.original && !t.interpretation && !t.readBackwards)
    ) {
      const wide = inverse(inner[1] + 'w' + inner[2]);
      const outer = wide.replace('w', '');
      const middle = advance(state, wide).join('');
      const prior = supported(a.after, a.i, b.i - 1, true).find((r) => r.key === best.example.f);
      if (prior) {
        const next = supported(b.after, b.i, b.i + 2, true);
        const evidence = supported(middle, a.i, b.i - 1, true).filter(
          (r) => r.key !== prior.key && r.fit > prior.fit + 0.025 && next.some((n) => n.key === r.key),
        );
        if (evidence.length >= 2) {
          const asSeen = a.token + ' ' + b.token;
          const mark = { asSeen, evidence, prior, estimated: true, interpretation: 'wide-outer-evidence' };
          assert.deepEqual(advance(id, asSeen), advance(id, wide + ' ' + outer));
          items[k] = { ...a, ...mark, token: wide, after: middle };
          items[k + 1] = { ...b, ...mark, token: outer };
        }
      }
    }
    // An adjacent three-layer and opposite outer quarter together
    // represent an outer half turn, up to a reorientation. During edge
    // pairing keep those two adjoining quarters together, after the wide
    // move that opens the centres. Preserve the ambiguous order as evidence.
    const c = items[k + 2];
    if (
      reached &&
      uniformCenters(state) &&
      three(a.token) &&
      b &&
      broad(b.token) &&
      b.token === inverse(a.token.slice(1)) &&
      c &&
      simple(c.token) &&
      c.token[0] === opposite[b.token[0]] &&
      c.token.endsWith("'") === a.token.endsWith("'") &&
      [a, b, c].every((t) => !t.original && !t.interpretation && !t.readBackwards) &&
      b.i - a.i >= 2 &&
      b.i - a.i <= 5 &&
      c.i > b.i &&
      c.i - b.i <= 2 &&
      !uniformCenters(advance(state, b.token))
    ) {
      const mark = {
        asSeen: [a.token, b.token, c.token].join(' '),
        estimated: true,
        interpretation: 'edge-pairing-half-order',
      };
      assert.deepEqual(advance(id, mark.asSeen), advance(id, [b.token, a.token, c.token].join(' ')));
      items[k] = { ...a, ...mark, token: b.token, after: advance(state, b.token).join('') };
      items[k + 1] = { ...b, ...mark, token: a.token };
    }
    // A reorientation can obscure the boundary between an outer layer
    // and the adjacent inner layer. Merge them only if two other paths
    // already see the wide-turn state while this path still sees a split.
    if (
      simple(a.token) &&
      a.fit < 0.5 &&
      b?.reason === 'whole-turn' &&
      !b.turn &&
      c &&
      pair.test(c.token) &&
      a.i < b.fromIndex &&
      b.i < c.i &&
      c.i - a.i <= 4 &&
      [a, b, c].every((t) => !t.interpretation && !t.readBackwards)
    ) {
      const wide = a.token[0] + 'w' + a.token.slice(1);
      const asSeen = [a.token, b.token, c.token].join(' ');
      const merged = advance(id, wide + ' ' + b.token);
      if (eq(merged, advance(id, asSeen))) {
        const evidence = supported(c.after, a.i, c.i, true).filter((r) => r.key !== best.example.f && r.fit > 0.5);
        if (evidence.length >= 2) {
          const mark = { asSeen, estimated: true, evidence, interpretation: 'wide-across-rotation' };
          items.splice(
            k,
            3,
            { ...a, ...mark, token: wide, at: b.from, i: b.fromIndex, after: advance(state, wide).join('') },
            { ...b, ...mark, after: c.after },
          );
          best.opticalCount ??= best.count;
          best.count--;
        }
      }
    }
    // A three-layer quarter plus a wide and outer half on the other
    // side can be an over-segmentation. In a rapid continuous gesture,
    // the opposite outer half cancels, leaving a wide quarter and a
    // single inner slice. Preserve the long reading as an alternative.
    if (
      !reached &&
      three(a.token) &&
      b &&
      c &&
      b.token.replace("'", '') === opposite[a.token[1]] + 'w2' &&
      c.token.replace("'", '') === opposite[a.token[1]] + '2' &&
      a.i < b.i &&
      b.i < c.i &&
      c.i - a.i <= 4 &&
      [a, b, c].every((t) => !t.interpretation && !t.readBackwards)
    ) {
      const wide = a.token.slice(1);
      const slice = '2' + opposite[a.token[1]] + (a.token.endsWith("'") ? "'" : '');
      const middle = advance(state, wide).join('');
      const asSeen = [a.token, b.token, c.token].join(' ');
      const evidence = supported(middle, a.i - 1, b.i, true).filter((r) => r.key !== best.example.f);
      assert.deepEqual(advance(id, asSeen), advance(id, wide + ' ' + slice));
      const mark = { asSeen, estimated: true, evidence, interpretation: 'cancel-opposite-halves' };
      items.splice(
        k,
        3,
        { ...a, ...mark, token: wide, after: middle },
        { ...c, ...mark, token: slice },
      );
      best.opticalCount ??= best.count;
      best.count--;
    }
    // Motion blur can make a quarter turn look like a quarter in the
    // opposite direction and a spurious half turn. A simultaneous turn on
    // a disjoint face commutes with both. Only consolidate when a separate
    // optical path supports the shorter intermediate state over several
    // frames, with better image agreement than the selected path.
    if (
      c &&
      broad(a.token) &&
      simple(b.token) &&
      opposite[a.token[0]] === b.token[0] &&
      c.token.replace("'", '') === a.token.slice(0, 2) + '2' &&
      b.i > a.i &&
      c.i > b.i &&
      c.i - b.i <= 2 &&
      c.i - a.i <= 5 &&
      [a, b, c].every((t) => !t.original && !t.interpretation && !t.readBackwards)
    ) {
      const first = inverse(a.token),
        middle = advance(state, first);
      const prior = supported(a.after, a.i, b.i - 1, true).find((r) => r.key === best.example.f);
      const evidence = supported(middle.join(''), a.i, b.i - 1, true).find((r) => r.key !== best.example.f);
      if (prior && evidence && evidence.fit > prior.fit + 0.025) {
        const asSeen = [a.token, b.token, c.token].join(' ');
        const mark = {
          asSeen,
          estimated: true,
          interpretation: 'opposite-layer-correction',
          evidence,
          prior,
        };
        assert.deepEqual(advance(id, asSeen), advance(id, first + ' ' + b.token));
        items.splice(
          k,
          3,
          { ...a, ...mark, token: first, after: middle.join('') },
          { ...b, ...mark, after: c.after },
        );
        best.opticalCount ??= best.count;
        best.count--;
      }
    }
    state = advance(state, items[k].token);
    assert.equal(state.join(''), items[k].after);
    reached ||= uniformCenters(state);
  }
  best.words = items.map((a) => a.token).join(' ');
}

// Compress only equivalent turns. Equal paint alone is insufficient on a 4x4:
// two centers of the same color may actually have exchanged places.
const moves = turns,
  mergeFrames = 2;
const axes = new Map();
for (const t of p.turns) {
  const k = t.spins[0].axis.findIndex((x) => x !== 0);
  const labels = t.spins[0].slots.map((i) =>
    Math.max(0, Math.min(3, Math.floor(2 + (4 / 3) * p.slots[i].center[k]))),
  );
  const q = Math.round((t.spins[0].radians * 2) / Math.PI);
  axes.set(t.token, { k, a: Math.min(...labels), b: Math.max(...labels), q });
}
const labels = Uint8Array.from(p.solved.keys());
const group = rigidOrientations(p);
const fingerprint = (v) => bytesKey(v, 'hex');
const ordinary = new Map(
  p.turns.filter((t) => !t.rotation && !t.setupOnly).map((t) => [fingerprint(applyTurn(labels, t)), t.token]),
);
const rigid = new Map(group.map((t) => [fingerprint(applyTurn(labels, t)), t.token]));
const all = new Map(ordinary);
for (const t of group)
  if (p.parse(t.token).length === 1) {
    const g = applyTurn(labels, t);
    for (const a of p.turns)
      if (!a.rotation && !a.setupOnly) {
        const key = fingerprint(applyTurn(g, a));
        if (!all.has(key)) all.set(key, t.token + ' ' + a.token);
      }
  }
function compress(raw) {
  const result = [];
  for (let i = 0; i < raw.length; i++) {
    let a = raw[i],
      b = raw[i + 1];
    if (b) {
      const x = axes.get(a.token),
        y = axes.get(b.token),
        gap = Math.abs(a.i - b.i);
      const same = x.k === y.k && x.a === y.a && x.b === y.b;
      const complement =
        x.k === y.k &&
        (x.b + 1 === y.a || x.a === y.b + 1) &&
        Math.min(x.a, y.a) === 0 &&
        Math.max(x.b, y.b) === 3;
      if (!same && !complement) {
        result.push(a);
        continue;
      }
      const two = fingerprint(playTurns(p, [a.token, b.token], labels));
      let token, reason;
      if (same && a.token === b.token && Math.abs(x.q) === 1 && gap <= mergeFrames) {
        token = a.token.endsWith("'") ? a.token.slice(0, -1) + "2'" : a.token + '2';
        reason = 'two-quarters';
      } else if (complement && gap <= mergeFrames + 1) {
        if (rigid.has(two)) {
          token = rigid.get(two);
          reason = 'whole-turn';
        } else if (all.has(two)) {
          token = all.get(two);
          reason = 'complementary-half';
        }
      }
      if (token) {
        assert.equal(fingerprint(playTurns(p, p.parse(token), labels)), two);
        a = { ...b, token, original: [a.token, b.token], fromIndex: a.i, from: a.at, reason };
        i++;
      }
    }
    result.push(a);
  }
  return result;
}

export function parseTrack(key, rows, reverse) {
  const lines = rows.map((l) => l.split(/\s+/));
  assert(lines.length > 0);
  const state = Uint8Array.from(Array.from(lines[0].at(-1), Number));
  if (reverse) assert.deepEqual(state, p.solved);
  const raw = lines
    .filter((a) => a[2] !== '-')
    .map((a) => ({
      i: Number(a[0]),
      at: Number(a[1]),
      token: a[2],
      fit: Number(a[3]),
      mass: Number(a[4]),
      after: a.at(-1),
    }));
  const items = compress(raw);
  let current = state;
  for (const item of items) {
    const parts = p.parse(item.token);
    current = playTurns(p, parts, current);
    assert.equal(current.join(''), item.after);
    item.turn = parts.some((t) => !moves.get(t).rotation);
  }

  if (!items.length) return;
  const r = { items, key, reverse };
  let start = r.reverse
    ? Uint8Array.from(r.items.at(-1).after, Number)
    : advance(Uint8Array.from(r.items[0].after, Number), inverse(r.items[0].token));
  const initial = lines[r.reverse ? lines.length - 1 : 0];
  const initialUp = initial.slice(16, 19).map(Number);
  let seq = normalize(asForward(r), start, initialUp),
    s = start,
    pre = [];
  for (const a of seq) {
    pre.push(s.join(''));
    s = advance(s, a.token);
    assert.equal(s.join(''), a.after);
  }

  if (r.reverse) {
    assert.deepEqual(s, cube.solved);
    r.items = seq
      .map((a, i) => ({
        ...a,
        after: pre[i],
        i: a.i - 1,
        at: +(a.at - 0.04).toFixed(5),
        token: inverse(a.token),
      }))
      .reverse();
  } else r.items = seq;

  return r;
}
