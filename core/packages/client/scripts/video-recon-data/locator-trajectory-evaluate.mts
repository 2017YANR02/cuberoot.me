/** Paired CPU trajectory audit. The only inputs to inference are RGB and
 * the event order. Scoring cameras, stage labels and true frame IDs remain
 * outside the offline browser. Base code is read from a frozen snapshot.
 * In core/ run node --import tsx packages/client/scripts/video-recon-data/
 * locator-trajectory-evaluate.mts --job DIR --name NAME
 * --set development|synthetic|recheck [--search] [--uniform] [--debug]
 * Place a pristine copy of grid-trajectory.ts in DIR/source/trajectory-base.
 * By default replace the nearest nominal time with the labeled sample.
 * Use --uniform for 30 Hz search without any reference-dependent timing. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';
import { chromium, webkit } from '@playwright/test';
import { dataRoot } from './color-data.mts';
import { fitLandmarks, trainingReferences, type MarkedFrame } from './locator-landmarks.mts';
import { compile } from './motion.mts';
import { buildRenderer, type Camera } from './fast-raster.mts';
import { puzzleGeometry } from '../../lib/video-recon/multi/puzzles';
import { movie, requireMonitor, reference } from './locator-views.mts';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';
import { nearestCubePose } from '../../lib/video-recon/multi/locator-orientation';
import { dot, project, type CameraPose } from '../../lib/video-recon/multi/projection';
import type { gridFrame, GridFrame, locateGrid } from '../../lib/video-recon/multi/grid-observation';
import type { gridTrajectory } from '../../lib/video-recon/multi/grid-trajectory';
import type { gridSearch } from '../../lib/video-recon/multi/grid-search';
import type { gridSupport, gridTerminal, reliableGridRange } from '../../lib/video-recon/multi/grid-verify';
import type { gridAgreement, observeGrid, reduced } from '../../lib/video-recon/multi/grid-readout';
import type { cubeGeometry } from '../../lib/video-recon/multi/cube-geometry';
import type { locateFinishedCubes } from '../../lib/video-recon/multi/locator-finish';

const { values } = parseArgs({
  options: {
    job: { type: 'string', default: 'recon-locator' }, name: { type: 'string' }, browser: { type: 'string', default: 'chromium' },
    set: { type: 'string', default: 'development' }, child: { type: 'boolean' }, debug: { type: 'boolean' },
    uniform: { type: 'boolean' }, search: { type: 'boolean' },
  }
});
const job = resolve(dataRoot, values.job);
if (!job.startsWith(dataRoot + '/') || !values.name || !['chromium', 'webkit'].includes(values.browser) ||
  !['development', 'synthetic', 'recheck'].includes(values.set)) throw new Error('Check arguments');
const out = runDirectory(join(job, 'runs'), values.name), report = join(out, 'score.json');
const lib = resolve(import.meta.dirname, '../../lib/video-recon/multi');
const file = join(lib, 'grid-trajectory.ts');
const baseline = join(job, 'source/trajectory-base/grid-trajectory.ts');
const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const scaled = (p: CameraPose, f: number) => ({ ...p, x: p.x * f, y: p.y * f, scale: p.scale * f });

type Label = { frame: number; stage: string; camera?: CameraPose; box?: { x: number; y: number; size: number } };
type Take = { id: string; order: number; fps: number; side: number; images: Iterable<{ rgb: Buffer; label: Label }> };
type Mark = {
  file: string; order: number; samples: [number, number, number, number][]; windows: [string, number, number][];
  corners: Record<number, ([number, number] | null)[]>
};
/** Independent simulator triangles. The active cube moves as it is released
 * near an unrelated solved cube, which can remain visible for the whole
 * segment, appear late, or be replaced by a sign. No solved active state
 * is ever rendered for the negative sequences. */
