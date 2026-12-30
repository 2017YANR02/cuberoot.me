/** The only inputs at feature generation are a video and the interval.
 * No solve identity, known moves, orientation, crop or scramble is supplied.
 * Produce two complementary streams of observations from the original pixels.
 */
import { execFile, execFileSync, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { Worker } from 'node:worker_threads';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { serialize, deserialize } from 'node:v8';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { chromium } from '@playwright/test';
import { cropPixels } from '../../../lib/video-recon/engine/source-crop.ts';
import { gridFrame, locateGrid } from '../../../lib/video-recon/multi/grid-observation.ts';
import { fitGrid } from '../../../lib/video-recon/multi/grid-fit.ts';
import { locateFinishedCubes } from '../../../lib/video-recon/multi/locator-finish.ts';
import { cube, G } from './turns.mjs';

const source = import.meta.dirname;
export const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
export function write(file, data) {
  const tmp = file + '.part';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(tmp, file);
}
export async function survey(video, start, end) {
  const code = buildSync({
    entryPoints: [path.join(source, 'pilot.ts')],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    conditions: ['onnxruntime-web-use-extern-wasm', 'browser', 'module'],
    write: false,
  }).outputFiles[0].contents;
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    // Only the blank file chooser and the bundled worker exist on this origin.
    const origin = 'http://127.0.0.1';
    await context.route('**/*', (route) => {
      const url = route.request().url();
      const headers = {
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Resource-Policy': 'same-origin',
      };
      if (url === origin + '/')
        return route.fulfill({ headers, contentType: 'text/html', body: '<!DOCTYPE html><input type="file">' });
      if (url === origin + '/pilot.mjs')
        return route.fulfill({ headers, contentType: 'application/javascript', body: Buffer.from(code) });
      return route.abort();
    });
    await page.goto(origin + '/');
    await page.locator('input').setInputFiles(video);
    const result = await page.evaluate(
      (input) =>
        new Promise((resolve, reject) => {
          const w = new Worker('/pilot.mjs', { type: 'module' });
          const timeout = setTimeout(() => {
            w.terminate();
            reject(Error('Camera survey timed out'));
          }, 120000);
          w.onmessage = (e) => {
            clearTimeout(timeout);
            w.terminate();
            resolve(e.data);
          };
          w.onerror = (e) => reject(Error(e.message));
          w.postMessage({ ...input, file: document.querySelector('input').files[0] });
        }),
      { start, end },
    );
    if (result.error) throw new Error(result.error);
    return { ...result, chromium: browser.version() };
  } finally {
    await browser.close();
  }
}
export function geometry() {
  const body = [];
  for (const s of cube.slots) body.push([...s.center, ...s.normal].join(' '));
  body.push(String(G.length));
  for (const g of G) body.push(Array.from(g.to).join(' '));
  const actions = cube.turns.filter((t) => !t.rotation && !t.setupOnly);
  body.push(String(actions.length));
  for (const t of actions) {
    const { axis, radians, slots } = t.spins[0],
      k = axis.findIndex((x) => x !== 0);
    const layers = slots.map((j) => Math.max(0, Math.min(3, Math.floor(2 + (4 / 3) * cube.slots[j].center[k]))));
    body.push(
      [t.token, k, Math.min(...layers), Math.max(...layers), Math.round(radians / (Math.PI / 2)), ...t.to].join(
        ' ',
      ),
    );
  }
  return body.join('\n') + '\n';
}
// Only the near view runs after the Python detector has released its lanes.
// Localization stays global. Fit individual frames on disjoint ranges, then
// concatenate them in presentation order before emitting the ordinary cache.
async function gridBatch(frames, loc, threads) {
  if (threads < 2 || frames.length < 160) return;
  const chunk = Math.ceil(frames.length / threads);
  const entry = `
    const { parentPort, workerData } = require('node:worker_threads');
    const { fitGrid } = require('../../../lib/video-recon/multi/grid-fit.ts');
    parentPort.postMessage(workerData.map(([frame, spot, seed, side]) =>
      fitGrid(frame, 4, spot, seed, side)));
  `;
  const bundle = buildSync({
    stdin: { contents: entry, resolveDir: source },
    platform: 'node',
    target: 'es2022',
    format: 'cjs',
    bundle: true,
    write: false,
  }).outputFiles[0].text;
  const workers = [];
  try {
    const ranges = [];
    for (let from = chunk; from < frames.length; from += chunk) {
      const workerData = frames.slice(from, from + chunk).map((frame, j) =>
        [frame, loc.spots[from + j], loc.seeds[from + j], loc.typical]);
      const worker = new Worker(bundle, { eval: true, workerData, execArgv: [] });
      workers.push(worker);
      ranges.push(new Promise((resolve, reject) => {
        worker.once('message', resolve);
        worker.once('error', reject);
        worker.once('exit', () => reject(new Error('No grid fit returned')));
      }));
    }
    const first = frames.slice(0, chunk).map((frame, i) =>
      fitGrid(frame, 4, loc.spots[i], loc.seeds[i], loc.typical));
    return first.concat(...await Promise.all(ranges));
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()));
  }
}

