/** Evaluate the exported CPU model on actual decoded RGB in a fresh headless
 * browser. Only pixels and dimensions reach locatePuzzle, scoring stays in Node.
 * From core/: node --import tsx packages/client/scripts/video-recon-data/locator-evaluate.mts
 * --name NAME [--weights RUN] --set validation|blender|audit|labels|controls|sweep
 * --job DIR [--browser chromium|webkit] [--labels FILE] [--pose] [--gallery].
 * --samples RUN compares to identical validation inputs. --proposals reports
 * oracle recall at three; only --rank scores secondary locations using pose.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from '@playwright/test';
import { build } from 'esbuild';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';
import { dataRoot, splitTakes, synthetic } from './color-data.mts';
import { geometries, movie, reference, requireMonitor } from './locator-views.mts';
import { gallery } from './locator-preview.mts';
import { sweeps } from './locator-sweep.mts';
import type { PuzzleLocation } from '../../lib/video-recon/multi/locator-model';
import type { CubePoseEstimate } from '../../lib/video-recon/multi/locator-pose';
import { nearestCubePose } from '../../lib/video-recon/multi/locator-orientation';
import { cross, dot, normalize, project, type CameraPose } from '../../lib/video-recon/multi/projection';
import type { Vec3 } from '../../lib/video-recon/multi/geometry';

type Landmarks = ([number,number] | null)[];

const {values} = parseArgs({options: {
  name: {type:'string'}, job: {type:'string', default:'recon-locator'},
  weights: {type:'string'}, browser: {type:'string', default:'chromium'},
  set: {type:'string', default:'validation'}, labels: {type:'string'}, child: {type:'boolean'},
  pose: {type:'boolean'}, gallery: {type:'boolean'}, samples: {type:'string'}, proposals: {type:'boolean'},
  rank: {type:'boolean'}, skewb: {type:'boolean'}, locator: {type:'string'},
}});
const job = resolve(dataRoot, values.job);
if (!job.startsWith(dataRoot + '/') || !values.name || !['chromium', 'webkit'].includes(values.browser))
  throw new Error('Expected a unique --name, a --job under .local-data and chromium or webkit');
const output = runDirectory(join(job, 'runs'), values.name);
const train = values.weights ? runDirectory(join(job, 'runs'), values.weights) : undefined;
if (train && !existsSync(join(train, 'completed.json'))) throw new Error('Incomplete train run');
const validation = values.samples ? runDirectory(join(job, 'runs'), values.samples) : train;
if (validation && !existsSync(join(validation, 'completed.json'))) throw new Error('Incomplete validation samples');
const modelDir = resolve(import.meta.dirname, '../../lib/video-recon/multi');
const modelFile = values.pose ? 'locator-pose-weights.generated.json' : 'locator-weights.generated.json';
const weights = train ? join(train, 'export.json') : join(modelDir, modelFile);
const detectorRun = values.locator ? runDirectory(join(job, 'runs'), values.locator) : undefined;
if (detectorRun && !existsSync(join(detectorRun, 'completed.json'))) throw new Error('Incomplete locator run');
if (!values.pose && (values.locator || values.rank || values.skewb)) throw new Error('Use --pose to test a secondary head');
const detectorWeights = detectorRun ? join(detectorRun, 'export.json') : join(modelDir, 'locator-weights.generated.json');
const report = join(output, 'score.json');
type Target = {
  id: string; x: number; y: number; size: number; pitch?: number;
  camera?: CameraPose; moving?: boolean; solved?: boolean; frame?: number; unmarked?: boolean; window?: string;
  points?: Landmarks;
};
type Sample = { label: Target; side: number; rgb: Buffer };

function* samples(): Generator<Sample> {
  if (values.set === 'validation' && validation) {
    const labels: Target[] = JSON.parse(readFileSync(join(validation, 'check.json'), 'utf8'));
    const frames = readFileSync(join(validation, 'check.rgb'));
    const side = values.pose ? 64 : 112, bytes = side * side * 3;
    if (frames.length < labels.length * bytes || !!labels[0]?.camera !== !!values.pose) throw new Error('Wrong validation set');
    for (const [i, label] of labels.entries()) {
      const points = (label.camera as CameraPose & {size:number} | undefined) ?? label;
      const x = points.x / side, y = points.y / side;
      const camera = label.camera && {...label.camera, x, y, scale: label.camera.scale / side};
      yield {label: {...label, camera, x, y, size: points.size / side}, side, rgb: frames.subarray(i * bytes, (i + 1) * bytes)};
    }
  } else if (values.set === 'blender' || values.set === 'audit') {
    const puzzles = geometries();
    const training = new Set(splitTakes('train'));
    for (const name of splitTakes(values.set === 'blender' ? 'val' : 'audit')) {
      const base = join(synthetic, name);
      if (training.has(name) || !existsSync(join(base, 'complete.json'))) throw new Error('Bad split ' + name);
      const take = JSON.parse(readFileSync(join(base, 'take.json'), 'utf8'));
      if (values.pose && (values.skewb ? take.puzzle !== 'skewb' : !/^\d{3}$/.test(take.puzzle))) continue;
      const puzzle = puzzles.find(p => p.id === take.puzzle)!;
      const lines = readFileSync(join(base, 'frames.jsonl'), 'utf8').trim().split('\n');
      yield* movie(join(base, 'solve.mp4'), lines.flatMap((line, frame) => frame % (values.pose ? 2 : 4) !== 0 ? [] : [{
        frame, target: {id: name, ...reference(puzzle, take.worldToClip, JSON.parse(line).localToWorld)},
      }]));
    }
  } else if (values.set === 'labels' && values.labels && /^[\w-]+\.json$/.test(values.labels)) {
    const data = JSON.parse(readFileSync(join(job, values.labels), 'utf8'));
    if (data.schema !== 'locator.xy-size.v1') throw new Error('Bad labels');
    for (const clip of data.clips) {
      const file = resolve(job, clip.file);
      if (!file.startsWith(dataRoot + '/')) throw new Error('Use a local movie');
      if (values.pose && (values.skewb ? !/\/skewb-/.test(file) : !/\/\d{3}-/.test(file))) continue;
      const id = file.split('/').at(-1)!;
      const marks = new Map<number, number[]>(clip.samples.map(([frame, ...point]: number[]) => [frame, point]));
      // Additional consecutive frames measure raw continuity. Never interpolate
      // annotations or use them to initialize the predictor.
      const frames: [number,string?][] = clip.windows ? clip.windows.flatMap(([name, start, count]: [string,number,number]) =>
        Array.from({length:count}, (_,i) => [start + i, name])) : Array.from(marks.keys(), frame => [frame]);
      if (frames.length > 105 || frames.some(([frame],i) => frame < 0 || i && frame <= frames[i-1][0]))
        throw new Error('Use up to 105 chronological frames per clip');
      yield* movie(file, frames.map(([frame, window]) => {
        const [x, y, size] = marks.get(frame) ?? [96, 96, 192];
        return {frame, target: {id, window, points: clip.corners?.[frame], unmarked: !marks.has(frame),
          x: x / 192, y: y / 192, size: size / 192}};
      }));
    }
  } else if (values.set === 'sweep') {
    for (const {file,rows} of sweeps(output)) yield* movie(file, rows);
  } else if (values.set === 'controls') {
    let seed = 7093;
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24;
    for (const id of ['flat', 'gradient', 'noise']) for (let i = 0; i < 20; i++) {
      const side = 256, rgb = Buffer.alloc(side * side * 3);
      const color = [rnd(), rnd(), rnd()];
      for (let k = 0; k < rgb.length; k++) rgb[k] = id === 'noise' ? rnd() :
        id === 'gradient' ? color[k % 3] * k / rgb.length : color[k % 3];
      yield {side, rgb, label: { id, x: 0, y: 0, size: 0 }};
    }
  } else throw new Error('Choose a set. Validation needs --weights RUN. Labels needs --labels FILE.');
}

const quantile = (list: number[], p: number) => list.length
  ? list.sort((a, b) => a - b)[Math.floor(p * (list.length - 1))] : null;

function poseError(estimate: CubePoseEstimate, target: CameraPose, side: number, size: number) {
  const matched = nearestCubePose(estimate, target);
  const trace = dot(matched.right, target.right) + dot(matched.up, target.up) + dot(matched.toward, target.toward);
  const angle = Math.acos(Math.min(1, Math.max(-1, (trace - 1) / 2))) * 180 / Math.PI;
  let error = 0;
  for (const x of [-1.5, 1.5]) for (const y of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) {
    const p = project(matched, [x, y, z]), q = project(target, [x, y, z]);
    error += Math.hypot(p[0] / side - q[0], p[1] / side - q[1]) / size;
  }
  const pitchError = Math.abs(Math.asin(matched.toward[1]) - Math.asin(target.toward[1])) * 180 / Math.PI;
  return { angle, corners: error / 8, pitchError };
}

/** Approximate real tabletop angles from independently marked visible
 * corners. The weak-perspective approximation and 480-pixel point labels
 * have uncertainty, so report separately from the exact renderer references. */
