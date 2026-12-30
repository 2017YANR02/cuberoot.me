import assert from 'node:assert/strict';
import fs from 'node:fs';
import { read, sha } from './observe.mjs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { advance, cube, G, inverse, turns } from './turns.mjs';

const run = promisify(execFile);
const labels = Uint8Array.from(cube.solved.keys());
const signature = (word) => Buffer.from(advance(labels, word)).toString('base64');
const quarter = /^(?:[URFDLB]w?|2[URFDLB]|3[URFDLB]w)'?$/;
const wide = /^[URFDLB]w'?$/;
const halves = new Map();
// Build the table from sticker geometry alone. Prefer the shortest
// spelling and allow a change of grip before the half-turn.
for (const turn of turns.values()) {
  if (turn.rotation || turn.setupOnly || !turn.token.endsWith('2')) continue;
  for (const g of G) {
    const word = (g.token + ' ' + turn.token).trim();
    const key = signature(word);
    if ((halves.get(key)?.length ?? Infinity) > word.length) halves.set(key, word);
  }
}

// Return an orientation and a single half turn only if they carry every
// numbered sticker to exactly the same destination as the two quarters.
export function halfFor(a, b) {
  if (!quarter.test(a) || !quarter.test(b)) return;
  const base = halves.get(signature(a + ' ' + b));
  if (base) return a.endsWith("'") ? base + "'" : base;
}

export function reduced(s) {
  for (let i = 0; i < 96; i += 16) {
    if (s[i + 5] !== s[i + 6] || s[i + 5] !== s[i + 9] || s[i + 5] !== s[i + 10]) return false;
    if (s[i + 1] !== s[i + 2] || s[i + 4] !== s[i + 8] || s[i + 7] !== s[i + 11] || s[i + 13] !== s[i + 14])
      return false;
  }
  return true;
}

function parse(row, sign) {
  const [frame, ...fields] = row.split(/\s+/);
  const scores = fields
    .map((value) => {
      const [x, y, score, mass, fit] = value.split(':').map(Number);
      return { outer: x * sign, inner: y * sign, score, mass, fit };
    })
    .sort((a, b) => b.score - a.score);
  assert.equal(scores.length, 225);
  const best = scores[0],
    joint = scores.find((p) => p.outer === p.inner);
  return { i: Number(frame), ...best, gain: +(best.score - joint.score).toFixed(3), joint: joint.outer };
}

// A real two-layer reversal remains in the detailed transcript. In the
// concise display, allow omission only for a separated, off-register
// motion with a visible return, after all 12 edge groups are paired.
function separated(samples, start, end) {
  let duration = 0,
    peak = 0,
    total = 0,
    maximum = 0,
    settled = 0;
  for (const p of samples) {
    if (p.mass < 10 || p.fit < 0.8) {
      duration = settled = 0;
      total = 0;
      continue;
    }
    if (p.i < end && p.outer >= 60 && p.inner >= 0 && p.outer - p.inner >= 30 && p.gain > 0.5) {
      total += p.gain;
      duration++;
      if (duration >= 3) maximum = Math.max(maximum, total);
    } else {
      duration = 0;
      total = 0;
    }
    if (p.i >= start && p.i < end) peak = Math.max(peak, Math.min(p.outer, p.inner));
    if (p.outer >= 90 && p.inner >= 90) return;
    if (p.i >= end && Math.max(Math.abs(p.outer), Math.abs(p.inner)) <= 15) settled++;
    else settled = 0;
    if (settled >= 2 && peak >= 60 && maximum >= 3)
      return { peak, maximum: +maximum.toFixed(3), settledAt: p.i };
  }
}

