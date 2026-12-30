/** Reverse 4x4 candidates from measured colour fields.
 * Inputs never include a scramble, move list or stage positions. Frame indices
 * use the extracted fields. The caller maps them back to the original PTS.
 */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';

const run = promisify(execFile);
const here = import.meta.dirname;
const parent = path.resolve(here, '..');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = async filename => {
  const h = createHash('sha256');
  for await (const chunk of fs.createReadStream(filename)) h.update(chunk);
  return h.digest('hex');
};
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const solved = Array.from({ length: 6 }, (_, i) => String(i).repeat(16)).join('');

/** The destination is a directory. Reuse the shared 4x4 projection and
 * inspection code without adding any option to the main tracker. */
export async function compileReverse({ destination, compiler = process.env.CXX || 'clang++', four = parent }) {
  assert(destination);
  const dir = path.resolve(destination);
  fs.mkdirSync(dir, { recursive: true });
  const files = [
    ...['tracker.cpp', 'lattice.hpp', 'finish.hpp', 'shape.hpp', 'reverse.hpp', 'drop.hpp', 'yau.hpp', 'opening.hpp', 'pickup-fit.hpp']
      .map(file => path.join(here, file)),
    ...['projection.hpp', 'look.hpp'].map(file => path.resolve(four, file)),
  ];
  const options = ['-std=c++20', '-O3', '-march=native', '-Wall', '-Wextra'];
  const key = hash(JSON.stringify([process.platform, process.arch, compiler, options,
    ...files.map(f => hash(fs.readFileSync(f)))]));
  const exe = path.join(dir, 'reverse-' + key.slice(0, 20));
  if (fs.existsSync(exe)) return exe;
  const temp = exe + '.' + randomUUID() + '.part';
  try {
    const { stderr } = await run(compiler, [...options, '-I', path.resolve(four), files[0], '-o', temp],
      { env: { ...process.env, TMPDIR: dir } });
    if (stderr.trim()) process.stderr.write(stderr);
    fs.renameSync(temp, exe);
  } finally {
    fs.rmSync(temp, { force: true });
  }
  return exe;
}

function geometry(root) {
  const { frames, display: [W, H], crop } = json(path.join(root, 'selection.json'));
  const { measured, size, boxes } = json(path.join(root, 'boxes.json'));
  assert.equal(frames, measured.length);
  assert.equal(frames, boxes.length);
  return { frames, W, H, crop, measured, size, boxes };
}

async function calibration(root, four, view, geometryFile) {
  const geom = geometry(root);
  const { W, H, crop } = geom;
  const cropModule = path.resolve(four, '../../../lib/video-recon/engine/source-crop.ts');
  const { cropPixels } = await import(pathToFileURL(cropModule).href);
  const region = cropPixels(crop, W, H) || { x: 0, y: 0, width: W, height: H };
  const { w, h } = json(geometryFile || path.join(root, view + '.json'));
  return { ...geom, region, ax: w / region.width, ay: h / region.height };
}

export async function reverseGuide({ root, file, view = 'context', four = parent, geometryFile }) {
  assert(['context', 'follow'].includes(view));
  const { measured, size, boxes, region, ax, ay } = await calibration(root, four, view, geometryFile);
  const text = measured.map(([cx, cy, span], i) => {
    const [x, y, n] = boxes[i];
    const row = view === 'follow'
      ? [(cx - x) * size / n, (cy - y) * size / n, span * size / n]
      : [(cx - region.x) * ax, (cy - region.y) * ay, span * ax];
    assert(row.every(Number.isFinite) && row[2] > 0);
    return row.join(' ');
  }).join('\n') + '\n';
  fs.writeFileSync(file, text, { flag: 'wx' });
  return file;
}

