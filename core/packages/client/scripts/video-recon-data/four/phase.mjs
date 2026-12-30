import { advance, cube, G, turns, atomic, inverse, uniformCenters } from './turns.mjs';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
const run = promisify(execFile);
// Use a distinct label on all 96 stickers. A colour match alone would
// silently accept swapped centres or wings.
const labels = Uint8Array.from(cube.solved.keys());
const axis = (t) => turns.get(atomic(t))?.spins[0].axis.findIndex((n) => n !== 0);
const plain = (t) => /^[URFDLB]'?$/.test(t);
const half = (t) => /^[URFDLB]2'?$/.test(t);
const wide = (t) => /^[URFDLB]w'?$/.test(t);
const fingerprint = (x) => Buffer.from(x).toString('base64');
const simple = new Map();
for (const g of G)
  for (const move of turns.values()) {
    if (move.rotation || move.setupOnly || !plain(move.token)) continue;
    const word = (g.token + ' ' + move.token).trim(),
      x = advance(labels, word);
    if (!simple.has(fingerprint(x)) || simple.get(fingerprint(x)).length > word.length)
      simple.set(fingerprint(x), word);
  }
const compose = (a, b) => simple.get(fingerprint(advance(labels, a.token + ' ' + b.token)));
const decode = (t, row) => {
  const a = row.split(/\s+/);
  return {
    key: t.key,
    view: t.view,
    i: +a[0],
    at: +a[1],
    token: a[2],
    fit: +a[3],
    mass: +a[4],
    pose: a.slice(9, 22).map(Number),
    state: a[22],
    reverse: t.reverse,
  };
};
function get(t, i) {
  if (!t) return;
  const start = Number(t.lines[0].split(' ')[0]);
  const idx = t.reverse ? start - i : i - start;
  if (!t.lines[idx]) return;
  const p = decode(t, t.lines[idx]);
  assert.equal(p.i, i);
  return p;
}
const rots = G.map((t) => Array.from(t.to));
// One vote per sampled image, even when several profiles share a prefix.
function support(tracks, from, to, state, byTrack = false) {
  const states = new Set(rots.map((g) => g.map((i) => state[i]).join('')));
  const all = new Map();
  for (const t of tracks) {
    for (let i = from; i <= to; i++) {
      const p = get(t, i);
      if (!p || p.mass < 8 || p.fit < 0.68 || !states.has(p.state)) continue;
      const key = (byTrack ? t.key : t.view) + ' ' + i;
      if ((all.get(key)?.fit ?? 0) < p.fit) all.set(key, p);
    }
  }
  return [...all.values()].map(({ key, view, i, fit }) => ({ key, view, i, fit }));
}
function trackFor(a, tracks, best) {
  return tracks.find((t) => t.key === (a.readBackwards ? best.example.r : best.example.f));
}
function direction(row, tok) {
  const ax = axis(tok),
    sign = 'RUF'.includes(tok[0]) ? 1 : -1;
  return { up: row.pose[7 + ax] * sign, toward: row.pose[10 + ax] * sign };
}
function summarize(row) {
  const [tag, i, ...scores] = row.trim().split(/\s+/);
  const decoded = scores.map((x) => {
    const [face, angle, value, mass, fit] = x.split(':');
    return { face, angle: +angle, value: +value, mass: +mass, fit: +fit };
  });
  const before = decoded.shift();
  const best = new Map();
  for (const x of decoded) if ((best.get(x.face)?.value ?? -Infinity) < x.value) best.set(x.face, x);
  return { j: +tag, i: +i, before, best, angles: decoded };
}
// A broad turn and the opposite outer turn can be described in two
// coordinate systems. Find a path where the last increment is an outer
// turn so its angle is meaningful in a fixed camera pose. Match all four
// states up to cube rotations and keep the original event timestamps.
function visibleTail(a, b, c, before, tracks, j) {
  const middle = advance(Uint8Array.from(before, Number), a.original[0]).join('');
  const variants = [before, middle, a.after, b.after].map(
    (s) => new Set(rots.map((g) => g.map((i) => s[i]).join(''))),
  );
  const choices = [];
  for (const tr of tracks) {
    if (tr.reverse) continue;
    const base = get(tr, a.fromIndex - 1),
      start = get(tr, a.fromIndex);
    if (!base || !start || !variants[0].has(base.state) || !variants[1].has(start.state)) continue;
    if (base.mass < 10 || start.mass < 10 || start.fit < 0.75) continue;
    const list = [];
    let quality = base.fit + start.fit;
    for (let i = start.i + 1; i < Math.min(c?.i ?? Infinity, start.i + 7); i++) {
      const p = get(tr, i);
      if (!p || p.mass < 10 || p.fit < 0.68) break;
      quality += p.fit;
      if (!list.length && variants[1].has(p.state)) continue;
      if (variants[2].has(p.state) && (!list.length || list[0].state === p.state)) {
        list.push(p);
        continue;
      }
      if (
        list.length >= 2 &&
        plain(p.token) &&
        variants[3].has(p.state) &&
        advance(Uint8Array.from(list[0].state, Number), p.token).join('') === p.state
      ) {
        choices.push({
          j,
          list,
          state: list[0].state,
          kind: 'overrun',
          tr,
          before,
          tail: p.token,
          quality: quality / (p.i - base.i + 1),
        });
      }
      break;
    }
  }
  return choices.sort((a, b) => b.quality - a.quality)[0];
}
// Choose a fixed reference state for the interval, while retaining the
// camera poses from the selected optical path. Each sample uses a real frame.
function plan(best, tracks, j, centres) {
  const a = best.items[j],
    b = best.items[j + 1],
    c = best.items[j + 2];
  if (!a.turn || !b?.turn || b.i <= a.i || b.i - a.i > 32) return;
  const tr = trackFor(a, tracks, best);
  if (!tr || tr !== trackFor(b, tracks, best)) return;
  const before = best.items[j - 1]?.after ?? best.initial;
  const gap = b.i - a.i;
  let from = a.i,
    end = b.i,
    expected = a.after,
    state = a.after,
    kind;
  const raw = !a.interpretation && !b.interpretation;
  const x = a.token,
    y = b.token;
  if (
    raw &&
    !centres &&
    a.reason === 'complementary-half' &&
    a.original?.length === 2 &&
    a.original.every(wide) &&
    plain(y) &&
    a.original[1].replace('w', '') === y &&
    gap <= 3 &&
    a.fromIndex < a.i &&
    a.fromIndex > (best.items[j - 1]?.i ?? -1)
  ) {
    from = a.fromIndex;
    end = a.i;
    state = expected = advance(Uint8Array.from(before, Number), a.original[0]).join('');
    kind = 'outer';
  } else if (raw && wide(x) && inverse(x.replace('w', '')) === y && gap >= 3) {
    state = b.after;
    kind = 'slice';
  } else if (raw && wide(x) && /^2[ULFRDB]'?$/.test(y) && gap <= 3 && a.fit < 0.68 && compose(a, b)) {
    state = b.after;
    kind = 'single';
  } else if (raw && plain(x) && x === y && gap <= 6) {
    kind = 'repeat';
  } else if (
    raw &&
    gap === 1 &&
    (plain(x) || half(x)) &&
    (plain(y) || half(y)) &&
    axis(x) === axis(y) &&
    x[0] !== y[0]
  ) {
    kind = 'overlap';
  } else if (raw && plain(x) && half(y) && x[0] === y[0] && gap <= 6) {
    state = before;
    kind = 'direct';
  } else if (
    raw &&
    a.original &&
    a.fromIndex < a.i &&
    b.i - a.fromIndex <= 6 &&
    /2'?$/.test(atomic(x)) &&
    axis(x) === axis(y) &&
    compose(a, b)
  ) {
    if (!plain(y) || gap < 2) return visibleTail(a, b, c, before, tracks, j);
    kind = 'overrun';
  } else if (!a.interpretation && /^2[URFDLB]'?$/.test(x)) {
    // A three-layer turn is a body rotation plus an opposite outer flick.
    // Probe only frames where a separate optical path proposed that state.
    const first = oppositeWide(x);
    const middle = advance(Uint8Array.from(before, Number), first).join('');
    from = Math.max(a.i - 6, (best.items[j - 1]?.i ?? -1) + 1);
    end = a.i;
    const seen = support(tracks, from, end - 1, middle, true);
    if (
      !seen.some((q) => q.fit >= 0.8 && seen.some((p) => p.key === q.key && p.i === q.i + 1 && p.fit >= 0.8))
    )
      return;
    state = expected = before;
    kind = 'wide';
  } else if (!plain(x)) return;
  else if (inverse(a.token) === b.token && gap >= 3) {
    kind = 'inverse';
  } else if (plain(b.token) && axis(a.token) === axis(b.token) && a.token[0] !== b.token[0]) {
    if (gap >= 6) kind = 'hold';
    else if (gap >= 2 && gap <= 3 && !a.interpretation && !b.interpretation) {
      // A hidden outer layer can move several frames too early in reverse
      // search. Require a second path that shows the opposite order.
      const p = get(tr, a.i);
      if (!p || direction(p, a.token).toward >= 0) return;
      const swapped = advance(Uint8Array.from(before, Number), b.token).join('');
      if (!support(tracks, b.i, b.i, swapped).length) return;
      state = before;
      kind = 'order';
    }
  } else if (
    c?.turn &&
    axis(b.token) === axis(a.token) &&
    axis(c.token) === axis(a.token) &&
    !a.interpretation &&
    !b.interpretation &&
    !c.interpretation &&
    gap <= 3 &&
    c.i - b.i >= 2 &&
    c.i - b.i <= 6 &&
    compose(b, c) === a.token &&
    tr === trackFor(c, tracks, best)
  ) {
    kind = 'half';
    from = b.i;
    end = c.i;
    expected = b.after;
  }
  if (!kind) return;
  const list = [];
  for (let i = from; i < end; i++) {
    const p = get(tr, i);
    if (!p || p.state !== expected) return;
    list.push(p);
  }
  return { j, list, state, kind, tr, before };
}

