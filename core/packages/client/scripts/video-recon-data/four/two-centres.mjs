/** Refit the pickup before fingers hide a face, then follow the two opposite centres. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { locations } from './locations.mjs';

function stableColour(lines, duration = 16) {
  const held = new Uint16Array(6);
  for (const [i, line] of lines.entries()) {
    const state = line.trim().split(/\s+/).at(-1);
    assert.match(state, /^[0-5]{96}$/);
    const monochrome = new Uint8Array(6);
    for (let f = 0; f < 96; f += 16) {
      const colour = state[f + 5];
      if ([6, 9, 10].every((n) => state[f + n] === colour)) monochrome[+colour] = 1;
    }
    for (let c = 0; c < 6; c++) {
      held[c] = monochrome[c] ? held[c] + 1 : 0;
      if (held[c] >= duration) return { colour: c, j: i - duration + 1 };
    }
  }
}

export async function twoCentres({
  root,
  dir,
  images,
  initial,
  track,
  note,
  anchor = path.join(dir, 'start.anchor'),
  video = path.join(root, 'camera.mp4'),
  conservative = path.join(root, 'conservative.bin'),
  python = process.env.PYTHON || 'python3',
}) {
  const { stdout } = await promisify(execFile)(python, [
    '-B',
    path.join(import.meta.dirname, 'refine_opening.py'),
    video,
    path.join(root, 'selection.json'),
    path.join(dir, 'shape.txt'),
    conservative,
    anchor,
  ]);
  const { anchor: refined, best } = JSON.parse(stdout);
  assert.equal(refined.split(' ').at(-1), initial.join(''));
  note('project-opening', { i: best.frame, score: best.score, mass: best.mass });
  if (best.mass < 7 || !(best.signal > 0)) return;
  const loc = locations(root, 'context', images.context, path.join(dir, 'centres.loc'));
  const view = 'focused';
  const seed = path.join(dir, 'first-centre.anchor');
  fs.writeFileSync(seed, refined + '\n', { flag: 'wx' });
  function settings(profile, limit, gain) {
    return [
      'yau-guided',
      240,
      limit,
      29,
      0,
      0.65,
      1.5,
      1.2,
      0.4,
      0,
      gain,
      0.01,
      1.5,
      -1,
      0,
      loc,
      profile,
      '-',
    ];
  }
  const first = await track({
    key: 'first-centre',
    view,
    config: settings('first-centre', 310, 0.6),
    file: seed,
  });
  if (!first || first.solved) return first;
  const hit = stableColour(first.lines);
  if (!hit) {
    note('missing', { target: 'first-centre', after: first.key });
    return;
  }
  const { colour, j } = hit;
  const prefix = first.lines.slice(0, j + 1);
  const row = prefix.at(-1).trim().split(/\s+/);
  assert.equal(row.length, 23);
  const file = path.join(dir, 'second-centre.anchor');
  fs.writeFileSync(file, [row[0], ...row.slice(9)].join(' ') + '\n', { flag: 'wx' });
  note('resume', { target: 'second-centre', i: +row[0], colour });
  return track({
    key: 'second-centre',
    view,
    prefix,
    file,
    config: settings('second-centre-' + colour, 245, 0.85),
  });
}
