// Reassess turns only after the normalized tracker clock has been converted
// to displayed source timestamps. Keep the unedited transcription for audit.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { advance, cube, turns, atomic, inverse } from './turns.mjs';
import { reduced, loadTracks, scanHalves, halfFor } from './notation.mjs';
const run = promisify(execFile);
const labels = Uint8Array.from(cube.solved.keys());
const axis = (token) => turns.get(atomic(token))?.spins[0].axis.findIndex(Boolean);
const quality = (p) => p.mass >= 10 && p.fit >= 0.8;
// Two samples of the reader's 25 Hz clock, with one microsecond allowed
// for rounding presentation timestamps in the media demuxer.
const shortInterval = 2 / 25 + 1e-6;

// The same outer half can be represented by one outer quarter and one
// complementary three-layer quarter. Require an independently tracked
// body rotation of about a quarter turn around the same physical axis.
function bodySweep(track, a, b) {
  if (!track || b.i - a.i < 3) return;
  const rows = track.lines
    .map((s) => s.split(/\s+/))
    .filter((p) => +p[0] >= a.i && +p[0] <= b.i)
    .sort((x, y) => x[0] - y[0]);
  if (
    rows.length !== b.i - a.i + 1 ||
    rows.some((p, k) => +p[0] !== a.i + k || p.at(-1) !== (k === rows.length - 1 ? b.after : a.after))
  )
    return;
  const basis = rows[0].slice(13, 22).map(Number);
  const ax = axis(a.token),
    y = (ax + 1) % 3,
    z = (ax + 2) % 3;
  const angles = [];
  for (const p of rows) {
    const pose = p.slice(13, 22).map(Number);
    const dot = (i, j) => [0, 3, 6].reduce((sum, k) => sum + basis[k + i] * pose[k + j], 0);
    if (dot(ax, ax) < Math.cos(Math.PI / 6)) return;
    const angle = (Math.atan2(dot(z, y) - dot(y, z), dot(y, y) + dot(z, z)) * 180) / Math.PI;
    angles.push(+angle.toFixed(2));
  }
  const total = angles.at(-1);
  if (Math.abs(total) < 60 || Math.abs(total) > 120) return;
  if (angles.some((v, k) => k && (v - angles[k - 1]) * Math.sign(total) < -10)) return;
  return angles;
}

// Multiple individually weak observations can support continued motion
// if adjacent exposures all favour a displaced layer over its static pose.
function sustainedMotion(rows) {
  let total = 0,
    streak = 0;
  for (const p of rows) {
    if (Math.abs(p.angle) < 30 || p.activeFit < 0.85 || p.activeMass < 10 || p.gain <= 0) {
      total = streak = 0;
      continue;
    }
    total += p.gain;
    if (++streak >= 3 && total >= 1) return { streak, gain: +total.toFixed(3) };
  }
}