function oppositeWide(x) {
  const other = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'B', B: 'F' }[x[1]];
  return '3' + other + 'w' + (x.endsWith("'") ? '' : "'");
}

function movement(row, token) {
  return { token, i: row.i, at: row.at, fit: row.fit, mass: row.mass, turn: true };
}

// In an inverse pair the optical state is already one quarter turn ahead.
// Return its measured residual angle to the original frame of reference.
function partialFlick(a, b, task, observed) {
  const { tr, before } = task;
  // The rigid tracker can change state one exposure late. Use the last
  // reliable pre-turn exposure without stepping across another turn.
  const prior = get(tr, a.i - 1);
  if (prior?.state !== before) return;
  const start = prior.fit >= 0.75 ? prior : get(tr, a.i - 2),
    end = get(tr, b.i);
  if (
    !start ||
    !end ||
    start.state !== before ||
    end.state !== before ||
    Math.min(start.fit, end.fit) < 0.75 ||
    Math.min(start.mass, end.mass) < 8
  )
    return;
  const sign = a.token.endsWith("'") ? -1 : 1;
  const span = observed.map((sample) => {
    const e = sample.best.get(a.token[0]);
    return {
      i: sample.i,
      angle: 90 + sign * e.angle,
      gain: +(e.value - sample.before.value).toFixed(3),
      mass: e.mass,
      fit: e.fit,
    };
  });
  // Do not suppress a real quarter turn with a blurred start or finish.
  if (
    span.some((p) => p.angle < 0 || p.angle > 45 || p.fit < 0.8 || p.mass < 10 || p.gain < 1) ||
    span.filter((p) => p.angle >= 30).length < 3
  )
    return;
  return { length: 2, target: [], why: 'incomplete-flick', evidence: { span, start: start.i, end: end.i } };
}

