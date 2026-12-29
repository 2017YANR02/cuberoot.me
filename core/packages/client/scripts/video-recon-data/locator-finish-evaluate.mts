/** Development scenes: a solved NxN next to a saturated sign, a negative
 * with the same sign and no solved cube, and training-only calibration clips.
 * Run in core/ with node --import tsx packages/client/scripts/video-recon-data/
 * locator-finish-evaluate.mts --job DIR --name NAME [--gallery] [--sequence].
 * --recheck uses frozen test clips only. --area --edge 320 reproduces
 * the detector's FFmpeg resampling. --fit separately times the grid
 * optimiser on development frames, starting from the top proposal. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from '@playwright/test';
import { build } from 'esbuild';
import { Vector3 } from 'three';
import { dataRoot } from './color-data.mts';
import { buildRenderer, seeded, type Camera } from './fast-raster.mts';
import { compile } from './motion.mts';
import { fitLandmarks, trainingReferences, type MarkedFrame } from './locator-landmarks.mts';
import { gallery } from './locator-preview.mts';
import { geometries, movie, reference, requireMonitor } from './locator-views.mts';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';
import { nearestCubePose } from '../../lib/video-recon/multi/locator-orientation';
import { dot, type CameraPose } from '../../lib/video-recon/multi/projection';
import type { gridFrame } from '../../lib/video-recon/multi/grid-observation';
import type { locateFinishedCubes } from '../../lib/video-recon/multi/locator-finish';
import type { fitGrid } from '../../lib/video-recon/multi/grid-fit';

const { values } = parseArgs({
  options: {
    name: { type: 'string' }, job: { type: 'string', default: 'recon-locator' }, child: { type: 'boolean' },
    browser: { type: 'string', default: 'chromium' }, gallery: { type: 'boolean' }, sequence: { type: 'boolean' },
    edge: { type: 'string', default: '384' }, hint: { type: 'string', default: '0' },
    recheck: { type: 'boolean' }, fit: { type: 'boolean' }, area: { type: 'boolean' },
  }
});
const job = resolve(dataRoot, values.job), edge = Number(values.edge), expected = Number(values.hint);
if (!job.startsWith(dataRoot + '/') || !values.name || !['chromium', 'webkit'].includes(values.browser) ||
  !Number.isInteger(edge) || edge < 160 || edge > 480 || !(expected >= 0 && expected < edge)) {
  throw new Error('Check --job, --name, --browser, --edge and --hint');
}
if (values.recheck && (expected || values.fit)) throw new Error('Held-out frames receive no prior');
if (values.area && !values.recheck) throw new Error('Use --area with --recheck');
const out = runDirectory(join(job, 'runs'), values.name), report = join(out, 'score.json');
const lib = resolve(import.meta.dirname, '../../lib/video-recon/multi');
const scaled = (p: CameraPose, f: number) => ({ ...p, x: p.x * f, y: p.y * f, scale: p.scale * f });
const identity = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
type Box = { x: number; y: number; size: number };
type Label = { order: number; stage: string; id: string; camera?: CameraPose; hint: number; frame: number; box?: Box };
interface AuditClip {
  file: string; order: number; side: number;
  samples: [number, number, number, number][];
  windows: [string, number, number][];
  corners: Record<number, ([number, number] | null)[]>;
}

/** Same box annotations as the detector check, with explicit order and
 * native frame size. Batches stay under movie()'s 32 MiB decode limit. */
function* recheck() {
  const path = join(job, 'finish-recheck.json');
  const data: { schema: string; clips: AuditClip[] } = JSON.parse(readFileSync(path, 'utf8'));
  if (data.schema !== 'locator.finish.v1') throw new Error('Check audit manifest');
  for (const { file, order, side: native, samples, windows, corners } of data.clips) {
    const side = values.area ? edge : native;
    if (!/^\.\.\/real\/pose-audit\/clips\/[\w-]+\.mp4$/.test(file) ||
      ![4, 5, 6, 7].includes(order) || !Number.isInteger(side) || side < 160 || side > 1024) {
      throw new Error('Invalid audit source');
    }
    const terminal = windows.find(([name]) => name === 'finish');
    if (!terminal) throw new Error('Missing finish window');
    const [, start, length] = terminal;
    const frames = values.sequence ? Array.from({ length }, (_, i) => start + i) : samples.map(([f]) => f);
    yield* movie(resolve(job, file), frames.map(frame => {
      const measured = samples.find(([f]) => frame === f);
      const box = measured && { x: measured[1] * side / 192, y: measured[2] * side / 192, size: measured[3] * side / 192 };
      const stage = frame >= start && frame < start + length ? 'finish' : box?.size ? 'unsolved' : 'blocked';
      const points: MarkedFrame['points'] = [];
      for (const [i, p] of (corners[frame] ?? []).entries()) {
        if (p) points.push([i % 4 === 1 || i % 4 === 2 ? 1.5 : -1.5, i % 4 < 2 ? 1.5 : -1.5, i < 4 ? 1.5 : -1.5, ...p]);
      }
      const camera = points.length >= 5 ? scaled(
        fitLandmarks({ frame, file, stage, order, width: 480, height: 480, points }).camera, side / 480) : undefined;
      return { frame, target: { id: basename(file), order, camera, hint: 0, stage, box } };
    }), side);
  }
}

