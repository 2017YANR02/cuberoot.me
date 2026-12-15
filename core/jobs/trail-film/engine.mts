import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync } from 'node:fs';
import { access, constants, copyFile, mkdir, mkdtemp, readFile, rename, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../../..');
export const home = join(root, '.local-data/trail-worker');
const archive = join(root, '.local-data/trail-records/经纬-分项目纪录版工程.zip');
const archiveHash = '29acd38a5c020d6dd3ac0713c817d5aa5c8beea8fa10f6cbf81934fc137336f2';
const patch = join(import.meta.dirname, 'engine.patch');
const installed = join(root, '.local-data/trail-records/制作工程/build');
export const python = join(installed, 'venv/bin/python');
const version = createHash('sha256').update(archiveHash).update(await readFile(patch)).digest('hex').slice(0, 16);
export const engine = join(home, 'runtime-' + version);
export const searchPath = [dirname(process.execPath), '/opt/homebrew/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(':');

export async function preflight() {
  if (process.platform !== 'darwin' || process.arch !== 'arm64') throw new Error('Apple Silicon Mac required');
  await access(python, constants.X_OK);
  for (const name of ['producer.py', 'build/optic.dylib']) await access(join(engine, name));
  for (const name of ['ffmpeg', 'ffprobe']) await access('/opt/homebrew/bin/' + name, constants.X_OK);
}

// One explicit, offline install. The original films, virtual environment and production files are read-only inputs.
export async function prepare() {
  if (existsSync(engine)) return preflight();
  const hash = createHash('sha256');
  for await (const part of createReadStream(archive)) hash.update(part);
  if (hash.digest('hex') !== archiveHash) throw new Error('Unexpected renderer archive');
  await mkdir(home, { recursive: true, mode: 0o700 });
  const tmp = await mkdtemp(join(home, '.install-'));
  try {
    execFileSync(python, ['-IB', '-m', 'zipfile', '-e', archive, tmp], { timeout: 60_000 });
    const cwd = join(tmp, '经纬分项目纪录版/制作工程');
    execFileSync('/usr/bin/patch', ['-f', '-F', '0', '-p0', '-i', patch], { cwd, timeout: 5000 });
    await mkdir(join(cwd, 'build'), { recursive: true });
    await copyFile(join(installed, 'optic.dylib'), join(cwd, 'build/optic.dylib'));
    await rename(cwd, engine);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
  await preflight();
}