// A hidden side cannot be timed from the end state. Look for unchanged
// frames, followed by a direct view of the other turn and both turns.
function oppositeOrder(a, b, c, task, observed, tracks) {
  const { tr, before } = task;
  const second = get(tr, b.i + 1);
  if (!second || (c && second.i >= c.i) || second.state !== b.after) return;
  const notYet = support(tracks, a.i, b.i - 1, before);
  if (new Set(notYet.map((p) => p.i)).size < observed.length) return;
  const held = observed.map((sample) => ({
    i: sample.i,
    fit: sample.before.fit,
    mass: sample.before.mass,
    gain: +(sample.best.get(a.token[0]).value - sample.before.value).toFixed(3),
  }));
  if (held.some((p) => p.fit < 0.8 || p.mass < 10 || p.gain >= 0.5)) return;
  const swapped = advance(Uint8Array.from(before, Number), b.token).join('');
  const seen = support(tracks, b.i, b.i, swapped).sort((x, y) => y.fit - x.fit);
  const first = get(
    tracks.find((t) => t.key === seen[0]?.key),
    b.i,
  );
  if (!first || Math.min(first.fit, second.fit) < 0.8 || Math.min(first.mass, second.mass) < 10) return;
  return {
    length: 2,
    target: [movement(first, b.token), movement(second, a.token)],
    why: 'occluded-opposite-order',
    evidence: { held, seen, notYet },
  };
}