function tablePose(points: Landmarks, estimate: CubePoseEstimate | undefined, side: number, size: number) {
  const edges = [
    [[0,1],[3,2],[4,5],[7,6]], [[3,0],[2,1],[7,4],[6,5]], [[4,0],[5,1],[6,2],[7,3]],
  ];
  function axis(coord: number): Vec3 {
    const values = edges.map(pairs => {
      const deltas = pairs.flatMap(([a,b]) => points[a] && points[b] ? [points[b][coord] - points[a][coord]] : []);
      if (!deltas.length) throw new Error('Table reference needs all three edge directions');
      return deltas.reduce((x,y) => x + y, 0) / deltas.length * (coord === 1 ? -1 : 1);
    });
    return normalize([values[0], values[1], values[2]]);
  }
  const right = axis(0), toward = normalize(cross(right, axis(1))), up = cross(toward, right);
  const pitch = (v: Vec3) => Math.asin(Math.min(1, Math.max(-1, v[1]))) * 180 / Math.PI;
  const referencePitch = pitch(toward);
  if (!estimate) return {referencePitch};
  const fitted = nearestCubePose(estimate, {right, up, toward});
  const observedPitch = pitch(fitted.toward);
  const residual = points.flatMap((p, i) => {
    if (!p) return [];
    const [x,y] = project(fitted, [i % 4 === 1 || i % 4 === 2 ? 1.5 : -1.5, i % 4 < 2 ? 1.5 : -1.5, i < 4 ? 1.5 : -1.5]);
    return [Math.hypot(x / side - p[0] / 480, y / side - p[1] / 480) / size];
  });
  return {referencePitch, observedPitch, pitchError: Math.abs(referencePitch - observedPitch),
    meanVisibleCornerError: residual.reduce((a,b) => a + b, 0) / residual.length};
}

