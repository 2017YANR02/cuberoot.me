/** Select one image-derived opening. Enumerate up to three legal turns from
 * the early beam, test each 96-colour state on the table, and then fit the
 * exact order and timing back to the moving images. The search is blind. */
import fs from 'node:fs';
import path from 'node:path';
import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const execFile = promisify(execFileCallback);
const read = f => fs.readFileSync(f, 'utf8').trim().split('\n');
const digest = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const save = (f, data) => fs.writeFileSync(f, data, { flag: 'wx' });

function signature(s, rotations) {
  let best = rotations[0];
  for (const rot of rotations) {
    for (let i = 0; i < 96; i++) {
      const x = s[rot[i]], y = s[best[i]];
      if (x === y) continue;
      if (x < y) best = rot;
      break;
    }
  }
  return best.map(i => s[i]).join('');
}

export async function fitPickup({ prefix, exe, shape, guide, field, rate, four, log, branches }) {
  const { G, advance } = await import(pathToFileURL(path.join(four, 'turns.mjs')).href);
  const [hold, boundary] = read(prefix + '.pickup')[0].split(' ').map(Number);
  const reference = read(prefix + '.dat').reverse().map(row => row.split(/\s+/));
  const summarize = rows => rows.reduce((s, row) => s + Number(row[3]), 0) / rows.length;
  const early = summarize(reference.slice(0, Math.max(1, hold)));
  const summary = { hold, boundary, early, adjusted: false };
  if (hold < 3 || hold >= reference.length || boundary < 0 || early > .91) return summary;
  const top = 32;
  const routes = branches.split(' ').map(mode => prefix + '-b' + mode + '.dat');
  const id = Uint8Array.from({ length: 96 }, (_, i) => i);
  const rotations = G.map(g => Array.from(g.to));
  const moves = read(shape).slice(122).map(row => row.split(' ')[0]).map(m => [m, advance(id, m)]);
  assert(moves.length === 81 && rotations.length === 24);
  const seen = new Set();
  let pool = [];
  const horizon = Math.min(boundary + 1, Math.max(hold + 12, Math.round(rate * 25 * 1.1)));
  for (const file of routes) {
    for (const line of read(file).reverse().slice(0, horizon)) {
      const row = line.split(/\s+/);
      assert(row.length === 23 && /^[0-5]{96}$/.test(row[22]));
      const s = row[22], sig = signature(s, rotations);
      if (seen.has(sig)) continue;
      seen.add(sig);
      pool.push({ file, i: +row[0], s, turns: [] });
    }
  }
  if (!pool.length) return summary;
  const dir = prefix + '-pickup';
  fs.mkdirSync(dir);
  const selected = new Set(), candidates = [];
  const evidence = { ...summary, sources: routes.map(digest), ranks: [] };
  const env = { PATH: process.env.PATH, OMP_NUM_THREADS: '1' };
  for (let tier = 0; tier <= 3; tier++) {
    if (tier > 0) {
      const next = [];
      for (const parent of pool) {
        for (const [m, op] of moves) {
          let s = '';
          for (const i of op) s += parent.s[i];
          const sig = signature(s, rotations);
          if (seen.has(sig)) continue;
          seen.add(sig);
          next.push({ file: parent.file, i: parent.i, s, turns: [...parent.turns, m] });
        }
      }
      pool = pool.concat(next);
    }
    const file = path.join(dir, 'tier' + tier);
    pool = pool.slice(0, 4096);
    save(file + '.in', pool.map(p => p.s).join('\n') + '\n');
    await execFile(exe, ['table', shape, field, guide, file + '.in', file + '.out', String(hold)], { env });
    const scores = read(file + '.out');
    assert.equal(pool.length, scores.length);
    pool = scores.map((line, j) => {
      const [s, value, support] = line.split(' ');
      assert(s === pool[j].s && Number.isFinite(+value) && Number.isInteger(+support));
      return { ...pool[j], value: +value, support: +support };
    }).sort((a, b) => b.value - a.value);
    log('pickup-observation', { tier, count: pool.length, value: pool[0].value, support: pool[0].support });
    evidence.ranks.push({ count: pool.length, digest: digest(file + '.out') });
    pool = pool.slice(0, top);
    for (const q of pool.slice(0, 9)) {
      if (selected.has(q.s)) continue;
      selected.add(q.s);
      candidates.push(q);
    }
  }
  const file = path.join(dir, 'options');
  save(file, candidates.map((q, j) => [
    j, JSON.stringify(q.file), q.i, q.s, q.turns.length, ...q.turns,
  ].join(' ')).join('\n') + '\n');
  const { stdout } = await execFile(exe, ['align', shape, field, guide, file, dir, String(hold)], { env });
  if (!stdout.trim()) return evidence;
  const ranking = stdout.trim().split('\n').map(line => {
    const [j, frames, table, mean, mass, fit] = line.split(' ').map(Number);
    const q = candidates[j];
    assert(q && [mean, table, mass, fit].every(Number.isFinite));
    const score = fit + .5 * table - .018 * q.turns.length;
    return { ...q, j, frames, table, mean, mass, fit, score };
  }).sort((a, b) => b.score - a.score);
  save(file + '.json', JSON.stringify(ranking, null, 2));
  const choice = ranking[0];
  evidence.choice = choice;
  if (choice.table < Math.max(.84, early + .03) || choice.support < 2 || choice.mean < .72) return evidence;
  const aligned = path.join(dir, 'option' + choice.j + '.dat');
  const lines = read(aligned);
  assert.equal(lines.length, reference.length);
  let state = Uint8Array.from(reference.at(-1)[22], Number);
  for (const [j, line] of lines.entries()) {
    const row = line.split(/\s+/);
    assert.equal(+row[0], lines.length - 1 - j);
    if (row[2] !== '-') state = advance(state, row[2]);
    assert.equal(state.join(''), row[22]);
  }
  assert.equal(state.join(''), choice.s);
  const original = path.join(dir, 'before.dat');
  fs.renameSync(prefix + '.dat', original);
  fs.copyFileSync(aligned, prefix + '.dat', fs.constants.COPYFILE_EXCL);
  evidence.adjusted = true;
  evidence.original = digest(original);
  return evidence;
}
