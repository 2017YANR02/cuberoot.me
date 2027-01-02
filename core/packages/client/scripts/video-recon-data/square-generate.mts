/** Generate Square-1 states under the shared resource monitor. No model training. */
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { applyTurn } from '../../lib/video-recon/multi/geometry';
import { sq1Geometry } from '../../lib/video-recon/multi/sq1-geometry';
import { runDirectory } from './sets.mts';
import { requireMonitor } from './locator-views.mts';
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
  seed: { type: 'string', default: '74652' },
  geometry: { type: 'boolean' },
} });
const base = resolve(import.meta.dirname, '../../../../../.local-data');
const job = resolve(base, opt.job);
if (!job.startsWith(base + '/') || !opt.name) throw new Error('Use --name RUN and a job under .local-data/');
const out = runDirectory(join(job, 'runs'), opt.name);
const seed = Number(opt.seed);
if (!Number.isInteger(seed) || seed < 0 || seed > 0x7fffffff) throw new Error('Expected a 31-bit seed');
const source = join(out, 'geometry.json');
if (opt.geometry) {
  requireMonitor(job);
  writeFileSync(source, JSON.stringify(states(seed, 4096)), { flag: 'wx' });
} else {
  await runLocal(job, out, [
    { name: 'generate', binary: process.execPath, args: [
      '--import', import.meta.resolve('tsx'), import.meta.filename, '--geometry', '--job', opt.job,
      '--name', opt.name, '--seed', String(seed),
    ], expected: source },
  ]);
}