function continuity(rows: {label: Target; estimate?: CubePoseEstimate}[]) {
  const angles: number[] = [], centers: number[] = [];
  let gap = 0, longestGap = 0;
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i-1], b = rows[i];
    if (!a || a.label.id !== b.label.id || a.label.frame! + 1 !== b.label.frame) gap = 0;
    gap = b.estimate ? 0 : gap + 1;
    longestGap = Math.max(longestGap, gap);
    if (!a?.estimate || !b.estimate || a.label.id !== b.label.id || a.label.frame! + 1 !== b.label.frame) continue;
    const p = a.estimate, q = nearestCubePose(b.estimate, p);
    const trace = dot(p.right, q.right) + dot(p.up, q.up) + dot(p.toward, q.toward);
    angles.push(Math.acos(Math.min(1, Math.max(-1, (trace - 1) / 2))) * 180 / Math.PI);
    centers.push(Math.hypot(p.x - q.x, p.y - q.y) / (1.5 * (p.scale + q.scale)));
  }
  return {
    n: rows.length, detected: rows.filter(r => r.estimate).length,
    high: rows.filter(r => (r.estimate?.confidence ?? 0) >= .7).length, longestGap,
    pairs: angles.length, jumpsAbove20: angles.filter(v => v > 20).length,
    p50Rotation: quantile(angles, .5), p90Rotation: quantile(angles, .9),
    p50CenterStep: quantile(centers, .5), p90CenterStep: quantile(centers, .9),
  };
}

