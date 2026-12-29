/** Run the small locator experiment with the existing single-host resource
 * guard. From core/, add --name RUN. The output is deliberately not installed
 * as a browser model until the quantized export has also been evaluated. */
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { runLocal } from './training-monitor.mts';
import { runDirectory } from './sets.mts';
import { requireMonitor, views } from './locator-views.mts';

const {values: opt} = parseArgs({options: {
  name: {type: 'string'}, job: {type: 'string', default: 'recon-locator'},
  device: {type: 'string', default: 'mps'}, seed: {type: 'string', default: '2846'},
  epochs: {type: 'string', default: '24'}, resume: {type: 'string'}, real: {type: 'boolean'},
  labels: {type: 'string', default: 'training.json'},
  blender: {type: 'boolean'}, geometry: {type: 'boolean'}, pose: {type: 'boolean'}, refine: {type: 'boolean'},
}});
const base = resolve(import.meta.dirname, '../../../../../.local-data');
const job = resolve(base, opt.job);
if (!job.startsWith(base + '/') || !opt.name) throw new Error('Use --name RUN and a --job relative to .local-data/');
const out = runDirectory(join(job, 'runs'), opt.name);
const source = join(out, 'views.json');
const seed = Number(opt.seed), epochs = Number(opt.epochs);
if (!Number.isInteger(seed) || seed < 0 || seed > 2147483647 ||
    !Number.isInteger(epochs) || epochs < 1 || epochs > 60 || !['mps', 'cpu'].includes(opt.device)) {
  throw new Error('Expected a 31-bit seed, 1–60 epochs and cpu or mps');
}
if (opt.pose && opt.refine) throw new Error('Select either a global or a local pose model');
if (opt.geometry) {
  requireMonitor(job);
  views(source, seed, !!opt.blender, !!opt.pose || !!opt.refine);
} else {
  const synthetic = join(base, 'recon-synthetic');
  const python = join(synthetic, 'grip-training-333/.venv/bin/python');
  if (!existsSync(python)) throw new Error('Set up the existing small PyTorch environment first.');
  const script = opt.refine ? 'locator-refine.py' : 'locator-train.py';
  const args = ['-B', '-u', join(import.meta.dirname, script), out, opt.device, String(seed), String(epochs)];
  if (opt.resume) args.push('--resume', join(runDirectory(join(job, 'runs'), opt.resume), 'last.pt'));
  if (opt.blender) args.push('--blender', synthetic);
  if (opt.pose) args.push('--pose');
  if (!/^training(-[\w-]+)?\.json$/.test(opt.labels)) throw new Error('Use a training manifest relative to the job');
  if (opt.real) args.push('--real', join(job, opt.labels));
  await runLocal(job, out, [
    { name: 'generate', binary: process.execPath, args: [
      '--import', import.meta.resolve('tsx'), import.meta.filename, '--geometry', '--job', opt.job,
      '--name', opt.name, '--seed', String(seed), ...(opt.blender ? ['--blender'] : []), ...(opt.pose ? ['--pose'] : []),
      ...(opt.refine ? ['--refine'] : []),
    ], expected: source },
    { name: 'train', binary: python, args, expected: join(out, 'export.json') },
  ]);
}
