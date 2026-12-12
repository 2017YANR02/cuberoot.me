import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { catalogs, scenes, type Options, type Scene } from './fixtures.mts';
import { mold } from './mesh.mts';

const o: Options = JSON.parse(process.argv[2]);
const dir = o.dir, root = dirname(dir);
const load = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const monitor = load(join(root, 'guard.lock')).monitor;
if (monitor !== process.ppid || existsSync(join(root, 'guard-stop.json'))) {
  throw Error('Expected a monitored child process');
}
// The guard starts the worker as the process-group leader. Do not leave
// Blender rendering if the monitor itself is killed without a chance to clean up.
setInterval(() => {
  if (process.ppid !== monitor) process.kill(-process.pid, 'SIGKILL');
}, 1000).unref();
const digest = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');
function store(path: string, obj: unknown) {
  writeFileSync(path + '.part', JSON.stringify(obj) + '\n');
  renameSync(path + '.part', path);
}
const manifest = join(dir, 'manifest.json');
function verify(row: Scene) {
  const path = join(dir, 'labels', row.id + '.json');
  if (!existsSync(path)) return false;
  const label = load(path);
  if (label.sha256 !== digest(readFileSync(join(dir, 'images', row.id + '.png')))) throw Error('Image mismatch: ' + row.id);
  return true;
}
if (o.action === 'render') {
  for (const sub of ['images', 'labels']) mkdirSync(join(dir, sub), {recursive:true});
  const library = catalogs(o.size), shape = mold(o.size);
  const rows = scenes(o, library);
  const data = { size: o.size, seed: o.seed, groups: o.groups, mold: digest(JSON.stringify(shape)),
    renderer: digest(readFileSync(join(import.meta.dirname, 'render.py'))), catalog: digest(JSON.stringify(library)), rows };
  if (existsSync(manifest)) {
    if (JSON.stringify(load(manifest)) !== JSON.stringify(data)) throw Error('Dataset changed. Preserve it and choose another dataset ID.');
  } else {
    store(join(dir, 'catalog.json'), library);
    store(manifest, data);
  }
  const remaining = rows.filter(row => !verify(row));
  console.log('Images remaining:', remaining.length, '/', rows.length);
  if (remaining.length) {
    const b = spawn('blender', ['--background', '--factory-startup', '--disable-autoexec', '--threads', '8',
      '--python-exit-code', '1', '--python', join(import.meta.dirname, 'render.py')], {
      stdio: ['pipe', 'inherit', 'inherit'],
    });
    await new Promise<void>((done, reject) => {
      b.once('error', reject);
      b.once('close', (code, signal) => code === 0 ? done() : reject(Error('Incomplete render: ' + (signal ?? code))));
      b.stdin.once('error', reject);
      b.stdin.end(JSON.stringify({ dir, mold: shape, rows: remaining }));
    });
    if (!remaining.every(verify)) throw Error('Incomplete render');
  }
} else if (o.action === 'score') {
  const dataset = load(manifest), library = load(join(dir, 'catalog.json'));
  if (dataset.catalog !== digest(JSON.stringify(library))) throw Error('Mismatched catalog');
  if (o.assist && dataset.size !== 3) throw Error('--assist requires a 3x3 dataset');
  const rows = (dataset.rows as Scene[]).filter(row => o.split === 'all' || row.split === o.split);
  if (!rows.length || !rows.every(verify)) throw Error('Missing images for this split');
  const { score } = await import('./score.mts');
  await score(o, rows, library);
} else throw Error('Invalid action');