function* synthetic(): Generator<Take> {
  const side = 320, fps = 30, focal = 611;
  const identity = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  for (const id of ['444', '555', '666', '777'] as const) {
    const order = Number(id[0]), puzzle = puzzleGeometry(id);
    const motion = compile(id, 715032 + order, "R U' F2 D' L U R' B");
    const config = (angle: number, elevation: number, length: number): Camera => {
      const dist = 3 * focal / length;
      return {
        center: [0, 0, 0], eye: [Math.sin(angle) * Math.cos(elevation) * dist, Math.sin(elevation) * dist,
        Math.cos(angle) * Math.cos(elevation) * dist], up: [0, 1, 0], focal, masking: 0, phase: 1.8, gain: [1.03, 1, .94]
      };
    };
    const twin = config(-.49, .42, 63);
    const second = buildRenderer(motion, side, twin)(motion.steps.length, 0, twin, 0).frame;
    for (const variant of ['sign', 'twin', 'inactive', 'late']) {
      const positive = variant === 'sign' || variant === 'twin';
      const flip = (order % 2 ? 1 : -1) * (variant === 'sign' || variant === 'inactive' ? 1 : -1);
      const render = buildRenderer(motion, side, twin);
      function* images() {
        for (let frame = 0; frame < 36; frame++) {
          const t = Math.min(1, Math.max(0, (frame - 22) / 6));
          const angle = .43 + .09 * Math.sin(.34 * Math.min(28, frame)) - .58 * t;
          const elevation = .53 - .29 * t;
          const cx = flip * Math.round(39 + 12 * Math.cos(.24 * Math.min(28, frame)));
          const cy = Math.round(-28 + 79 * t);
          const pose = config(angle, elevation, order % 2 ? 68 : 74);
          const step = Math.min(motion.steps.length - (positive ? 0 : 4), frame / 3);
          const { frame: src, view } = render(Math.floor(step), step % 1, pose, frame / fps);
          const rgb = Buffer.alloc(src.length, 55);
          for (let y = Math.max(-cy, 0); y < Math.min(side, side - cy); y++) {
            const x = Math.max(-cx, 0), end = Math.min(side, side - cx);
            src.copy(rgb, 3 * ((y + cy) * side + cx + x), 3 * (y * side + x), 3 * (y * side + end));
          }
          if (variant !== 'late' || frame >= 23) {
            const ax = side / 2 - 101 * flip, ay = 219;
            for (let y = -53; y < 53; y++) for (let x = -54; x < 54; x++) {
              const offset = 3 * ((ay + y) * side + ax + x);
              if (variant === 'sign') rgb.set(y < 0 ? [246, 55, 27] : [30, 190, 54], offset);
              else {
                const k = 3 * ((side / 2 + y) * side + side / 2 + x);
                rgb[offset] = second[k]; rgb[offset + 1] = second[k + 1]; rgb[offset + 2] = second[k + 2];
              }
            }
          }
          const axis = (k: number, f: number) => [0, 4, 8, 12].map(j => view[k + j] * f);
          const clip = [axis(0, 2 * focal / side), axis(1, 2 * focal / side), axis(2, -1), axis(2, -1)];
          const camera = scaled(reference(puzzle, clip, identity).camera, side);
          camera.x += cx; camera.y += cy;
          yield { rgb, label: { frame, camera, stage: positive && frame >= 24 ? 'finish' : 'active' } };
        }
      }
      yield { id: id + '-' + variant, side, order, fps, images: images() };
    }
  }
}