// The first quarter can be followed by a wide turn and a spurious inner
// correction. Require sustained direct evidence of the second outer turn.
function continuingHalf(a, b, c, task, observed, tracks) {
  const sign = a.token.endsWith("'") ? -1 : 1;
  const span = [];
  for (const sample of observed) {
    const e = sample.best.get(a.token[0]),
      gain = e.value - sample.before.value;
    if (e.angle * sign < 75 || e.fit < 0.8 || e.mass < 10 || gain < 2) break;
    span.push({ i: sample.i, angle: e.angle, gain: +gain.toFixed(3), fit: e.fit, mass: e.mass });
  }
  if (span.length < 2) return;
  const seen = support(tracks, b.i, c.i - 1, c.after);
  if (!seen.length) return;
  const token = a.token[0] + '2' + a.token.slice(1);
  const turn = { ...movement({ ...task.list[0], ...span[0] }, token), from: a.at, fromIndex: a.i };
  return { length: 3, target: [turn], why: 'continuous-outer-half', evidence: { span, seen } };
}

// Positive angles are measured in the direction of the proposed move.
// Every gain compares against the same rigid pose with the same image.
function arc(observed, token, target = () => true) {
  const sign = token.endsWith("'") ? -1 : 1;
  return observed.map((sample) => {
    const candidates = sample.angles.filter((p) => p.face === token[0]);
    const e = candidates.filter((q) => target(sign * q.angle)).reduce((v, q) => (v.value > q.value ? v : q));
    const opposite = Math.max(
      sample.before.value,
      ...candidates.filter((p) => p.angle * e.angle < 0).map((p) => p.value),
    );
    return {
      i: sample.i,
      angle: sign * e.angle,
      directionMargin: +(e.value - opposite).toFixed(3),
      gain: +(e.value - sample.before.value).toFixed(3),
      mass: e.mass,
      fit: e.fit,
    };
  });
}
const clear = (p) => p.mass >= 10 && p.fit >= 0.75;
const twoInARow = (rows, fn) =>
  rows.some((p, i) => i > 0 && p.i === rows[i - 1].i + 1 && fn(rows[i - 1]) && fn(p));

// Compare a moving layer with a settled quarter turn. A real pause
// lasting two frames takes precedence over any isolated motion blur.
function continuousHalf(a, b, observed) {
  const span = arc(observed, a.token);
  if (
    !span.every(clear) ||
    !span.some((p) => Math.abs(p.angle) >= 30 && p.gain >= 1) ||
    !twoInARow(span, (p) => p.gain > 0.5) ||
    twoInARow(span, (p) => p.gain <= 0)
  )
    return;
  const token = a.token[0] + '2' + a.token.slice(1);
  return {
    length: 2,
    target: [{ ...b, token, from: a.at, fromIndex: a.i }],
    why: 'continuous-half',
    evidence: { span },
  };
}

// Order is ambiguous when opposite layers share an exposure. Keep the
// upper-first convention only if the hidden layer is demonstrably lagging.
function overlap(a, b, task, observed) {
  const row = task.list[0],
    end = get(task.tr, b.i);
  if (!end || end.state !== b.after || !clear(end)) return;
  const orientation = direction(row, a.token);
  if (orientation.up >= -0.5 || orientation.toward >= 0) return;
  const [lag] = arc(observed, a.token),
    [lead] = arc(observed, b.token);
  // Either side may be obscured. At least one layer must differ strongly
  // from the original rigid midpoint, in the direction of the overlap.
  if (lag.angle > -30 || lag.gain <= 0) return;
  // A quarter turn must also beat its opposite-direction projection.
  // A half-turn may pass through either orientation.
  const decisive = (p, token) => clear(p) && (half(token) ? p.gain : p.directionMargin) >= 0.5;
  const delayed = decisive(lag, a.token) && lag.angle <= -45;
  const started = decisive(lead, b.token) && (half(b.token) ? Math.abs(lead.angle) : lead.angle) >= 45;
  if (!delayed && !started) return;
  return {
    length: 2,
    target: [
      { ...a, token: b.token },
      { ...b, token: a.token },
    ],
    why: 'simultaneous-upper-first',
    evidence: { orientation, lag, lead, ordering: 'convention' },
  };
}