// Intrinsic evidence only. Missing poses, another turn in the interval
// or a discontinuity in the trajectory all preserve the original reading.
export async function scanLayerReturns({ best, tracks, root, dir, executable, shape }) {
  const events = [];
  if (!best) return events;
  for (const [j, a] of best.items.entries()) {
    const b = best.items[j + 1];
    if (
      !a.turn ||
      !b?.turn ||
      a.interpretation ||
      b.interpretation ||
      !wide.test(a.token) ||
      inverse(a.token) !== b.token ||
      a.readBackwards !== b.readBackwards ||
      b.i <= a.i ||
      b.i - a.i > 24
    )
      continue;
    const prev = best.items[j - 1],
      next = best.items[j + 2];
    const before = prev?.after ?? best.initial;
    if (before !== b.after || !reduced(before)) continue;
    const key = best.example[a.readBackwards ? 'r' : 'f'];
    const track = tracks.find((t) => t.key === key);
    if (!track) continue;
    const from = Math.max(prev?.i ?? 0, a.i - 8),
      until = Math.min(next?.i ?? b.i + 9, b.i + 9);
    const list = track.lines
      .map((s) => s.split(/\s+/))
      .filter((t) => +t[0] >= from && +t[0] < until)
      .sort((x, y) => x[0] - y[0]);
    if (
      list.length !== until - from ||
      list.some((p, k) => +p[0] !== from + k || p.at(-1) !== (+p[0] >= a.i && +p[0] < b.i ? a.after : before))
    )
      continue;
    const prefix = path.join(dir, 'layers-' + j);
    fs.writeFileSync(
      prefix + '.in',
      list.map((p) => [p[0], a.token[0], before, ...p.slice(9, 22)].join(' ')).join('\n') + '\n',
    );
    await run(executable, [
      'layers',
      shape,
      path.join(root, track.view + '.bin'),
      prefix + '.in',
      prefix + '.out',
    ]);
    const samples = fs
      .readFileSync(prefix + '.out', 'utf8')
      .trim()
      .split('\n')
      .map((line) => parse(line, a.token.endsWith("'") ? -1 : 1));
    assert.deepEqual(
      samples.map((p) => p.i),
      list.map((p) => +p[0]),
    );
    const evidence = separated(samples, a.i, b.i);
    if (evidence)
      events.push({ index: j, source: [a.i, b.i], tokens: [a.token, b.token], evidence, samples });
  }
  return events;
}

// This is an explicit notation choice. Preserve the detailed optical
// transcript and both original timestamps. A pause need not be a new
// written move in a concise reconstruction.
export function compactNotation(best, layerReturns = []) {
  if (!best) return;
  const events = new Map(layerReturns.map((item) => [item.index, item]));
  const items = [],
    changes = [];
  for (let j = 0; j < best.items.length; j++) {
    const a = best.items[j],
      b = best.items[j + 1];
    if (!a.turn || !b?.turn || !quarter.test(a.token) || !quarter.test(b.token)) {
      items.push(a);
      continue;
    }
    const old = a.token + ' ' + b.token;
    const event = events.get(j);
    if (event) {
      assert.deepEqual(event.source, [a.i, b.i]);
      assert.deepEqual(event.tokens, [a.token, b.token]);
      assert.deepEqual(advance(labels, old), labels);
      changes.push({
        why: 'off-register-return',
        source: [a.i, b.i],
        old,
        fresh: '',
        evidence: event.evidence,
      });
      j++;
      continue;
    }
    const fresh = halfFor(a.token, b.token);
    if (!fresh) {
      items.push(a);
      continue;
    }
    assert.deepEqual(advance(labels, old), advance(labels, fresh));
    changes.push({ why: 'compact-half', source: [a.i, b.i], old, fresh, intermediate: a.after });
    items.push({
      ...b,
      token: fresh,
      fromIndex: a.i,
      from: a.at,
      original: [a.token, b.token],
      estimated: true,
      asSeen: old,
      interpretation: 'compact-half',
    });
    j++;
  }
  if (!changes.length || !items.some((p) => p.turn)) return;
  const words = items.map((p) => p.token).join(' ');
  let state = Uint8Array.from(best.initial, Number);
  for (const item of items) {
    state = advance(state, item.token);
    assert.equal(item.after, state.join(''));
  }
  assert.equal(state.join(''), best.items.at(-1).after);
  assert.deepEqual(advance(labels, best.words), advance(labels, words));
  assert(items.every((p, j) => !j || p.i >= items[j - 1].i));
  return { items, words, count: items.filter((p) => p.turn).length, notationChanges: changes };
}

