/** One run, fresh tracking, no reference input. Only the main job owns the resource lock. */
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runLocal } from '../training-monitor.mts';

const [movie, work, request, python] = process.argv.slice(2);
const root = resolve(import.meta.dirname, '../../../../../..');
const base = join(root, '.local-data/video-recon');
const logs = join(base, 'nxn');
mkdirSync(logs, { recursive: true, mode: 0o700 });
const log = join(logs, Date.now() + '-' + process.pid);
await runLocal(join(base, 'four'), log, [{
  name: 'recognize', binary: python,
  reviewOrder: Number(JSON.parse(readFileSync(request, 'utf8')).order),
  args: ['-B', join(import.meta.dirname, 'recognize.py'), movie, work, log, request],
  expected: join(work, 'result.json'),
}]);