// An occluded face can look like a quarter followed by a half-turn.
// Only collapse when the original state projects the net move directly.
function directQuarter(a, b, observed, tracks) {
  const token = compose(a, b);
  if (!token || !plain(token)) return;
  const span = arc(observed, token);
  if (
    !twoInARow(span, (p) => clear(p) && p.angle >= 45 && p.gain >= 1) ||
    span.some((p) => clear(p) && p.angle <= -45 && p.gain >= 1)
  )
    return;
  const seen = support(tracks, a.i, b.i - 1, b.after);
  if (new Set(seen.map((p) => p.i)).size < 2) return;
  return {
    length: 2,
    target: [{ ...b, token, from: a.at, fromIndex: a.i }],
    why: 'direct-quarter',
    evidence: { span, seen },
  };
}

function overrun(a, b, observed, task) {
  const face = task.tail ?? b.token;
  const span = arc(observed, face);
  const finish = arc(observed, face, (angle) => angle >= 45);
  // Keep both angular hypotheses near a broad maximum. A forward-moving
  // pair must beat the rigid state by a full weighted sticker in total,
  // without a convincing opposite motion.
  const moving = finish.some((p, i) => {
    const q = span[i - 1];
    return (
      q &&
      q.angle > 0 &&
      p.angle > q.angle &&
      q.gain > 0 &&
      p.directionMargin >= 0.5 &&
      clear(p) &&
      p.gain + q.gain >= 1 &&
      span[i].gain - p.gain <= 0.5
    );
  });
  if (!span.every(clear) || !moving || span.some((p) => p.angle < 0 && p.directionMargin > 0)) return;
  return {
    length: 2,
    target: [{ ...b, token: compose(a, b), from: a.from, fromIndex: a.fromIndex }],
    why: 'single-layer-overrun',
    evidence: { span, finish, original: a.original, track: task.tr.key, tail: task.tail ?? b.token },
  };
}

function widePair(a, task, observed, tracks) {
  const first = oppositeWide(a.token),
    second = inverse(first.slice(1));
  const middle = advance(Uint8Array.from(task.before, Number), first).join('');
  const seen = support(tracks, task.list[0].i, a.i - 1, middle, true);
  const span = arc(observed, inverse(a.token.slice(1)));
  const firstHit = seen.find(
    (p) =>
      p.fit >= 0.8 &&
      seen.some((q) => q.key === p.key && q.i === p.i + 1 && q.fit >= 0.8) &&
      span.some((q) => q.i === p.i && q.angle >= 60 && q.gain > 1 && clear(q)),
  );
  if (!firstHit) return;
  const row = get(
    tracks.find((t) => t.key === firstHit.key),
    firstHit.i,
  );
  return {
    length: 1,
    target: [
      { ...a, i: row.i, at: row.at, fit: row.fit, mass: row.mass, token: first },
      { ...a, token: second },
    ],
    why: 'wide-pair-evidence',
    evidence: { span, seen },
  };
}

// Compare the proposed rigid state with a second trajectory. Profiles
// sharing the same image do not count as multiple camera views.
function splitOuter(a, observed, tracks) {
  const [one, two] = a.original;
  const middle = observed.map(({ i, before: { fit, mass } }) => ({ i, fit, mass }));
  const step = middle.find((p) => p.i === a.fromIndex);
  if (!step || !clear(step)) return;
  const initial = advance(Uint8Array.from(a.after, Number), inverse(two)).join('');
  const seen = support(tracks, a.fromIndex, a.i - 1, initial);
  if (new Set(seen.filter((p) => p.fit >= 0.75 && p.i === step.i).map((p) => p.view)).size < 2) return;
  return {
    length: 1,
    target: [
      { ...a, i: step.i, at: a.from, fit: step.fit, mass: step.mass, token: one },
      { ...a, token: two },
    ],
    why: 'continuing-outer',
    evidence: { middle, seen },
  };
}