export function pack(frames, pixels, root, name, loc = locateGrid(frames), fitted, refineInk) {
  const w = frames[0].width,
    h = frames[0].height;
  assert(loc.typical > 15 && Number.isFinite(loc.typical), 'Cube too small to fit the 4x4 grid');
  const base = path.join(root, name),
    hash = createHash('sha256');
  const fd = fs.openSync(base + '.part', 'w');
  const push = (bytes) => {
    fs.writeFileSync(fd, bytes);
    hash.update(bytes);
  };
  const emit = (...values) => {
    assert(values.every(Number.isFinite));
    push(Buffer.from(Float32Array.from(values).buffer));
  };
  try {
    emit(frames.length, w, h, loc.typical);
    for (const [i, f] of frames.entries()) {
      assert(f.width === w && f.height === h && f.ink.length === w * h && f.light.length === w * h);
      const seed = loc.seeds[i],
        spot = loc.spots[i];
      const poses = [
        ...(fitted?.[i] ?? fitGrid(f, 4, spot, seed, loc.typical)),
        seed?.pose,
        seed?.refined,
        ...f.candidates.flatMap((c) => [c.pose, c.refined]),
        ...(i >= frames.length - 38 ? locateFinishedCubes(f, 4, loc.typical).map((c) => c.pose) : []),
      ].filter((s) => s && (s.scale * 3) / loc.typical > 0.54 && (s.scale * 3) / loc.typical < 1.88);
      emit(
        f.time,
        spot.x,
        spot.y,
        spot.size,
        seed?.x ?? spot.x,
        seed?.y ?? spot.y,
        seed?.size ?? spot.size,
        poses.length,
      );
      for (const p of poses) emit(p.x, p.y, p.scale, p.perspective, ...p.right, ...p.up, ...p.toward);
      // Refine sticker probabilities only after estimating pose, so a new
      // color model cannot change the geometry it is being evaluated on.
      if (refineInk) refineInk(f.ink, i);
      push(Buffer.from(f.ink));
      push(Buffer.from(f.light));
    }
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(base + '.part', base + '.bin');
  const head = serialize(frames.slice(0, 126));
  fs.writeFileSync(base + '.head', head);
  const result = {
    pixels,
    frames: frames.length,
    w,
    h,
    typical: loc.typical,
    hash: hash.digest('hex'),
    head: sha(head),
  };
  write(base + '.json', result);
  return result;
}
export function opening(root, name, info) {
  const bytes = fs.readFileSync(path.join(root, name + '.head'));
  assert.equal(sha(bytes), info.head);
  return deserialize(bytes);
}
function previous(root, name) {
  const base = path.join(root, name);
  if (!fs.existsSync(base + '.json')) return;
  const info = read(base + '.json');
  assert.equal(sha(fs.readFileSync(base + '.bin')), info.hash, 'Corrupt frame cache');
  return info;
}
// Validate the fixed 25 Hz assumption cheaply from packet timestamps. Decoding
// the entire movie twice for every short selection dominates a multi-solve video.
function clipInfo(video, start, end, kept) {
  const probe = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=width,height,time_base:packet=pts',
        '-of',
        'json',
        video,
      ],
      { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
    ),
  );
  const { width, height, time_base } = probe.streams[0];
  const [num, den] = time_base.split('/').map(Number),
    tick = num / den;
  let pts = probe.packets.map((p) => +p.pts).sort((a, b) => a - b);
  if (kept) {
    // A re-timed AVC stream can have hidden keyframe preroll and reference
    // pictures past the end of the solve. The selected span must be exact.
    pts = pts.filter((t) => t >= 0 && t * tick < end - 1e-7);
    assert(start === 0 && pts.length === kept, 'Wrong camera picture count');
  }
  if (
    !Number.isFinite(tick) ||
    tick <= 0 ||
    !pts.length ||
    pts.some((t, i) => !Number.isFinite(t) || Math.abs(t * tick - i / 25) > 0.0001)
  )
    throw new Error('Expected constant 25 fps starting at time zero');
  const first = Math.max(0, Math.ceil(start * 25 - 1e-7)),
    last = Math.min(pts.length, Math.ceil(end * 25 - 1e-7));
  return { first, last, tick, display: [width, height] };
}
async function overview(video, root, selection) {
  const {
    display: [w, h],
    first,
    last,
    crop,
    tick,
  } = selection;
  const area = cropPixels(crop, w, h) ?? { x: 0, y: 0, width: w, height: h };
  const scale = Math.min(1, 384 / Math.max(area.width, area.height));
  const width = Math.max(1, Math.round(area.width * scale)),
    height = Math.max(1, Math.round(area.height * scale));
  const filters = [
    'crop=' + [area.width, area.height, area.x, area.y].join(':') + ':exact=1',
    'scale=' + width + ':' + height + ':flags=bilinear',
    'format=rgba',
  ];
  const child = spawn(
    'ffmpeg',
    [
      '-nostdin',
      '-v',
      'error',
      '-xerror',
      '-threads',
      '2',
      '-filter_threads',
      '1',
      '-ss',
      String(first / 25),
      '-i',
      video,
      '-map',
      '0:v:0',
      '-an',
      '-sn',
      '-dn',
      '-vf',
      filters.join(','),
      '-frames:v',
      String(last - first),
      '-fps_mode',
      'passthrough',
      '-c:v',
      'rawvideo',
      '-threads',
      '1',
      '-pix_fmt',
      'rgba',
      '-f',
      'rawvideo',
      'pipe:1',
    ],
    { stdio: ['ignore', 'pipe', 'inherit'] },
  );
  let failure;
  child.on('error', (error) => {
    failure = error;
  });
  const closed = new Promise((resolve) => child.once('close', resolve));
  const pixels = createHash('sha256'),
    frames = [];
  const bytes = Buffer.alloc(4 * width * height),
    pts = Buffer.alloc(8);
  const data = new Uint8ClampedArray(bytes.buffer, bytes.byteOffset, bytes.length);
  let offset = 0;
  try {
    for await (const chunk of child.stdout) {
      for (let i = 0; i < chunk.length; ) {
        const take = Math.min(bytes.length - offset, chunk.length - i);
        chunk.copy(bytes, offset, i, i + take);
        i += take;
        offset += take;
        if (offset === bytes.length) {
          const time = Math.round((first + frames.length) / 25 / tick) * tick;
          pts.writeDoubleLE(time);
          pixels.update(pts).update(bytes);
          frames.push(gridFrame({ time, width, height, data }, 384, undefined, 4));
          offset = 0;
        }
      }
    }
    if ((await closed) !== 0 || offset !== 0 || frames.length !== last - first)
      throw failure ?? new Error('Incomplete context video');
  } finally {
    if (child.exitCode === null) child.kill();
  }
  return pack(frames, pixels.digest('hex'), root, 'context');
}
export async function detail(root, threads = 1, refineInk) {
  const { a, z, fps, size, sha256 } = read(path.join(root, 'boxes.json'));
  const name = path.join(root, 'follow.rgba'),
    raw = fs.readFileSync(name);
  assert.equal(sha(raw), sha256);
  const stride = size * size * 4;
  assert.equal(raw.length, (z - a) * stride);
  const frames = [];
  for (let i = 0; i < z - a; i++) {
    const data = new Uint8ClampedArray(raw.buffer, raw.byteOffset + i * stride, stride);
    frames.push(gridFrame({ time: (a + i) / fps, width: size, height: size, data }, 384, undefined, 4));
  }
  const loc = locateGrid(frames);
  const fitted = await gridBatch(frames, loc, threads);
  const result = pack(frames, sha256, root, 'follow', loc, fitted, refineInk?.(raw, size));
  fs.unlinkSync(name);
  return result;
}
export async function observe({ video, start, end, frameTimes, root, python, log, threads = 3 }) {
  const file = path.join(root, 'selection.json');
  if (!fs.existsSync(file)) {
    log('survey');
    const info = clipInfo(video, start, end, frameTimes?.length);
    const pilot = await survey(video, start, end);
    assert(
      info.last - info.first === pilot.frames && pilot.frames >= 75 && pilot.frames <= 2400,
      'Expected 75–2400 normalized frames with matching timestamps',
    );
    write(file, { ...pilot, start, end, ...info });
  }
  const selection = read(file);
  fs.writeFileSync(path.join(root, 'shape.txt'), geometry());
  const contextCache = previous(root, 'context');
  let follow = previous(root, 'follow');
  const pythonTask = (phase) =>
    promisify(execFile)(python, ['-B', path.join(source, 'follow.py'), video, root, phase, String(threads)]);
  log('context');
  // Whole-frame and region detections depend only on source pixels. Run
  // alongside the JS grid pass. Wait for both even on a decoding failure.
  const tasks = await Promise.allSettled([
    contextCache ?? overview(video, root, selection),
    follow || fs.existsSync(path.join(root, 'positions.json')) ? null : pythonTask('locate'),
  ]);
  for (const task of tasks) if (task.status === 'rejected') throw task.reason;
  const context = tasks[0].value;
  if (!follow) {
    log('track');
    await pythonTask('follow');
    log('close-up');
    follow = await detail(root, threads);
  }
  assert.equal(context.frames, follow.frames);
  return { selection, context, follow, boxes: read(path.join(root, 'boxes.json')).boxes };
}