async function evaluate() {
  const detector = 'export * from "./locator-model";';
  const poseEntry = 'export * from "./locator-pose";';
  const bundle = await build({
    stdin: { contents: detector + (values.pose ? poseEntry : ''), resolveDir: modelDir, loader: 'ts' },
    write: false, bundle: true, minify: true, format: 'iife', globalName: 'detector',
    plugins: [{ name: 'candidate', setup(b) {
      b.onResolve({filter: /\.generated\.json$/}, ({path}) => path === './' + modelFile ? {path: weights}
        : path === './locator-weights.generated.json' ? {path: detectorWeights} : undefined);
    }}],
  });
  const browser = await (values.browser === 'webkit' ? webkit : chromium).launch({headless:true});
  const results: {
    label: Target; location?: PuzzleLocation; side: number; ms: number;
    proposals?: PuzzleLocation[]; matchedRank?: number;
    estimate?: CubePoseEstimate; angle?: number; corners?: number; pitchError?: number;
    hit: boolean; distance: number | null; ratio: number | null;
  }[] = [];
  const table: {id:string; frame?:number; referencePitch:number; observedPitch?:number; pitchError?:number;
    meanVisibleCornerError?:number}[] = [];
  try {
    const page = await browser.newPage({offline: true});
    await page.addScriptTag({content: bundle.outputFiles[0].text});
    const preview = values.gallery ? gallery(page, output, !!values.pose) : undefined;
    for (const {rgb, side, label} of samples()) {
      const {location, proposals, estimate, ms} = await page.evaluate(({payload, n, pose, patch, multiple, rank}) => {
        const raw = atob(payload);
        const data = new Uint8ClampedArray(n * n * 4);
        for (let i = 0; i < n * n; i++) {
          for (let c = 0; c < 3; c++) data[i * 4 + c] = raw.charCodeAt(i * 3 + c);
          data[i * 4 + 3] = 255;
        }
        const target = globalThis as unknown as {detector: typeof import('../../lib/video-recon/multi/locator-model')
          & typeof import('../../lib/video-recon/multi/locator-pose')};
        const frame = {width:n, height:n, time:0, data};
        const region = patch ? {x:n/2, y:n/2, size:44, confidence:1} : undefined;
        const start = performance.now();
        const proposals = multiple && !patch ? target.detector.locatePuzzleCandidates(frame) : undefined;
        let location = region ?? (proposals ? proposals.find(p => p.confidence >= .45) : target.detector.locatePuzzle(frame));
        let estimate = pose && location ? target.detector.estimateCubePose(frame, location) : undefined;
        if (rank && proposals) {
          for (const proposal of proposals) {
            if (proposal === location) continue;
            const next = target.detector.estimateCubePose(frame, proposal);
            if (next && next.confidence * proposal.confidence > (location?.confidence ?? 0) * (estimate?.confidence ?? 0)) {
              location = proposal;
              estimate = next;
            }
          }
        }
        return { location, proposals, estimate, ms: performance.now() - start };
      }, {payload: rgb.toString('base64'), n: side, pose: !!values.pose, patch: values.pose && values.set === 'validation',
        multiple: !!values.proposals || !!values.rank, rank: !!values.rank});
      const matchedRank = proposals && label.size && !label.unmarked ? 1 + proposals.findIndex(p =>
        Math.hypot(p.x / side - label.x, p.y / side - label.y) < .2 * label.size &&
        p.size / side >= 2/3 * label.size && p.size / side <= 1.5 * label.size) : undefined;
      const point = values.pose ? estimate : location;
      const distance = point && label.size && !label.unmarked
        ? Math.hypot(point.x / side - label.x, point.y / side - label.y) / label.size : null;
      const ratio = values.pose ? estimate && label.camera ? estimate.scale / side / label.camera.scale : null :
        location && label.size ? location.size / side / label.size : null;
      const error = estimate && label.camera ? poseError(estimate, label.camera, side, label.size) : undefined;
      if (values.pose && label.points) table.push({id: label.id, frame: label.frame, ...tablePose(label.points, estimate, side, label.size)});
      const hit = label.size === 0 ? !point : values.pose && !label.camera ? distance !== null && distance < .2
        : values.pose ? !!error && error.angle < 15 && error.corners < .12
        : distance !== null && distance < .2 && ratio !== null && ratio >= 2/3 && ratio <= 1.5;
      if (preview && !label.unmarked) await preview.add(rgb, side, label, location, estimate, error?.angle);
      results.push({label, location, proposals, matchedRank, estimate, side, ms, hit, distance, ratio, ...error});
    }
    await preview?.finish();
  } finally { await browser.close(); }
  const stats = (rows: typeof results) => ({
    n: rows.length, detected: rows.filter(r => values.pose ? !!r.estimate : !!r.location).length, hits: rows.filter(r => r.hit).length,
    ...(values.proposals || values.rank ? {recallAt3: rows.filter(r => !!r.matchedRank).length} : {}),
    p50Distance: quantile(rows.flatMap(r => r.distance ?? []), .5),
    p90Distance: quantile(rows.flatMap(r => r.distance ?? []), .9),
    p50SizeRatio: quantile(rows.flatMap(r => r.ratio ?? []), .5),
    ...(values.pose && {
      p50Angle: quantile(rows.flatMap(r => r.angle ?? []), .5),
      p90Angle: quantile(rows.flatMap(r => r.angle ?? []), .9),
      p50PitchError: quantile(rows.flatMap(r => r.pitchError ?? []), .5),
      p50Corners: quantile(rows.flatMap(r => r.corners ?? []), .5),
      p90Corners: quantile(rows.flatMap(r => r.corners ?? []), .9),
    }),
  });
  const marked = results.filter(r => !r.label.unmarked);
  const group = (fn: (r: typeof results[number])=>string) =>
    Object.fromEntries(Array.from(Map.groupBy(marked, fn), ([key, rows]) => [key, stats(rows)]));
  if (!results.length) throw new Error('Empty evaluation split');
  const ms = results.slice(3).map(r => r.ms);
  const summary = {
    browser: values.browser, version: browser.version(), set: values.set, pose: !!values.pose,
    rank: !!values.rank, detector: values.pose ? createHash('sha256').update(readFileSync(detectorWeights)).digest('hex') : undefined,
    metric: values.set === 'controls' ? 'correct-rejection' : !values.pose ? 'center<20%,size-ratio=2/3..1.5' :
      values.set === 'labels' ? 'center<20%-only' : 'angle<15deg,corners<12%',
    model: createHash('sha256').update(readFileSync(weights)).digest('hex'),
    inferenceMs: {cold: results[0].ms, p50:quantile(ms,.5), p95:quantile(ms,.95)},
    all: stats(marked), byId: group(r => r.label.id),
    extent: group(r => r.label.size < .15 ? '<15%' : r.label.size < .35 ? '15-35%' : '>=35%'),
    elevation: group(r => r.label.pitch === undefined ? 'unknown' :
      Math.abs(r.label.pitch) < 30 ? '<30' : Math.abs(r.label.pitch) < 60 ? '30-60' : '>=60'),
    ...(values.pose && {
      table, continuity: Object.fromEntries(Array.from(Map.groupBy(results, r => r.label.id + '/' + (r.label.window ?? 'all')),
        ([key, rows]) => [key, continuity(rows)])),
      confidence: group(r => !r.estimate ? 'miss' : r.estimate.confidence < .4 ? 'low' : r.estimate.confidence < .7 ? 'mid' : 'high'),
      faces: group(({label:{camera:c}}) => c ? String(c.toward.filter(k => Math.abs(k) > 1.55 * c.perspective + .025).length) : '?'),
      state: group(({label:l}) => l.moving === undefined ? 'unknown' : l.moving ? 'moving' : l.solved ? 'solved' : 'mixed'),
    }),
  };
  writeFileSync(report, JSON.stringify({summary, results}, null, 2));
  console.log(JSON.stringify(summary));
}
if (values.child) {
  requireMonitor(job);
  await evaluate();
} else await runLocal(job, output, [{
  name: 'score', binary: process.execPath, args: ['--import', import.meta.resolve('tsx'), import.meta.filename, ...process.argv.slice(2), '--child'],
  expected: report,
}]);