// The outer layer may be hidden during a slice. Require another trajectory
// already holding the exact destination before and through that interval.
function innerHold(a, b, observed, tracks, prev) {
  if ((prev?.i ?? -1) >= a.i - 2) return;
  const held = observed.map(({ i, before: { fit, mass } }) => ({ i, fit, mass }));
  if (!held.every(clear)) return;
  const residual = arc(observed, inverse(b.token));
  // Opposite angles can look identical when most of the face is hidden.
  // Veto the slice only when two exposures resolve the direction.
  if (twoInARow(residual, (p) => p.angle >= 60 && p.directionMargin >= 0.5)) return;
  const seen = support(tracks, a.i - 2, b.i - 1, b.after, true).filter((p) => p.fit >= 0.75);
  const byTrack = new Map();
  for (const p of seen) byTrack.set(p.key, (byTrack.get(p.key) ?? 0) + 1);
  if (![...byTrack.values()].some((n) => n === b.i - a.i + 2)) return;
  return {
    length: 2,
    target: [{ ...a, token: '2' + a.token.replace('w', '') }],
    why: 'inner-through-occlusion',
    evidence: { held, residual, seen },
  };
}

// Reject a low-confidence inner layer only if the destination already
// matches both the primary camera and another optical path.
function directOuter(a, b, observed, tracks) {
  const seen = support(tracks, a.i, b.i - 1, b.after);
  const held = observed.map(({ i, before: { fit, mass } }) => ({ i, fit, mass }));
  if (!seen.some((o) => o.fit >= 0.8 && o.fit > a.fit + 0.08 && held.some((p) => p.i === o.i && clear(p))))
    return;
  return {
    length: 2,
    target: [{ ...b, token: compose(a, b), from: a.at, fromIndex: a.i }],
    why: 'unsupported-inner',
    evidence: { held, seen },
  };
}