// Two clear settled observations take precedence, even at high frame rate.
function rapid(a, b, motion, track) {
  const elapsed = b.at - a.at;
  const token = halfFor(a.token, b.token);
  if (!(elapsed > 0 && elapsed <= shortInterval) || !token || !/^[URFDLB]2'?$/.test(atomic(token))) return;
  const rows = motion?.samples;
  if (!rows || rows.length < 2 || motion.kind === 'held') return;
  const held = (p) =>
    quality(p) && Math.abs(p.angle) <= 15 && p.gain < 0.5 && p.rotation < 10 && p.shift <= 0.25;
  if (rows.some((p, i) => i && held(p) && held(rows[i - 1]))) return;
  const strong = rows.some(
    (p) => Math.abs(p.angle) >= 15 && p.gain >= 1 && p.activeFit >= 0.6 && p.activeMass >= 10,
  );
  const sustained = sustainedMotion(rows);
  if (!strong && !sustained) return;
  const sweep = a.token === b.token ? undefined : bodySweep(track, a, b);
  if (a.token !== b.token && !sweep) return;
  const target = { ...b, token, from: a.at, fromIndex: a.i, original: [a.token, b.token] };
  return {
    length: 2,
    target: [target],
    reason: 'rapid-half',
    evidence: { elapsed, motion, strong, sustained, sweep },
  };
}

// In a post-reduction pause the body poses already describe the correct
// rigid colors. A brief perpendicular flick can leave them unchanged.
// Accept only a single, strongly dominant arc bracketed by clear frames.
function score(row) {
  const [j, i, ...values] = row.split(/\s+/);
  const entries = values.map((s) => {
    const [face, angle, value, mass, fit] = s.split(':');
    return { face, angle: +angle, value: +value, mass: +mass, fit: +fit };
  });
  const base = entries.shift();
  const best = entries.sort((a, b) => b.value - a.value)[0];
  const runner = entries.find((t) => t.face !== best.face || t.angle * best.angle < 0);
  return {
    j: +j,
    i: +i,
    base,
    best,
    gain: best.value - base.value,
    margin: best.value - Math.max(base.value, runner.value),
    entries,
  };
}
function flick(a, b, rows, frameTimes) {
  const wins = [];
  for (let i = 2; i < rows.length - 4; i++) {
    const {
      best: { face, angle },
    } = rows[i];
    if (axis(face) === axis(a.token)) continue;
    const sign = Math.sign(angle);
    const clear = (p) => {
      if (!quality(p.base)) return false;
      const top = p.entries.find((e) => e.face === face);
      return Math.abs(top.angle) <= 15 || top.value - p.base.value < 0.5;
    };
    const strong = (p) =>
      p.best.face === face &&
      p.best.angle * sign >= 45 &&
      quality(p.best) &&
      p.gain >= 1.5 &&
      p.margin > 0.75;
    if (!clear(rows[i - 1]) || !clear(rows[i - 2]) || !strong(rows[i])) continue;
    const span = [];
    for (let k = i; k < rows.length && strong(rows[k]); k++) span.push(rows[k]);
    if (span.length < 4 || span.filter((p) => p.best.angle * sign >= 60).length < 2) continue;
    const last = span.at(-1).i;
    const from = span[0].i;
    const at = (index) =>
      frameTimes?.[index] ?? +(a.at + ((b.at - a.at) * (index - a.i)) / (b.i - a.i)).toFixed(6);
    if (at(last) - at(from) < 0.06) continue;
    let after = i + span.length;
    const retreat = rows[after];
    if (retreat && !clear(retreat)) {
      const angle = retreat.entries.find((e) => e.face === face).angle * sign;
      if (angle < 0 || angle > 45) continue;
      after++;
    }
    if (after + 1 >= rows.length || !clear(rows[after]) || !clear(rows[after + 1])) continue;
    const sample = rows[after],
      token = face + (sign > 0 ? '' : "'");
    const move = (name, p, q) => ({
      turn: true,
      token: name,
      i: p.i,
      at: at(p.i),
      fit: q.fit,
      mass: q.mass,
      readBackwards: a.readBackwards,
    });
    const target = [a, move(token, span[0], span[0].best), move(inverse(token), sample, sample.base)];
    const evidence = {
      before: rows[i - 1].i,
      span: span.map((p) => ({
        i: p.i,
        angle: p.best.angle,
        fit: p.best.fit,
        gain: +p.gain.toFixed(3),
        margin: +p.margin.toFixed(3),
      })),
      returned: { i: sample.i, fit: sample.base.fit },
    };
    wins.push({ length: 1, target, reason: 'observed-return', evidence });
  }
  return wins.length === 1 ? wins[0] : undefined;
}

async function observePauses({ best, tracks, dir, root, shape, executable, frameTimes }, pairs) {
  const views = new Map();
  for (const pair of pairs) {
    const { a, b } = pair;
    if (
      !reduced(a.after) ||
      a.readBackwards !== b.readBackwards ||
      axis(a.token) !== axis(b.token) ||
      b.i - a.i < 8 ||
      b.i - a.i > 90 ||
      b.at - a.at < 0.2
    )
      continue;
    const key = best.example[a.readBackwards ? 'r' : 'f'];
    const track = tracks.find((t) => t.key === key);
    if (!track) continue;
    const rows = track.lines
      .map((line) => line.split(/\s+/))
      .filter((p) => +p[0] >= a.i && +p[0] < b.i)
      .sort((a, b) => a[0] - b[0]);
    if (rows.length !== b.i - a.i || rows.some((p, k) => +p[0] !== a.i + k || p.at(-1) !== a.after)) continue;
    const tasks = views.get(track.view) ?? [];
    tasks.push({ ...pair, rows });
    views.set(track.view, tasks);
  }
  for (const [view, tasks] of views) {
    const src = path.join(dir, 'hold-' + view + '.in'),
      dst = path.join(dir, 'hold-' + view + '.out');
    const lines = tasks.flatMap(({ j, a, rows }) =>
      rows.map((r) => [j, r[0], a.after, ...r.slice(9, 22)].join(' ')),
    );
    fs.writeFileSync(src, lines.join('\n') + '\n');
    await run(executable, ['phase', shape, path.join(root, view + '.bin'), src, dst]);
    const readings = fs.readFileSync(dst, 'utf8').trim().split('\n').map(score);
    assert.equal(lines.length, readings.length);
    for (const { j, a, b, rows } of tasks) {
      const arc = readings.filter((r) => r.j === j);
      assert.deepEqual(
        arc.map((t) => t.i),
        rows.map((q) => +q[0]),
      );
      const correction = flick(a, b, arc, frameTimes);
      if (correction) pairs.find((item) => item.j === j).correction = correction;
    }
  }
}
export async function resolveTiming(options) {
  const { best, dir } = options;
  if (best.status !== 'candidate' || best.timingChanges) return;
  const tracks = loadTracks(best, dir);
  const args = { ...options, tracks };
  const pairs = [];
  for (const [j, a] of best.items.entries()) {
    const b = best.items[j + 1];
    if (!a.turn || !b?.turn || a.interpretation || b.interpretation || b.i <= a.i || b.at <= a.at) continue;
    pairs.push({ a, b, j });
  }
  const edits = pairs
    .filter(({ a, b }) => b.at - a.at <= shortInterval && halfFor(a.token, b.token))
    .map(({ j, a, b }) => ({
      j,
      a,
      b,
      source: [a.i, b.i],
      old: a.token + ' ' + b.token,
      intermediate: a.after,
      why: 'compact-half',
    }));
  await scanHalves(args, edits, 'rapid');
  const changes = new Map();
  for (const e of edits) {
    const track = tracks.find((t) => t.key === best.example[e.a.readBackwards ? 'r' : 'f']);
    const c = rapid(e.a, e.b, e.motion, track);
    if (c) changes.set(e.j, c);
  }
  await observePauses(args, pairs);
  for (const p of pairs) if (p.correction) changes.set(p.j, p.correction);
  if (!changes.size) return;
  const items = [],
    timingChanges = [];
  let state = Uint8Array.from(best.initial, Number);
  for (let j = 0; j < best.items.length; j++) {
    const c = changes.get(j);
    if (!c) {
      const a = best.items[j];
      state = advance(state, a.token);
      assert.equal(a.after, state.join(''));
      items.push(a);
      continue;
    }
    const src = best.items.slice(j, j + c.length);
    const old = src.map((t) => t.token).join(' '),
      fresh = c.target.map((t) => t.token).join(' ');
    assert.deepEqual(advance(labels, old), advance(labels, fresh));
    for (const a of c.target) {
      state = advance(state, a.token);
      if (a.after) assert.equal(state.join(''), a.after);
      items.push(
        a === src[0]
          ? a
          : { ...a, asSeen: old, estimated: true, interpretation: c.reason, after: state.join('') },
      );
    }
    timingChanges.push({
      why: c.reason,
      source: src.map((p) => p.i),
      frames: c.target.map((p) => p.i),
      old,
      fresh,
      evidence: c.evidence,
    });
    j += c.length - 1;
  }
  const words = items.map((p) => p.token).join(' ');
  assert.equal(state.join(''), best.items.at(-1).after);
  assert.deepEqual(advance(labels, words), advance(labels, best.words));
  assert(items.every((p, j) => !j || (p.i >= items[j - 1].i && p.at >= items[j - 1].at)));
  const raw = { items: best.items, count: best.count, words: best.words };
  return { raw, items, words, count: items.filter((p) => p.turn).length, timingChanges };
}