// The midpoint of two quarter-turns can be held while the solver looks
// ahead. Check the projected layer through each exposure of that interval.
// A moving camera alone cannot establish movement of the layer.
function readArc(line, row, prior) {
  const [i, ...fields] = line.split(/\s+/);
  if (+i !== +row[0] || fields.length !== 15) throw new Error('Invalid layer motion probe');
  const angles = fields
    .map((q) => {
      const [angle, , score, mass, fit] = q.split(':').map(Number);
      return { angle, score, mass, fit };
    })
    .sort((a, b) => b.score - a.score);
  const base = angles.find((p) => p.angle === 0),
    best = angles[0];
  const delta = prior
    ? (Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            (row.slice(13, 22).reduce((v, x, j) => v + Number(x) * Number(prior[j + 13]), 0) - 1) / 2,
          ),
        ),
      ) *
        180) /
      Math.PI
    : 0;
  const shift = prior ? Math.hypot(row[9] - prior[9], row[10] - prior[10]) / Number(prior[11]) : 0;
  return {
    i: +i,
    angle: best.angle,
    fit: base.fit,
    mass: base.mass,
    activeFit: best.fit,
    activeMass: best.mass,
    gain: +(best.score - base.score).toFixed(3),
    rotation: +delta.toFixed(2),
    shift: +shift.toFixed(3),
  };
}
function describe(samples) {
  let longest = [],
    current = [],
    motion = 0,
    running = 0;
  for (const p of samples) {
    const moving = Math.abs(p.angle) >= 30 && p.gain >= 1 && p.activeFit >= 0.75 && p.activeMass >= 10;
    running = moving ? running + 1 : 0;
    motion = Math.max(motion, running);
    if (moving || p.fit < 0.8 || p.mass < 10) {
      current = [];
      continue;
    }
    if (p.rotation > 10 || p.shift > 0.25) current = [];
    current.push(p);
    if (current.length > longest.length) longest = current.slice();
  }
  if (longest.length >= 3)
    return { kind: 'held', begin: longest[0].i, end: longest.at(-1).i, frames: longest.length };
  if (motion >= 2) return { kind: 'moving-layer', frames: motion };
  if (samples.length >= 2 && samples.slice(1).every((p) => p.rotation >= 10)) return { kind: 'moving-grip' };
  return { kind: 'unresolved' };
}

export async function scanHalves({ tracks, root, dir, executable, shape }, changes, name = 'halves') {
  const views = new Map();
  for (const edit of changes) {
    if (edit.why !== 'compact-half') continue;
    edit.motion = { kind: 'unresolved' };
    const [a, b] = edit.source;
    if (a >= b) continue;
    for (const t of tracks) {
      const rows = t.lines
        .map((s) => s.split(/\s+/))
        .filter((r) => +r[0] >= a && +r[0] < b)
        .sort((x, y) => x[0] - y[0]);
      if (rows.length !== b - a || rows.some((r, j) => +r[0] !== a + j || r.at(-1) !== edit.intermediate))
        continue;
      const tasks = views.get(t.view) ?? [];
      tasks.push({ edit, rows, layer: edit.old.split(' ')[0] });
      views.set(t.view, tasks);
      break;
    }
  }
  for (const [view, tasks] of views) {
    const prefix = path.join(dir, name + '-' + view);
    const lines = tasks.flatMap(({ edit, rows, layer }) =>
      rows.map((row) => [row[0], '+' + layer, edit.intermediate, ...row.slice(9, 22)].join(' ')),
    );
    fs.writeFileSync(prefix + '.in', lines.join('\n') + '\n');
    await run(executable, ['layers', shape, path.join(root, view + '.bin'), prefix + '.in', prefix + '.out']);
    const output = fs
      .readFileSync(prefix + '.out', 'utf8')
      .trim()
      .split('\n');
    assert.equal(output.length, lines.length);
    let idx = 0;
    for (const { edit, rows } of tasks) {
      const samples = rows.map((r, j) => readArc(output[idx++], r, rows[j - 1]));
      edit.motion = { ...describe(samples), samples };
    }
  }
}

export function loadTracks(best, dir) {
  const tracks = [];
  for (const key of new Set([best.example.f, best.example.r].filter(Boolean))) {
    assert(/^[a-z][a-z0-9-]*$/.test(key));
    const meta = read(path.join(dir, key + '.json'));
    const data = fs.readFileSync(path.join(dir, key + '.dat'), 'utf8');
    assert.equal(sha(data), meta.digest);
    tracks.push({ ...meta, lines: data.trim().split('\n') });
  }
  return tracks;
}

// Generate the optional compact transcript after original timestamps have
// been restored. The primary reading and its timing remain unchanged.
export async function alternateNotation({ best, root, dir, executable, shape }) {
  if (best.status !== 'candidate') return;
  const tracks = loadTracks(best, dir);
  const options = { best, tracks, root, dir, executable, shape };
  const layerReturns = await scanLayerReturns(options);
  const compact = compactNotation(best, layerReturns);
  if (!compact) return;
  await scanHalves(options, compact.notationChanges);
  return { ...compact, layerReturns, originalCount: best.count };
}