function* recordings(): Generator<Take> {
  if (values.set === 'synthetic') { yield* synthetic(); return; }
  const held = values.set === 'recheck';
  const references = new Map<string, { order: number; entries: Label[] }>();
  if (held) {
    const audit: { schema: string; clips: Mark[] } = JSON.parse(readFileSync(join(job, 'finish-recheck.json'), 'utf8'));
    if (audit.schema !== 'locator.finish.v1') throw new Error('Check manifest');
    for (const { file, order, samples, windows, corners } of audit.clips) {
      if (!/^\.\.\/real\/pose-audit\/clips\/[\w-]+\.mp4$/.test(file)) throw new Error('Check clip');
      const start = windows.find(([key]) => key === 'finish')![1];
      const entries = samples.filter(([frame]) => frame >= start).map(([frame, x, y, size]) => {
        const points: MarkedFrame['points'] = [];
        for (const [i, p] of (corners[frame] ?? []).entries()) {
          if (p) points.push([i % 4 === 1 || i % 4 === 2 ? 1.5 : -1.5, i % 4 < 2 ? 1.5 : -1.5, i < 4 ? 1.5 : -1.5, ...p]);
        }
        const camera = points.length >= 5 ? scaled(fitLandmarks({ frame, file, stage: 'finish', order, width: 480, height: 480, points }).camera, 384 / 480) : undefined;
        return { frame, stage: 'finish', camera, box: { x: 2 * x, y: 2 * y, size: 2 * size } };
      });
      references.set(resolve(job, file), { order, entries });
    }
  } else {
    for (const name of ['landmarks-extra.json', 'landmarks-release.json']) {
      const rows = trainingReferences(join(job, name)).filter(r => r.stage === 'release' || r.stage === 'finish');
      for (const [file, group] of Map.groupBy(rows, r => r.file)) {
        const entries = group.map(r => ({ frame: r.frame, stage: r.stage, camera: scaled(r.camera, 384 / r.width) }));
        references.set(file, { order: group[0].order, entries });
      }
    }
  }
  for (const [file, { order, entries }] of references) {
    const meta = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
      'stream=width,height,avg_frame_rate,nb_frames', '-of', 'json', file], { encoding: 'utf8' })).streams[0];
    const [a, b] = meta.avg_frame_rate.split('/').map(Number);
    const fps = a / b, side = Number(meta.width), count = Number(meta.nb_frames);
    if (!(fps > 0 && fps <= 240) || !(count > 10 && count <= 50000) || !(side >= 384 && side <= 1024 && side === meta.height)) throw new Error('Check video');
    // Anchor the same timestamps as the original labels by replacing the
    // nearest nominal 30 Hz time. The trajectory sees no labels.
    const times = Array.from({ length: Math.min(126, 1 + Math.floor((count - 1) * 30 / fps)) }, (_, i) => count - 1 - Math.round(i * fps / 30)).reverse();
    if (!values.uniform) for (const item of entries) {
      const closest = times.reduce((p, v) => Math.abs(p - item.frame) < Math.abs(v - item.frame) ? p : v);
      if (Math.abs(closest - item.frame) > fps / 27) throw new Error('Out of sampling range');
      times[times.indexOf(closest)] = item.frame;
    }
    function* images(schedule = times, marks = entries) {
      const per = Math.floor((32 << 20) / (side * side * 3));
      for (let i = 0; i < schedule.length; i += per) yield* movie(file, schedule.slice(i, i + per).map(frame => ({
        frame, target: marks.find(e => e.frame === frame) ?? { frame, stage: 'other' }
      })), side);
    }
    yield { id: basename(file), order, fps, side, images: images() };
    if (held) {
      const opening = Array.from({ length: 45 }, (_, i) => Math.round(i * fps / 30));
      yield { id: basename(file) + '-opening', order, fps, side, images: images(opening, []) };
    }
  }
}