/** Project the moving crop's pose into a fixed camera crop. */
export async function transferFinish({ root, source, file, four = parent, geometryFile }) {
  const { frames, size, boxes, region, ax, ay } = await calibration(root, four, 'context', geometryFile);
  const [frame, fx, fy, fs0, ...tail] = fs.readFileSync(source, 'utf8').trim().split(/\s+/);
  assert(Number.isInteger(+frame) && +frame >= 0 && +frame < frames && tail.length === 11);
  const [x, y, n] = boxes[+frame];
  const head = [+frame, (x + n * Number(fx) / size - region.x) * ax,
    (y + n * Number(fy) / size - region.y) * ay, n * Number(fs0) / size * ax];
  assert(head.every(Number.isFinite) && head[3] > 0);
  fs.writeFileSync(file, [...head, ...tail].join(' ') + '\n', { flag: 'wx' });
  return file;
}

const defaults = {
  SLOW: '1.3', EARLY: '.25', PACEFACTOR: '1.3', HULL: '1.5', SIDE: '1.06',
  PACE: '5', SCALE: '.7', WEIGHT: '32', CAP: '6', HIDDEN: '.1', ROT: '1',
  SLIP: '12', FALL: '4.5', SIDEWIDE: '.9',
};
const numeric = new Set([...Object.keys(defaults), 'EARLYDELAY', 'GAIN', 'PERSIST', 'CROSS', 'SLOTS',
  'BREAK', 'REDUCED', 'SIDEAWAY', 'BACKWARDS', 'DISRUPT', 'LOSS', 'OFFSET']);
const programs = /^(?:any|pll|parity|full|oll)(?:,(?:any|pll|parity|full|oll)){0,5}$/;

/** Single, bounded search. A non-solved drop is opt-in and is deliberately
 * returned as a separate observation, never as a solved reverse track.
 * limit can be a number or a function of the measured final frame index. */
