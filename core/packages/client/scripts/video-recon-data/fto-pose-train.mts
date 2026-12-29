/** Small, monitored FTO pose training. From core/:
 * node --import tsx packages/client/scripts/video-recon-data/fto-pose-train.mts --name run1 --blender --epochs 60
 * The existing locator trainer encodes the fourth moment in vertex coordinates.
 * User videos and the holdout sets are not training sources.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { vertexFrame } from '../../lib/video-recon/multi/fto-pose-frame';
import { polyGeometry } from '../../lib/video-recon/multi/poly-geometry';
import { dataRoot, splitTakes, synthetic } from './color-data.mts';
import { randomView, reference, requireMonitor } from './locator-views.mts';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';

const { values } = parseArgs({ options: {
  name: { type: 'string' }, job: { type: 'string', default: 'recon-fto-pose' },
  seed: { type: 'string', default: '653831' }, epochs: { type: 'string', default: '52' },
  device: { type: 'string', default: 'mps' }, resume: { type: 'string' },
  blender: { type: 'boolean' }, geometry: { type: 'boolean' },
} });
const job = resolve(dataRoot, values.job);
const seed = Number(values.seed), epochs = Number(values.epochs);
if (!job.startsWith(dataRoot + '/') || !values.name) throw new Error('Use --name RUN and a --job under .local-data');
if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0x7fffffff || !Number.isInteger(epochs) ||
    epochs < 1 || epochs > 60 || !['mps', 'cpu'].includes(values.device)) throw new Error('Check seed, epochs and device');
const runs = join(job, 'runs'), out = runDirectory(runs, values.name);
const source = join(out, 'views.json');

function generate() {
  requireMonitor(job);
  const puzzle = polyGeometry('fto');
  function views(count: number, key: number) {
    let state = key >>> 0;
    const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) + .5) / 4294967296;
    return Array.from({ length: count }, () => {
      const view = randomView(puzzle, random, true);
      const shadow = random() < .62;
      const angle = random() * Math.PI * 2, offset = (random() - .5) * 85;
      const strength = .18 + .55 * random(), gray = random() < .55 ? '363639' : '888888';
      const faces = view.faces.map(([color, light, ...p]) => {
        // Approximate a broad cast shadow independently of puzzle orientation.
        const x = (Number(p[0]) + Number(p[2]) + Number(p[4])) / 3;
        const y = (Number(p[1]) + Number(p[3]) + Number(p[5])) / 3;
        const d = x * Math.cos(angle) + y * Math.sin(angle) - offset;
        const gain = shadow ? 1 - strength / (1 + Math.exp(-d / 7)) : 1;
        return [color === '888888' ? gray : color, Math.round(Number(light) * gain), ...p];
      });
      return { ...view, faces, camera: vertexFrame(view.camera!) };
    });
  }
  const blender = values.blender ? splitTakes('train').filter(name => name.endsWith('-fto')).flatMap(name => {
    const dir = join(synthetic, name);
    const read = (key: string) => readFileSync(join(dir, key), 'utf8');
    const take = JSON.parse(read('take.json'));
    const frames = read('frames.jsonl').trim().split('\n');
    if (take.puzzle !== 'fto' || take.faceConvention !== 'simulator' ||
        JSON.parse(read('complete.json')).frames !== frames.length) throw new Error('Invalid FTO take ' + name);
    return frames.flatMap((line, frame) => {
      if (frame % 3) return [];
      const ref = reference(puzzle, take.worldToClip, JSON.parse(line).localToWorld);
      return [{ name, seed: take.seed, frame, ...ref, camera: vertexFrame(ref.camera) }];
    });
  }) : [];
  const train = views(4200, seed);
  const val = views(480, seed ^ 0x23eb45af);
  writeFileSync(source, JSON.stringify({ train, val, blender }), { flag: 'wx' });
}

if (values.geometry) {
  generate();
} else {
  const python = join(synthetic, 'grip-training-333/.venv/bin/python');
  if (!existsSync(python)) throw new Error('Set up the existing small PyTorch environment first');
  const args = ['-B', '-u', join(import.meta.dirname, 'locator-train.py'), out, values.device, String(seed), String(epochs), '--pose'];
  if (values.blender) args.push('--blender', synthetic);
  if (values.resume) args.push('--resume', join(runDirectory(runs, values.resume), 'last.pt'));
  await runLocal(job, out, [
    { name: 'generate', binary: process.execPath, args: [
      '--import', import.meta.resolve('tsx'), import.meta.filename, '--geometry', '--job', values.job,
      '--name', values.name, '--seed', String(seed), ...(values.blender ? ['--blender'] : []),
    ], expected: source },
    { name: 'train', binary: python, args, expected: join(out, 'export.json') },
  ]);
}
