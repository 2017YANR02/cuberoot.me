import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { speedDimensions } from '../../packages/puzzle-render-core/src/engine/nxn/speedMold.ts';
import type { AlgFile } from '../../packages/shared/src/alg_types.ts';
import { analyzeCubePhoto, locateCubePhotoAuto } from '../../packages/shared/src/cube-photo/analyze.ts';
import { parseFourMoves } from '../../packages/shared/src/cube-photo/four.ts';
import { FACE_NAMES, faceQuad, homography, project, type CubeCorners, type Point } from '../../packages/shared/src/cube-photo/geometry.ts';
import { photoAlgGoal } from '../../packages/shared/src/cube-photo/lookup.ts';
import { resizePhotoPixels } from '../../packages/shared/src/cube-photo/pixels.ts';
import type { PhotoRecognition } from '../../packages/shared/src/cube-photo/recognize.ts';
import { applyMoves, applyScramble, solved } from '../../packages/shared/src/timer/reconstruct/state.ts';
import type { Options, Scene } from './fixtures.mts';
import type { Color, Outcome, Row } from './types.mts';
import type { createYolo } from './yolo.mts';
import { fitPose } from '../../packages/shared/src/cube-photo/pose.ts';

type Probe = Awaited<ReturnType<typeof createYolo>>;
const load = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
function save(path: string, obj: unknown) {
  writeFileSync(path + '.part', JSON.stringify(obj) + '\n');
  renameSync(path + '.part', path);
}

function cells(corners: CubeCorners, size: Scene['size']) {
  const { cut, half } = speedDimensions[size];
  const outer = (1 - cut / half) / 2;
  const bounds = size === 4 ? [0, outer, .5, 1 - outer, 1] : Array.from({ length: size + 1 }, (_, i) => i / size);
  const inner = (i: number, u: number) => bounds[i] + u * (bounds[i + 1] - bounds[i]);
  return FACE_NAMES.flatMap(face => {
    const h = homography(faceQuad(corners, face))!;
    return Array.from({ length: face === 'top' || size === 2 ? size * size : size }, (_, i) => {
      const x = i % size, y = Math.floor(i / size);
      const at = (u: number, v: number) => project(h, inner(x, u), inner(y, v));
      // Non-overlapping inner 80% of each cell, excluding the seams.
      const area = [at(.1, .1), at(.9, .1), at(.9, .9), at(.1, .9)];
      return { center: project(h, (x + .5) / size, (y + .5) / size), contains: (p: Point) => area.every((a, j) => {
        const b = area[(j + 1) % 4];
        return (b.x - a.x) * (p.y - a.y) > (b.y - a.y) * (p.x - a.x);
      }) };
    });
  });
}

function judge(scene: Scene, predictedSize: Scene['size'], alg?: string): Outcome {
  if (!alg) return 'no-answer';
  if (predictedSize !== scene.size) return 'wrong';
  const moves = scene.setup + ' ' + alg;
  const final = scene.size === 4 ? applyMoves(solved(4), 4, parseFourMoves(moves)) : applyScramble(scene.size, moves);
  return photoAlgGoal(scene.target, final) ? 'correct' : 'wrong';
}

function exact(scene: Scene, recognition?: PhotoRecognition) {
  if (recognition?.candidates.length !== 1) return false;
  const { facelet, frame } = recognition.candidates[0];
  return facelet.length === scene.colors.length && scene.colors.every((c, i) => frame[facelet[i] as keyof typeof frame] === c);
}