export async function inferReverse({
  root, out, tracker, four = parent, view = 'context', key = 'inverse',
  mask = path.join(root, view + '.bin'), shape = path.join(root, 'shape.txt'),
  catalog = path.join(four, 'catalog.txt'), guide, geometryFile,
  detector = 'direct', follow = path.join(root, 'follow.bin'), followGeometry,
  pickup = false, rate, exactRate = false, frames, limit, beam = 452, camera = 30, style = 3,
  costs = [.65, 2, 5, .27, 1.35, .8, 1.6, 15], phases = 'any,oll', env = {}, log = () => {},
}) {
  assert(['direct', 'follow', 'release'].includes(detector));
  assert(view === 'context' || view === 'follow' && detector === 'direct');
  assert(/^[a-z0-9_-]+$/i.test(key) && programs.test(phases));
  assert(costs.length === 8 && costs.every(Number.isFinite));
  assert(Number.isInteger(beam) && beam > 0 && beam <= 512);
  assert(Number.isInteger(camera) && camera > 0 && camera <= 64);
  assert(Number.isInteger(style) && style >= 0 && style <= 6);
  const location = path.resolve(out);
  fs.mkdirSync(location, { recursive: true });
  const prefix = path.join(location, key);
  const anchor = prefix + '.anchor';
  const file = prefix + '.dat';
  const record = prefix + '.json';
  assert(![anchor, file, record].some(f => fs.existsSync(f)), 'Use a fresh output key');
  if (!frames) frames = json(path.join(root, 'selection.json')).frames;
  if (!rate) {
    const { start, end } = json(path.join(root, 'source.json'));
    rate = frames / (end - start) / 25;
  }
  assert(Number.isInteger(frames) && frames >= 38 && frames <= 2400);
  assert(Number.isFinite(rate) && rate > 0);
  const exe = tracker || await compileReverse({ destination: path.join(location, 'bin'), four });
  if (!guide) guide = await reverseGuide({ root, view, file: prefix + '.guide', four, geometryFile });
  const base = { PATH: process.env.PATH, OMP_NUM_THREADS: '1', GUIDE: guide };
  const params = { ...base, ...defaults, RATE: exactRate ? String(rate) : rate.toFixed(5), PHASES: phases };
  for (const [k, v] of Object.entries(env)) {
    assert(numeric.has(k) && Number.isFinite(Number(v)), 'Unsupported reverse option ' + k);
    if (k === 'ROT' && Number(v) === 0) delete params[k];
    else params[k] = String(v);
  }
  const started = Date.now();
  const moving = detector === 'follow';
  const finishEnv = moving
    ? { ...base, GUIDE: await reverseGuide({ root, file: prefix + '.follow-guide', four,
        view: 'follow', geometryFile: followGeometry }) }
    : detector === 'release' ? { ...base, DROP: '1' } : base;
  const target = moving ? anchor + '.follow' : anchor;
  const finish = await run(exe, ['finish-motion', shape, moving ? follow : mask, target],
    { env: finishEnv });
  if (moving) await transferFinish({ root, source: target, file: anchor, four, geometryFile });
  const seed = fs.readFileSync(anchor, 'utf8').trim().split(/\s+/);
  const last = Number(seed[0]);
  assert(seed.length === 15 && Number.isInteger(last) && last >= 0 && last < frames);
  assert(seed.slice(1, 14).map(Number).every(Number.isFinite));
  assert(/^[0-5]{96}$/.test(seed.at(-1)));
  const finishedSolved = seed.at(-1) === solved;
  assert(finishedSolved || detector === 'release');
  const requested = typeof limit === 'function' ? limit(last) : limit ?? last + 1;
  log('reverse-finish', { last, detector, finishedSolved, summary: finish.stdout.trim() });
  if (requested == null || requested <= 0) return;
  assert(Number.isInteger(requested));
  const span = Math.min(requested, last + 1);
  if (pickup) {
    assert(span === last + 1, 'A pickup search requires a complete reverse pass');
    params.BRANCHES = '0 2 4 8';
  }
  const args = ['perm', shape, mask, beam, span, camera, style, 'reverse',
    prefix, ...costs, anchor, catalog].map(String);
  const { stderr } = await run(exe, args, { env: params });
  let opening;
  if (pickup) {
    const { fitPickup } = await import('./pickup.mjs');
    opening = await fitPickup({ prefix, exe, shape, guide, field: mask, rate, four, log, branches: params.BRANCHES });
  }
  const data = fs.readFileSync(file, 'utf8');
  const lines = data.trim().split('\n');
  assert.equal(lines.length, span);
  assert.equal(lines[0].split(' ').at(-1), seed.at(-1));
  let fit = 0;
  for (const [i, line] of lines.entries()) {
    const row = line.split(/\s+/);
    assert(row.length === 23 && +row[0] === last - i && /^[0-5]{96}$/.test(row[22]));
    assert(Number.isFinite(+row[3]));
    fit += +row[3];
  }
  fit /= span;
  const proof = { key, opening, view, reverse: true, detector, finishedSolved, last, span, fit, costs,
    beam, camera, style, params, evidence: { tracker: await digest(exe), catalogue: await digest(catalog),
      shape: await digest(shape), mask: await digest(mask), guide: await digest(guide),
      anchor: await digest(anchor), ...(moving ? { follow: await digest(follow) } : {}) },
    digest: hash(data), ms: Date.now() - started };
  fs.writeFileSync(record, JSON.stringify(proof, null, 2), { flag: 'wx' });
  log('reverse-track', { last, span, fit, summary: stderr.trim() });
  const result = { key, opening, view, file, record, anchor, fit, last, finishedSolved };
  if (!finishedSolved) {
    const [drop, index, token] = fs.readFileSync(anchor + '.release', 'utf8').trim().split(/\s+/);
    assert(+index === last && +drop > last && +drop < frames && /^[URFDLB]2?'?$/.test(token));
    return { ...result, release: { drop: +drop, offset: token, colors: seed.at(-1), lines } };
  }
  return { ...result, reverse: true, lines };
}