// The interval selected for the timer often starts with an almost completely
// occluded puzzle. Sample the preceding inspection from the same recording,
// without letting the inspection itself contribute any solve turns.
export function observeInspection(video, root, start, [w, h]) {
  const rate = 12;
  const n = Math.min(96, Math.floor((start - .12) * rate));
  if (n < 38) return;
  const from = start - .12 - n / rate;
  const scale = Math.min(1, 384 / Math.max(w, h));
  const width = Math.round(w * scale), height = Math.round(h * scale);
  const stride = width * height * 4;
  const cache = previous(root, 'inspection');
  if (cache) return { ...cache, from, rate };
  const raw = execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-xerror', '-threads', '2', '-filter_threads', '1',
    '-ss', String(from), '-i', video, '-map', '0:v:0', '-an', '-sn', '-dn',
    '-vf', 'fps=' + rate + ':start_time=0,scale=' + width + ':' + height + ':flags=bilinear,format=rgba',
    '-frames:v', String(n), '-c:v', 'rawvideo', '-threads', '1', '-f', 'rawvideo', 'pipe:1',
  ], { maxBuffer: (n + 1) * stride });
  if (raw.length !== stride * n) return;
  const frames = Array.from({length:n}, (_,i) => {
    const data = new Uint8ClampedArray(raw.buffer, raw.byteOffset + i * stride, stride);
    return gridFrame({time: from + i/rate, width, height, data},384,undefined,4);
  });
  try {
    return { ...pack(frames, sha(raw), root, 'inspection'), from, rate };
  } catch (e) {
    if (!e.message.includes('Cube too small to fit')) throw e;
  }
}