function* samples(): Generator<{ side: number; rgb: Buffer; label: Label }> {
  if (values.recheck) { yield* recheck(); return; }
  const side = 320, normal = seeded(581296), small = seeded(731407);
  for (const puzzle of geometries().filter(p => /^[4-7]{3}$/.test(p.id))) {
    const order = Number(puzzle.id[0]);
    const motion = compile(puzzle.id, 696125 + order);
    const render = buildRenderer(motion, side, { phase: 0, eye: [], center: [], up: [], gain: [], focal: 0, masking: 0 });
    for (let frame = 0; frame < 48; frame++) {
      const random = frame < 32 ? normal : small;
      const azimuth = random() * 2 * Math.PI, elevation = .095 + random() * 1.29;
      const toward = new Vector3(Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation), Math.cos(elevation) * Math.cos(azimuth));
      const right = new Vector3(Math.cos(azimuth), 0, -Math.sin(azimuth)).applyAxisAngle(toward, random() - .5);
      const up = toward.clone().cross(right);
      const length = (frame < 32 ? [38, 62, 96, 118] : [21, 25, 29, 33])[frame % 4];
      const focal = 440 + 320 * random(), distance = focal * 3 / length;
      const cx = 45, cy = Math.round((random() - .5) * 48);
      const params: Camera = {
        center: [0, 0, 0], eye: toward.multiplyScalar(distance).toArray(), up: up.toArray(),
        focal, masking: 0, phase: 0, gain: [.92 + .16 * random(), 1, .91 + .18 * random()],
      };
      const negative = frame < 8;
      const { frame: source, view } = render(negative ? 0 : motion.steps.length, 0, params, 0);
      // Shift the sensor window to preserve the reference camera model.
      const rgb = Buffer.alloc(source.length, 57);
      for (let y = Math.max(-cy, 0); y < Math.min(side, side - cy); y++) {
        source.copy(rgb, 3 * ((y + cy) * side + cx), 3 * y * side, 3 * ((y + 1) * side - cx));
      }
      const axis = (k: number, f: number) => [0, 4, 8, 12].map(j => view[k + j] * f);
      const clip = [axis(0, 2 * focal / side), axis(1, 2 * focal / side), axis(2, -1), axis(2, -1)];
      const camera = scaled(reference(puzzle, clip, identity).camera, side);
      camera.x += cx; camera.y += cy;
      // A flat logo, deliberately sized like a plausible two-face cube.
      for (let y = 36; y < 103; y++) for (let x = 6; x < 97; x++) {
        rgb.set(x < 53 ? [240, 32, 25] : [28, 187, 65], (y * side + x) * 3);
      }
      yield {
        side, rgb, label: {
          id: puzzle.id, frame, order, camera, hint: frame % 3 ? length * (.87 + random() * .26) : 0,
          stage: negative ? 'mixed' : frame < 32 ? 'solved' : 'small'
        }
      };
    }
  }
  for (const path of ['landmarks-extra.json', 'landmarks.json', 'landmarks-release.json']) {
    const frames = trainingReferences(join(job, path));
    for (const [file, rows] of Map.groupBy(frames, l => l.file)) {
      const size = rows[0].width;
      yield* movie(file, rows.sort((a, b) => a.frame - b.frame).map(({ frame, order, camera, stage }) => ({
        frame, target: {
          order, camera, id: basename(file), hint: expected,
          stage: ['release', 'finish'].includes(stage) ? 'desk' : 'other'
        },
      })), size);
      // These frames have no independent pose labels. Compare their
      // proposals to the first stationary annotation only as a drift test.
      const first = rows.find(r => r.stage === 'finish');
      if (first && values.sequence) {
        const target = { order: first.order, camera: first.camera, id: basename(file), hint: expected, stage: 'drift' };
        yield* movie(file, Array.from({ length: 15 }, (_, i) => ({ frame: first.frame + i + 1, target })), size);
      }
    }
  }
}