// An intermediate angle may explain an apparently static pause before
// a reversal. Require a sustained turn on another axis and a visible return.
async function probes({ tracks, best, executable, root, dir, shape }) {
  const jobs = new Map(),
    events = new Map();
  let centres = uniformCenters(best.initial);
  for (let j = 0; j < best.items.length - 1; j++) {
    const task = plan(best, tracks, j, centres);
    centres ||= uniformCenters(best.items[j].after);
    if (!task) continue;
    const tasks = jobs.get(task.tr.view) ?? [];
    tasks.push(task);
    jobs.set(task.tr.view, tasks);
  }
  for (const [view, tasks] of jobs) {
    const input = path.join(dir, 'phase-' + view + '.in'),
      dest = path.join(dir, 'phase-' + view + '.out');
    fs.writeFileSync(
      input,
      tasks
        .flatMap(({ j, list, state }) => list.map((p) => [j, p.i, state, ...p.pose].join(' ')))
        .join('\n') + '\n',
    );
    await run(executable, ['phase', shape, path.join(root, view + '.bin'), input, dest]);
    const rows = fs.readFileSync(dest, 'utf8').trim().split('\n').map(summarize);
    assert.equal(
      rows.length,
      tasks.reduce((n, t) => n + t.list.length, 0),
    );
    for (const task of tasks) {
      const { j, list, kind } = task;
      const [a, b, c] = best.items.slice(j, j + 3);
      const observed = rows.filter((x) => x.j === j);
      assert.deepEqual(
        observed.map((p) => p.i),
        list.map((p) => p.i),
      );
      if (kind !== 'hold' && kind !== 'inverse') {
        const check = {
          outer: () => splitOuter(a, observed, tracks),
          slice: () => innerHold(a, b, observed, tracks, best.items[j - 1]),
          single: () => directOuter(a, b, observed, tracks),
          wide: () => widePair(a, task, observed, tracks),
          overlap: () => overlap(a, b, task, observed),
          repeat: () => continuousHalf(a, b, observed),
          direct: () => directQuarter(a, b, observed, tracks),
          overrun: () => overrun(a, b, observed, task),
          order: () => oppositeOrder(a, b, c, task, observed, tracks),
          half: () => continuingHalf(a, b, c, task, observed, tracks),
        }[kind];
        const result = check();
        if (result) events.set(j, result);
        continue;
      }
      if (kind === 'inverse' && !a.interpretation && !b.interpretation) {
        const partial = partialFlick(a, b, task, observed);
        if (partial) {
          events.set(j, partial);
          continue;
        }
      }
      if (list.length < 6) continue;
      let winner;
      for (const face of 'URFDLB') {
        if (axis(face) === axis(a.token)) continue;
        for (const sign of [1, -1]) {
          let span = [];
          for (const sample of observed) {
            const e = sample.best.get(face),
              gain = e.value - sample.before.value;
            if (e.angle * sign >= 45 && e.mass >= 10 && e.fit > 0.65 && gain > 1) {
              const alternative = Math.max(
                sample.before.value,
                ...[...sample.best.values()]
                  .filter((x) => x.face !== face && Math.abs(x.angle) >= 45)
                  .map((x) => x.value),
              );
              span.push({
                i: sample.i,
                angle: e.angle,
                gain: +gain.toFixed(3),
                fit: e.fit,
                margin: +(e.value - alternative).toFixed(3),
              });
              continue;
            }
            // Allow a single descending frame before the clear return.
            if (
              span.length &&
              sample.i === span.at(-1).i + 1 &&
              e.angle * sign >= 30 &&
              e.angle * sign <= 45 &&
              gain > 0 &&
              gain <= 1
            )
              continue;
            const total = span.reduce((s, p) => s + p.gain, 0);
            const turned =
              twoInARow(span, (p) => Math.abs(p.angle) >= 60 && p.fit >= 0.75) &&
              span.find((p) => Math.abs(p.angle) >= 60);
            const returned =
              sample.before.fit >= 0.75 && sample.before.mass >= 8 && (Math.abs(e.angle) <= 15 || gain <= 0);
            const margin = span.reduce((sum, p) => sum + p.margin, 0);
            if (
              returned &&
              turned &&
              span.length >= 4 &&
              margin >= total * 0.5 &&
              total > 7 &&
              total > (winner?.value ?? 0)
            ) {
              const start = list.find((p) => p.i === turned.i),
                end = list.find((p) => p.i === sample.i);
              const word = face + (sign === 1 ? '' : "'");
              const seen =
                kind === 'hold'
                  ? support(
                      tracks,
                      start.i,
                      end.i - 1,
                      advance(Uint8Array.from(a.after, Number), word).join(''),
                    )
                  : [];
              if (kind === 'hold' && new Set(seen.map((p) => p.i)).size < 2) {
                span = [];
                continue;
              }
              winner = {
                seen,
                word,
                start,
                end,
                span,
                value: +total.toFixed(3),
                returned: { i: sample.i, fit: sample.before.fit, angle: e.angle },
              };
            }
            span = [];
          }
        }
      }
      if (winner) {
        const { word, start, end, span, value, returned, seen } = winner;
        events.set(j, {
          length: 1,
          target: [a, movement(start, word), movement(end, inverse(word))],
          why: 'observed-return',
          evidence: { span, value, returned, seen },
        });
      }
    }
  }
  return events;
}
export async function phase(options) {
  const { best } = options;
  if (!best) return [];
  if (best.phaseChanges) return best.phaseChanges;
  const corrections = await probes(options);
  const changes = [],
    out = [];
  let s = Uint8Array.from(best.initial, Number);
  function emit(a) {
    s = advance(s, a.token);
    out.push({ ...a, after: s.join('') });
  }
  function replace(src, target, why, evidence) {
    const old = src.map((a) => a.token).join(' '),
      fresh = target.map((a) => a.token).join(' ');
    assert.deepEqual(advance(labels, old), advance(labels, fresh));
    changes.push({ why, old, fresh, frames: target.map((a) => a.i), source: src.map((a) => a.i), evidence });
    for (const a of target) emit({ ...a, asSeen: old, estimated: true, interpretation: why });
  }
  for (let j = 0; j < best.items.length; j++) {
    const correction = corrections.get(j);
    if (!correction) {
      emit(best.items[j]);
      continue;
    }
    const { length, target, why, evidence } = correction;
    // A preceding alternative may extend into the proposed interval.
    // Preserve the raw reading rather than retiming an observation.
    if (target.length && target[0].i < (out.at(-1)?.i ?? -1)) {
      emit(best.items[j]);
      continue;
    }
    replace(best.items.slice(j, j + length), target, why, evidence);
    j += length - 1;
  }
  const words = out.map((a) => a.token).join(' ');
  assert.deepEqual(advance(labels, best.words), advance(labels, words));
  assert(out.every((a, i) => !i || a.i >= out[i - 1].i));
  if (changes.length)
    Object.assign(best, {
      items: out,
      words,
      count: out.filter((a) => a.turn).length,
      phaseChanges: changes,
    });
  return changes;
}