function angle(a: CameraPose, b: CameraPose) {
  const p = nearestCubePose(a, b);
  return Math.acos(Math.max(-1, Math.min(1, (dot(p.up, b.up) + dot(p.toward, b.toward) + dot(p.right, b.right) - 1) / 2))) * 180 / Math.PI;
}
interface Api {
  frame: typeof gridFrame; fit: typeof gridTrajectory; base: typeof gridTrajectory; solved: typeof reduced;
  read: typeof observeGrid; terminal: typeof gridTerminal; agreement: typeof gridAgreement;
  puzzle: typeof cubeGeometry; locate: typeof locateGrid; finish: typeof locateFinishedCubes;
  search: typeof gridSearch; support: typeof gridSupport; range: typeof reliableGridRange;
  frames: GridFrame[];
}
async function evaluate() {
  const original = readFileSync(baseline, 'utf8'), candidate = readFileSync(file, 'utf8');
  const finish = digest(readFileSync(join(lib, 'locator-finish.ts'), 'utf8'));
  const bundle = await build({
    stdin: {
      contents: [
        "export {gridFrame as frame,locateGrid as locate} from './grid-observation'",
        "export {gridTrajectory as fit} from 'candidate'",
        "export {gridTrajectory as base} from 'original'",
        "export {gridTerminal as terminal, gridSupport as support, reliableGridRange as range} from './grid-verify'",
        "export {gridSearch as search} from './grid-search'",
        "export {observeGrid as read,gridAgreement as agreement,reduced as solved} from './grid-readout'",
        "export {cubeGeometry as puzzle} from './cube-geometry'",
        "export {locateFinishedCubes as finish} from './locator-finish'",
      ].join('\n'), resolveDir: lib, loader: 'ts',
    }, plugins: [{
      name: 'paired', setup(ctx) {
        ctx.onResolve({ filter: /^(candidate|original)$/ }, args => ({ path: args.path, namespace: 'pair' }));
        ctx.onLoad({ filter: /.*/, namespace: 'pair' }, args => ({
          resolveDir: lib, loader: 'ts', contents: args.path === 'original' ? original : candidate
        }));
      }
    }], bundle: true, platform: 'browser', format: 'iife', globalName: 'grid', write: false
  });
  writeFileSync(join(out, 'grid-trajectory.ts'), candidate);
  const browser = await (values.browser === 'chromium' ? chromium : webkit).launch({ headless: true });
  const records = [];
  try {
    const page = await browser.newPage({ offline: true });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    for (const { id, fps, side, order, images } of recordings()) {
      const labels: Label[] = [];
      await page.evaluate(() => { (window as unknown as { grid: Api }).grid.frames = []; });
      for (const { rgb, label } of images) {
        labels.push(label);
        await page.evaluate(({ pixels, time, order, side }) => {
          const g = (window as unknown as { grid: Api }).grid;
          const raw = atob(pixels), data = new Uint8ClampedArray(side * side * 4);
          for (let i = 0; i < side * side; i++) {
            data[4 * i] = raw.charCodeAt(3 * i); data[4 * i + 1] = raw.charCodeAt(3 * i + 1); data[4 * i + 2] = raw.charCodeAt(3 * i + 2); data[4 * i + 3] = 255;
          }
          g.frames.push(g.frame({ time, width: side, height: side, data }, 384, undefined, order));
        }, { pixels: rgb.toString('base64'), time: label.frame / fps, order, side });
      }
      const pair = await page.evaluate(({ debug, order, search }) => {
        const g = (window as unknown as { grid: Api }).grid;
        const { typical, spots, seeds } = g.locate(g.frames);
        const trace = debug ? g.frames.map((f, i) => ({ spot: spots[i], seed: seeds[i], extras: g.finish(f, order) })) : [];
        const trials = [g.base, g.fit].map(method => {
          const start = performance.now();
          const track = method(g.frames, order, () => { }) ?? [];
          const ms = performance.now() - start;
          const rows = g.read(g.puzzle(order), track);
          const terminal = g.terminal(rows);
          const result = rows.map(r => ({
            pose: r.pose, score: r.fit, center: .5 + r.centerScore / Math.max(.01, r.mass), ...g.agreement(r, g.solved.solved),
          }));
          let verification;
          if (search && terminal) {
            const began = performance.now();
            const primary = g.search(rows, terminal.anchor, () => { });
            const support = g.support(rows, primary.layers[0][0]);
            const alternate = g.search(rows, terminal.anchor, () => { }, { width: 48, penalty: 1.75, prior: 0 });
            const second = g.support(rows, alternate.layers[0][0]);
            const range = g.range(rows, support, second);
            verification = {
              ms: performance.now() - began, range, raw: support.steps.map(step => step.token),
              accepted: range ? support.steps.slice(range.first).map(step => step.token) : [],
            };
          }
          return { terminal, ms, result, verification };
        });
        return { typical, trace, trials };
      }, { order, debug: values.debug, search: values.search });
      const trials = pair.trials.map(({ result, terminal, ms, verification }) => {
        const rows = result.map((r, i) => {
          const label = labels[i], { camera, box } = label;
          const p = r.pose;
          const error = camera ? Math.hypot(p.x - camera.x, p.y - camera.y) / (3 * camera.scale) : undefined;
          const degrees = camera ? angle(p, camera) : undefined;
          const distance = box ? Math.hypot(p.x - box.x, p.y - box.y) / box.size : undefined;
          let ratio: number | undefined;
          if (box) {
            const points: number[][] = [];
            for (const x of [-1.5, 1.5]) for (const y of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) {
              points.push(project(p, [x, y, z]));
            }
            const axis = (i: number) => points.map(point => point[i]);
            ratio = Math.max(...[0, 1].map(k => Math.max(...axis(k)) - Math.min(...axis(k)))) / box.size;
          }
          return { ...r, ...label, error, degrees, distance, ratio };
        });
        const measured = rows.filter(r => r.camera);
        const precise = measured.filter(r => r.error! < .04 && r.degrees! < 4).length;
        const near = measured.filter(r => r.error! < .08 && r.degrees! < 10).length;
        const stats = { anchor: terminal?.anchor, score: terminal?.confidence, ms, n: measured.length, near, precise };
        return { stats, rows, terminal, verification };
      });
      records.push({ id, order, side, fps, labels, typical: pair.typical, trace: pair.trace, trials });
      console.log(id, side, order, labels.length, pair.typical, JSON.stringify(trials.map(r => r.stats)));
    }
  } finally { await browser.close() }
  writeFileSync(report, JSON.stringify({
    set: values.set, uniform: !!values.uniform, search: !!values.search, browser: values.browser, version: browser.version(),
    original: digest(original), candidate: digest(candidate), finish, records
  }));
}
if (values.child) { requireMonitor(job); await evaluate() }
else await runLocal(job, out, [{
  name: 'trajectory', binary: process.execPath, args: [
    '--import', import.meta.resolve('tsx'), import.meta.filename, ...process.argv.slice(2), '--child',
  ], expected: report
}]);