function angle(a: CameraPose, b: CameraPose) {
  const trace = dot(a.right, b.right) + dot(a.up, b.up) + dot(a.toward, b.toward);
  return Math.acos(Math.max(-1, Math.min(1, (trace - 1) / 2))) * 180 / Math.PI;
}
type Result = Label & {
  angle?: number; colorAngle?: number; error?: number; scale?: number; ms: number; confidence?: number;
  count: number; distance?: number; ratio?: number; pose?: CameraPose;
};
async function evaluate() {
  const bundle = await build({
    stdin: {
      resolveDir: lib, loader: 'ts', contents:
        'export {locateFinishedCubes} from "./locator-finish";export {gridFrame} from "./grid-observation";' +
        (values.fit ? 'export {fitGrid} from "./grid-fit";' : '')
    },
    write: false, bundle: true, minify: true, format: 'iife', globalName: 'cube'
  });
  const browser = await (values.browser === 'webkit' ? webkit : chromium).launch({ headless: true });
  const results: Result[] = [];
  try {
    const page = await browser.newPage({ offline: true });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const preview = values.gallery ? gallery(page, out, true) : undefined;
    for (const { rgb, label, side } of samples()) {
      const { order, hint, camera, id, frame } = label;
      const { choices, ms } = await page.evaluate(({ pixels, side, order, hint, edge, fit }) => {
        const cube = (window as unknown as {
          cube: {
            gridFrame: typeof gridFrame; locateFinishedCubes: typeof locateFinishedCubes; fitGrid: typeof fitGrid;
          }
        }).cube;
        const data = new Uint8ClampedArray(side * side * 4), raw = atob(pixels);
        for (let i = 0; i < side * side; i++) {
          data[4 * i] = raw.charCodeAt(3 * i); data[4 * i + 1] = raw.charCodeAt(3 * i + 1); data[4 * i + 2] = raw.charCodeAt(3 * i + 2); data[4 * i + 3] = 255;
        }
        const image = cube.gridFrame({ data, time: 0, width: side, height: side }, edge, []);
        const start = performance.now();
        const choices = cube.locateFinishedCubes(image, order, hint);
        if (fit && choices.length) {
          const first = choices[0];
          const spot = { ...first, score: first.confidence };
          const [best] = cube.fitGrid(image, order, spot, first, 3 * first.pose.scale);
          if (best) first.pose = { ...best, confidence: first.confidence };
        }
        const ms = performance.now() - start, scale = side / image.width;
        for (const c of choices) {
          c.x *= scale; c.y *= scale; c.size *= scale;
          if (c.pose) { c.pose.x *= scale; c.pose.y *= scale; c.pose.scale *= scale; }
        }
        return { choices, ms };
      }, { pixels: rgb.toString('base64'), order, hint, side, edge: side === 320 ? side : edge, fit: !!values.fit });
      const p = choices[0]?.pose;
      const row: Result = { ...label, ms, count: choices.length, confidence: p?.confidence, pose: p };
      if (p && camera) {
        row.angle = angle(nearestCubePose(p, camera), camera);
        if (label.stage === 'solved' || label.stage === 'small') row.colorAngle = angle(p, camera);
        row.error = Math.hypot(p.x - camera.x, p.y - camera.y) / (3 * camera.scale);
        row.scale = Math.abs(p.scale / camera.scale - 1);
      }
      if (p && label.box?.size) {
        row.distance = Math.hypot(p.x - label.box.x, p.y - label.box.y) / label.box.size;
        row.ratio = choices[0].size / label.box.size;
      }
      results.push(row);
      if (preview && (!values.recheck || label.box) && (label.stage !== 'mixed' || p)) {
        const title = id.replace(/(-release)?\.mp4$/, '');
        await preview.add(rgb, side, { id: title, frame, x: .5, y: .5, size: .6 }, undefined, p, row.angle);
      }
    }
    await preview?.finish();
  } finally { await browser.close(); }
  const stats = Array.from(Map.groupBy(results, r => r.stage), ([stage, rows]) => {
    const q = (nums: number[], f = .5) => nums.sort((a, b) => a - b)[Math.floor(f * (nums.length - 1))];
    const timing = rows.slice(3).map(r => r.ms);
    return {
      stage, n: rows.length, proposed: rows.filter(r => r.count).length,
      ...(values.recheck && {
        boxes: rows.filter(r => r.box?.size).length, poses: rows.filter(r => r.camera).length,
        hits: rows.filter(r => r.distance !== undefined && r.distance < .2 && r.ratio! >= 2 / 3 && r.ratio! <= 1.5).length
      }),
      located: rows.filter(r => r.error !== undefined && r.error < .08).length,
      accurate: rows.filter(r => r.error !== undefined && r.error < .04 && r.angle! < 4).length,
      center: q(rows.flatMap(r => r.error ?? [])), angle: q(rows.flatMap(r => r.angle ?? [])), scale: q(rows.flatMap(r => r.scale ?? [])),
      p50: q(timing), p95: q(timing, .95)
    };
  });
  console.table(stats);
  const digest = createHash('sha256').update(readFileSync(join(lib, 'locator-finish.ts'))).digest('hex');
  writeFileSync(report, JSON.stringify({
    browser: values.browser, version: browser.version(), edge, expected,
    fit: !!values.fit, recheck: !!values.recheck, area: !!values.area, digest, stats, results
  }));
}

if (values.child) {
  requireMonitor(job);
  await evaluate();
} else await runLocal(job, out, [{
  name: 'score', binary: process.execPath,
  args: ['--import', import.meta.resolve('tsx'), import.meta.filename, ...process.argv.slice(2), '--child'], expected: report,
}]);
