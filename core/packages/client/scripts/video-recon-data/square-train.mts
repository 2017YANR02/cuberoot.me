/** Square-1 waist and pose training. All states are generated independently
 * of any solve or camera recording. The browser only reads the int8 export.
 * Within core/ run this entry with node --import tsx:
 *   --name pose --seed 45071 --epochs 78
 *   --name motion --motion --seed 218765 --epochs 42
 *   --name burst --motion --burst --seed 789365 --epochs 56
 * After validation, copy export.json as square-{pose,motion,burst}.generated.json.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { applyTurn } from '../../lib/video-recon/multi/geometry';
import { sq1Geometry } from '../../lib/video-recon/multi/sq1-geometry';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';

function states(seed: number, count: number) {
  const puzzle = sq1Geometry();
  const slash = puzzle.turns.find(t => t.token === '/')!;
  const turns = puzzle.turns.filter(t => !t.rotation && !t.setupOnly && t !== slash);
  let a = seed;
  const rand = () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
  const cube = (state: Uint8Array) => {
    for (let layer = 0; layer < 120; layer += 60) {
      for (let j = 0; j < 60; j += 5) {
        if (state[layer + j] === 255 && state[layer + (j + 15) % 60] !== 255) return false;
      }
    }
    return true;
  };
  const records = [];
  let state = puzzle.solved;
  for (let n = 0; n < count; n++) {
    if (n % 16 === 0) state = puzzle.solved;
    const round = n % 16;
    const cubeOnly = round < 5;
    const pbl = round <= 1;
    for (let tries = 0; ; tries++) {
      if (tries > 1000) throw new Error('Cannot find a legal Square-1 sample');
      const turn = turns[Math.floor(rand() * turns.length)];
      const next = applyTurn(state, turn);
      if (!slash.legal!(next)) continue;
      const sliced = applyTurn(next, slash);
      if (cubeOnly && !cube(sliced)) continue;
      const [top, bot] = turn.token.slice(1, -1).split(',').map(Number);
      const info = (s: Uint8Array) => {
        const upright = s.every((color, i) => i >= 120 || i % 5 !== 0 && i % 5 !== 2 ||
          color === 255 || color === (i < 60 ? 0 : 3));
        return { state: [...s], cube: cube(s), upright };
      };
      records.push({ ...info(state), top, bot, cut: false });
      records.push({ ...info(next), top: 0, bot: 0, cut: true });
      state = pbl && round === 0 ? next : sliced;
      break;
    }
  }
  const { slots } = puzzle;
  return { slots, right: slash.spins[0].slots, records };
}

const { values: opt } = parseArgs({ options: {
  name: { type: 'string' }, job: { type: 'string', default: 'recon-square' },
  seed: { type: 'string', default: '74652' }, epochs: { type: 'string', default: '45' },
  resume: { type: 'string' }, device: { type: 'string', default: 'mps' }, geometry: { type: 'boolean' },
  motion: { type: 'boolean' }, burst: { type: 'boolean' },
} });
if (opt.burst && !opt.motion) throw new Error('--burst requires --motion');
const base = resolve(import.meta.dirname, '../../../../../.local-data');
const job = resolve(base, opt.job);
if (!job.startsWith(base + '/') || !opt.name) throw new Error('Use --name RUN and a job under .local-data/');
const out = runDirectory(join(job, 'runs'), opt.name);
const seed = Number(opt.seed), epochs = Number(opt.epochs);
if (!Number.isInteger(seed) || seed < 0 || seed > 2147483647 ||
    !Number.isInteger(epochs) || epochs < 1 || epochs > 80 || !['mps', 'cpu'].includes(opt.device)) {
  throw new Error('Expected a 31-bit seed, 1–80 epochs and cpu or mps');
}
const source = join(out, 'geometry.json');
if (opt.geometry) {
  writeFileSync(source, JSON.stringify(states(seed, 4096)), { flag: 'wx' });
} else {
  const python = join(base, 'recon-synthetic/grip-training-333/.venv/bin/python');
  if (!existsSync(python)) throw new Error('Set up the small video PyTorch environment first.');
  const args = ['-B', '-u', join(import.meta.dirname, 'square-train.py'), out, opt.device, String(seed), String(epochs)];
  if (opt.motion) args.push('--motion');
  if (opt.burst) args.push('--burst');
  if (opt.resume) args.push('--resume', join(runDirectory(join(job, 'runs'), opt.resume), 'last.pt'));
  await runLocal(job, out, [
    { name: 'generate', binary: process.execPath, args: [
      '--import', import.meta.resolve('tsx'), import.meta.filename, '--geometry', '--job', opt.job,
      '--name', opt.name, '--seed', String(seed),
    ], expected: source },
    { name: 'train', binary: python, args, expected: join(out, 'export.json') },
  ]);
}
