/** Monitored component check from core/
 * node --import tsx packages/client/scripts/video-recon-data/last-layer-check.mts \
 *   --name trial --group YYYYMMDD --order 5 --simulate T --controls
 * Replace --simulate T with --movie FILE or --chromium RGBA_DIRECTORY.
 * Do not supply labels. The real-video path reads only the selected pixels. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { cubeGeometry } from '../../lib/video-recon/multi/cube-geometry.ts';
import { orientGridResult } from '../../lib/video-recon/multi/grid-grip.ts';
import { gridFrame, type GridFrame } from '../../lib/video-recon/multi/grid-observation.ts';
import { observeGrid, type GridEvidence } from '../../lib/video-recon/multi/grid-readout.ts';
import { gridTrajectory } from '../../lib/video-recon/multi/grid-trajectory.ts';
import { readLastLayerRows } from '../../lib/video-recon/multi/last-layer.ts';
import catalog from '../../lib/video-recon/multi/last-layer-catalog.generated.json' with { type: 'json' };
import type { MultiResult } from '../../lib/video-recon/multi/types.ts';
import { decodeClip, probeClip } from './benchmark-multi-pixels.mts';
import { renderLayer, layerControls } from './last-layer-sim.mts';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';

const { values: args } = parseArgs({ options: {
  name: { type: 'string' }, group: { type: 'string' }, order: { type: 'string' },
  movie: { type: 'string' }, chromium: { type: 'string' }, simulate: { type: 'string' },
  seed: { type: 'string', default: '613' }, controls: { type: 'boolean' }, worker: { type: 'boolean' },
} });
if (!args.name || !/^\d{8}$/.test(args.group ?? '') || !/^[4-7]$/.test(args.order ?? '') ||
    [args.chromium, args.movie, args.simulate].filter(Boolean).length !== 1) {
  throw new Error('Supply --name, --group, --order and exactly one source');
}
const order = Number(args.order), puzzle = cubeGeometry(order), seed = Number(args.seed);
if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError('Invalid seed');
const root = resolve(import.meta.dirname, '../../../../..');
const job = resolve(root, '.local-data/recon-multievent', args.group!, 'last-layer');
const out = runDirectory(join(job, 'runs'), args.name);
const file = join(out, 'report.json');
const done = () => {};
const ms = (time: number) => Math.round(performance.now() - time);
const tokens = (r?: MultiResult) => r?.moves.map(m => m.token) ?? [];
const classify = (rows: GridEvidence[], text = '') => {
  const r = readLastLayerRows(rows, puzzle, text, done, true);
  return r && orientGridResult(puzzle, r);
};
function evaluate(frames: GridFrame[]) {
  const start = performance.now();
  const track = gridTrajectory(frames, order, done);
  const rows = track ? observeGrid(puzzle, track) : [];
  const trackingMs = ms(start), search = performance.now();
  const result = classify(rows);
  return { rows, result, trackingMs, searchMs: ms(search) };
}

function ablate(rows: GridEvidence[], result: MultiResult) {
  const series = result.diagnostics!.intervals, lo = series[0].from, hi = series.at(-1)!.to;
  const length = hi - lo, mid = lo + Math.floor(length / 2);
  const observations: Record<string, string[]> = {};
  function test(name: string, select: (i: number) => number) {
    const sequence = rows.map((row, i) => {
      const sample = rows[select(i)];
      return { ...sample, frame: { ...sample.frame, time: row.frame.time } };
    });
    observations[name] = tokens(classify(sequence));
  }
  test('freeze', () => hi);
  test('reverse', i => rows.length - 1 - i);
  test('reverseActions', i => i >= lo && i <= hi ? hi + lo - i : i);
  test('swapHalves', i => i >= lo && i < hi ? lo + (i - lo + Math.floor(length / 2)) % length : i);
  test('swapEveryPair', i => i >= lo && i < hi ? i + ((i - lo) % 2 ? -1 : 1) : i);
  test('stopHalfway', i => Math.min(i, mid));
  test('skip', i => i > mid ? Math.min(i + 8, rows.length - 1) : i);
  if (mid >= 16) test('replay', i => i > mid && i < mid + 5 ? i - 16 : i);
  test('removeFinish', i => i > hi ? i - Math.floor(length * .8) : i);
  for (const size of [4, 7, 12]) {
    const left = mid - Math.floor(size / 2), right = left + size;
    if (left < size || right >= hi) continue;
    test('reverse' + size, i => i >= left && i < right ? right - 1 - (i - left) : i);
    test('freeze' + size, i => i >= left && i < right ? left - 1 : i);
    test('replay' + size, i => i >= left && i < right ? i - size : i);
    const masked = rows.map((r, i) => i < left || i >= right ? r : {
      ...r, fixed: new Float32Array(r.fixed.length), counts: new Float32Array(r.counts.length),
      frame: { ...r.frame, ink: new Uint8Array(r.frame.ink.length).fill(15) },
    });
    observations['hide' + size] = tokens(classify(masked));
  }
  return observations;
}

async function video() {
  const start = performance.now(), frames: GridFrame[] = [];
  const selected = (time: number, origin: number, duration: number) => time - origin >= duration - 4.2 - .002;
  let source;
  if (args.movie) {
    const plan = probeClip(args.movie, {});
    const { end } = plan.info, origin = plan.times[plan.selected.indexOf('main')];
    for (let i = 0; i < plan.times.length; i++) if (!selected(plan.times[i], origin, end)) plan.selected[i] = undefined;
    const { pixelsSha256 } = await decodeClip(args.movie, plan, async sample => {
      frames.push(gridFrame(sample, 384, undefined, order));
    });
    source = { decoder: 'ffmpeg', pixelsSha256, ...plan.info };
  } else {
    const dir = args.chromium!;
    const data = readFileSync(join(dir, 'frames.rgba'));
    const meta = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
    const pixelsSha256 = createHash('sha256').update(data).digest('hex');
    if (pixelsSha256 !== meta.sha256) throw new Error('Changed RGBA capture');
    for (const { time, width, height, offset, size } of meta.frames) {
      if (!selected(time, meta.decodedStart, meta.duration)) continue;
      if (width * height * 4 !== size) throw new RangeError('RGBA frame size');
      const rgba = new Uint8ClampedArray(data.buffer, data.byteOffset + offset, size);
      frames.push(gridFrame({ time, width, height, data: rgba }, 384, undefined, order));
    }
    source = { decoder: 'Chromium', browser: meta.browser, pixelsSha256, duration: meta.duration };
  }
  const decodeMs = ms(start);
  const { rows, result, trackingMs, searchMs } = evaluate(frames);
  const decoy = result && classify(rows, "R U' R' D2 Fw");
  const sameWithDecoy = result && JSON.stringify(result.moves) === JSON.stringify(decoy?.moves);
  const controls = result && args.controls ? ablate(rows, result) : undefined;
  console.log({ source, frames: frames.length, tokens: tokens(result), trackingMs, searchMs, sameWithDecoy, controls });
  return { source, frames: frames.length, decodeMs, trackingMs, searchMs, result: result ?? null, sameWithDecoy, controls };
}

function simulate() {
  const alg = catalog.find(a => a.name === args.simulate)?.variants[0];
  if (!alg) throw new Error('Unknown PLL');
  const cases = layerControls(alg.split(' '));
  const trials = [];
  for (const [name, expected] of Object.entries(cases)) {
    if (!args.controls && name !== 'clean') continue;
    const frames = Array.from(renderLayer(puzzle, expected, seed), f => gridFrame(f, 384, undefined, order));
    const { result, trackingMs, searchMs } = evaluate(frames);
    const observed = tokens(result);
    const exact = observed.join(' ') === expected.join(' ');
    const summary = { name, expected, observed, exact, frames: frames.length, trackingMs, searchMs };
    console.log(name, exact ? 'exact' : !observed.length ? 'declined' : 'inspect', observed.join(' '));
    trials.push(summary);
  }
  return { source: 'simulator triangles, RGB pixels, estimated camera', seed, name: args.simulate, trials };
}

if (args.worker) {
  const result = args.simulate ? simulate() : await video();
  writeFileSync(file, JSON.stringify({ order, ...result }, null, 2) + '\n', { flag: 'wx' });
} else {
  const argv = process.argv.slice(2);
  for (const key of ['--movie', '--chromium']) {
    const i = argv.indexOf(key);
    if (i !== -1) argv[i + 1] = resolve(argv[i + 1]);
  }
  await runLocal(job, out, [{ name: 'component', binary: process.execPath,
    args: ['--max-old-space-size=384', '--import', import.meta.resolve('tsx'), import.meta.filename, ...argv, '--worker'],
    expected: file }]);
}
