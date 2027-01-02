import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { buildSets } from './sets.mts';

const base = resolve(import.meta.dirname, '../../../../../.local-data/recon-synthetic');
const [mode, ...args] = process.argv.slice(2);
const { values: v } = parseArgs({ args, options: {
  name: { type: 'string' }, seed: { type: 'string' }, puzzle: { type: 'string' },
  scramble: { type: 'string' }, solution: { type: 'string' },
  train: { type: 'string' }, val: { type: 'string' },
} });

function integer(text: string | undefined, fallback: number, lo: number, hi: number) {
  const n = Number(text ?? fallback);
  if (!Number.isSafeInteger(n) || n < lo || n > hi) throw new Error(`Expected integer ${lo}..${hi}, got ${text}`);
  return n;
}

async function main() {
  if (mode === 'sets') {
    if (!v.name || !v.train || !v.val || Object.keys(v).length !== 3) throw new Error('Use sets --name NAME --train PAIR[,PAIR] --val PAIR[,PAIR]');
    return buildSets(base, v.name, v.train, v.val);
  }
  if (v.train !== undefined || v.val !== undefined) throw new Error('Use --train and --val with sets');
  if (mode === 'check') {
    const { compile, puzzles } = await import('./motion.mts');
    for (const puzzle of v.puzzle ? [v.puzzle] : puzzles) {
      const result = compile(puzzle, integer(v.seed, 311, 0, 0xffffffff), v.scramble, v.solution);
      console.log(puzzle, result.steps.map(s => s.token).join(' '), '→ solved');
    }
    return;
  }
  throw new Error('Choose check or sets. Use fast-render.mts for synthetic clips.');
}

await main();
