/** Generate locator views under the shared resource monitor. No model training. */
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { runLocal } from './training-monitor.mts';
import { runDirectory } from './sets.mts';
import { requireMonitor, views } from './locator-views.mts';

const {values: opt} = parseArgs({options: {
  name: {type: 'string'}, job: {type: 'string', default: 'recon-locator'},
  seed: {type: 'string', default: '2846'},
  blender: {type: 'boolean'}, geometry: {type: 'boolean'}, pose: {type: 'boolean'}, refine: {type: 'boolean'},
}});
const base = resolve(import.meta.dirname, '../../../../../.local-data');
const job = resolve(base, opt.job);
if (!job.startsWith(base + '/') || !opt.name) throw new Error('Use --name RUN and a --job relative to .local-data/');
const out = runDirectory(join(job, 'runs'), opt.name);
const source = join(out, 'views.json');
const seed = Number(opt.seed);
if (!Number.isInteger(seed) || seed < 0 || seed > 0x7fffffff) throw new Error('Expected a 31-bit seed');
if (opt.pose && opt.refine) throw new Error('Select either a global or a local pose model');
if (opt.geometry) {
  requireMonitor(job);
  views(source, seed, !!opt.blender, !!opt.pose || !!opt.refine);
} else {
  await runLocal(job, out, [
    { name: 'generate', binary: process.execPath, args: [
      '--import', import.meta.resolve('tsx'), import.meta.filename, '--geometry', '--job', opt.job,
      '--name', opt.name, '--seed', String(seed), ...(opt.blender ? ['--blender'] : []), ...(opt.pose ? ['--pose'] : []),
      ...(opt.refine ? ['--refine'] : []),
    ], expected: source },
  ]);
}