async function measure(o: Options, scene: Scene, library: Record<string, AlgFile>, model?: Probe) {
  const dir = o.dir;
  const { id, group, split, size, light, target, caseName } = scene;
  const webp = await sharp(join(dir, 'images', id + '.png')).webp({ quality: 86 }).toBuffer();
  const { data, info } = await sharp(webp).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixels = resizePhotoPixels({ width: info.width, height: info.height, data: new Uint8ClampedArray(data) });
  const analyze = async (corners: CubeCorners, puzzleSize: Scene['size'], evidence?: ReturnType<typeof fitPose>) => {
    const { recognition, results } = await analyzeCubePhoto({
      pixels, corners, puzzleSize, pocketStage: scene.pocketStage, corrections: {}, sets: [target], model: evidence,
    }, async set => library[set]);
    if (results.some(r => r.status === 'error')) throw Error('Lookup error for ' + id);
    return { recognition, alg: results[0]?.match?.alg };
  };

  // Neither detector receives the size, color scheme, setup or projected geometry.
  const start = performance.now();
  const { detection, puzzleSize } = locateCubePhotoAuto(pixels);
  const corners = detection.candidates[0]?.corners;
  const actual = corners ? await analyze(corners, puzzleSize) : undefined;
  const elapsedMs = performance.now() - start;
  const used = o.assist && !actual?.alg;
  const probe = o.yolo || used ? await model!.probe(pixels) : undefined;
  // Fit in image coordinates BEFORE reading any ground-truth projection.
  const fit = used && probe ? fitPose(probe, pixels) : undefined;
  const fallback = fit ? await analyze(fit.corners, fit.puzzleSize, fit) : undefined;
  const hybridMs = used ? performance.now() - start : elapsedMs;

  const label = load(join(dir, 'labels', id + '.json'));
  if (label.width !== info.width || label.height !== info.height) throw Error('Mismatched projection for ' + id);
  const projected = label.corners.map(({x, y}: Point) => ({
    x: (x + .5) * pixels.width / info.width - .5, y: (y + .5) * pixels.height / info.height - .5,
  })) as CubeCorners;
  const oracle = await analyze(projected, size);
  const expected = cells(projected, size);
  const n = size * size, side = size === 2 ? n : size, c = scene.colors;
  const truth = [...c.slice(0, n), ...c.slice(2 * n, 2 * n + side), ...c.slice(n, n + side)];
  const observed = (r?: PhotoRecognition) => r?.samples.map(s => s.observedColor ?? s.color) ?? [];
  const r = puzzleSize === size ? actual?.recognition : undefined;
  const row: Row = {
    id, group, split, size, light, target, caseName, detectedSize: corners ? puzzleSize : null, elapsedMs,
    status: !corners ? 'no-grid' : !r ? 'wrong-size' : r.status,
    outcome: judge(scene, puzzleSize, actual?.alg), alg: actual?.alg, exactState: exact(scene, r),
    gridOk: !!corners && puzzleSize === size && cells(corners, size).every((cell, i) => expected[i].contains(cell.center)),
    truth, raw: observed(r), reliable: r?.samples.map(s => s.reliable) ?? [],
    oracle: judge(scene, size, oracle.alg), oracleRaw: observed(oracle.recognition),
    yolo: o.yolo && probe ? { box: !!probe.box, elapsedMs: probe.elapsedMs, colors: expected.map(cell =>
      probe.stickers.filter(cell.contains).sort((a, b) => b.score - a.score)[0]?.color as Color ?? null) } : undefined,
  };
  if (o.assist) row.assisted = { used, fitted: !!fit, detectedSize: fit?.puzzleSize ?? null, elapsedMs: hybridMs,
    outcome: fit ? judge(scene, fit.puzzleSize, fallback?.alg) : row.outcome, alg: fallback?.alg ?? row.alg,
    gridOk: fit ? fit.puzzleSize === size && cells(fit.corners, fit.puzzleSize).every((cell, i) => expected[i].contains(cell.center)) : row.gridOk,
    exactState: fit ? fit.puzzleSize === size && exact(scene, fallback?.recognition) : row.exactState };
  if (row.oracleRaw.length !== truth.length || (r && row.raw.length !== truth.length)) throw Error('Wrong cell count ' + id);
  return { row, corners, recognition: actual?.recognition, referenceGrid: oracle.recognition, probe, fit, fallback };
}

export async function score(o: Options, rows: Scene[], library: Record<string, AlgFile>) {
  const dir = join(o.dir, o.name + '.details');
  mkdirSync(dir, { recursive: true });
  const src = join(import.meta.dirname, '../../packages/shared/src/cube-photo');
  const paths = [join(o.dir, 'manifest.json'), join(import.meta.dirname, 'score.mts'),
    ...['alg_notation', 'cube_facelet', 'timer/reconstruct/state', 'timer/reconstruct/steps',
      'timer/reconstruct/cfop-detect'].map(file => join(src, '..', file + '.ts')),
    join(import.meta.dirname, '../../packages/puzzle-render-core/src/engine/nxn/speedMold.ts'),
    ...readdirSync(src).filter(x => x.endsWith('.ts')).sort().map(x => join(src, x))];
  if (o.yolo || o.assist) paths.push(join(import.meta.dirname, 'yolo.mts'),
    join(import.meta.dirname, '../../packages/client/lib/cube-photo/model-detector.ts'),
    ...['detector', 'preprocess'].map(file => join(import.meta.dirname, '../../packages/client/lib/video-recon/engine', file + '.ts')),
    join(import.meta.dirname, '../../packages/client/public/vendor/video-recon/models/detector.json'));
  const fingerprint = createHash('sha256');
  for (const file of paths) fingerprint.update(readFileSync(file));
  for (const scene of rows) fingerprint.update(readFileSync(join(o.dir, 'labels', scene.id + '.json')));
  const stamp = join(dir, 'run.json');
  const settings = { hash: fingerprint.digest('hex'), yolo: o.yolo, assist: o.assist, sharp: sharp.versions.sharp, split: o.split };
  if (existsSync(stamp)) {
    if (JSON.stringify(load(stamp)) !== JSON.stringify(settings)) throw Error('Scoring configuration changed. Use a new result name.');
  } else save(stamp, settings);
  const results: Row[] = [];
  let model: Probe | undefined;
  try {
    for (const scene of rows) {
      const path = join(dir, scene.id + '.json');
      if (!existsSync(path)) {
        if ((o.yolo || o.assist) && !model) model = await (await import('./yolo.mts')).createYolo();
        save(path, await measure(o, scene, library, model));
      }
      const { row } = load(path);
      if (row.id !== scene.id || row.split !== scene.split || row.target !== scene.target) throw Error('Stale record ' + path);
      results.push(row);
      if (results.length % 8 === 0) console.log('Scored', results.length, '/', rows.length);
    }
    save(join(o.dir, o.name + '.json'), results);
  } finally { await model?.close(); }
}
