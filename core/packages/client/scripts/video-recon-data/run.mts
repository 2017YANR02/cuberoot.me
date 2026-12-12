import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { randomInt } from 'node:crypto';
import { buildSets, runDirectory } from './sets.mts';

const commit = 'c8f7f96a48b81e22f2e16a1b5c8764f6a132ce7f';
const root = resolve(import.meta.dirname, '../../../../..');
const base = join(root, '.local-data/recon-synthetic');
const runtime = join(base, commit.slice(0, 7));
const source = join(runtime, 'model-support');
const python = join(runtime, '.venv/bin/python');
const [mode, ...args] = process.argv.slice(2);
const { values: v } = parseArgs({ args, options: {
  name: { type: 'string' }, seed: { type: 'string' }, puzzle: { type: 'string' },
  scramble: { type: 'string' }, solution: { type: 'string' }, hands: { type: 'string' },
  'hand-source': { type: 'string' }, train: { type: 'string' }, val: { type: 'string' },
  fps: { type: 'string' }, 'frames-per-move': { type: 'string' }, size: { type: 'string' },
  samples: { type: 'string' }, count: { type: 'string' }, upstream: { type: 'string' },
} });

function execute(file: string, argv: string[]) {
  execFileSync(file, argv, { stdio: 'inherit' });
}

function prepare() {
  // Extract just the pinned training assets and scripts. Never touch the user's checkout.
  mkdirSync(runtime, { recursive: true });
  if (!existsSync(source)) {
    const repo = resolve(v.upstream || join(root, '../magic-stew'));
    const stage = mkdtempSync(join(runtime, 'extract-'));
    const archive = join(stage, 'source.tar');
    execute('git', ['-C', repo, 'archive', '--output', archive, commit, 'model-support']);
    execute('tar', ['-xf', archive, '-C', stage]);
    renameSync(join(stage, 'model-support'), source);
    rmSync(stage, { recursive: true });
  }
  if (!existsSync(python)) execute('uv', ['venv', '--python', '3.13', join(runtime, '.venv')]);
  execute('uv', ['pip', 'install', '--python', python, 'bpy==5.1.2', 'opencv-python-headless==5.1.0.95', 'numpy==2.5.5', 'PyYAML==6.0.4']);
}

function integer(text: string | undefined, fallback: number, lo: number, hi: number) {
  const n = Number(text ?? fallback);
  if (!Number.isSafeInteger(n) || n < lo || n > hi) throw new Error(`Expected integer ${lo}..${hi}, got ${text}`);
  return n;
}

function render(out: string, request: object, scratch?: string) {
  writeFileSync(join(out, 'request.json'), JSON.stringify(request));
  console.log(out);
  execute(python, ['-B', '-u', join(import.meta.dirname, 'render.py'), source, out, ...(scratch ? [scratch] : [])]);
}

async function main() {
  if (mode === 'sets') {
    if (!v.name || !v.train || !v.val || Object.keys(v).length !== 3) throw new Error('Use sets --name NAME --train PAIR[,PAIR] --val PAIR[,PAIR]');
    return buildSets(base, v.name, v.train, v.val);
  }
  if (v.train !== undefined || v.val !== undefined) throw new Error('Use --train and --val with sets');
  if (mode === 'prepare') return prepare();
  if (mode === 'check') {
    const { compile, puzzles } = await import('./motion.mts');
    for (const puzzle of v.puzzle ? [v.puzzle] : puzzles) {
      const result = compile(puzzle, integer(v.seed, 311, 0, 0xffffffff), v.scramble, v.solution);
      console.log(puzzle, result.steps.map(s => s.token).join(' '), '→ solved');
    }
    return;
  }
  if (mode !== 'stills' && mode !== 'clip') throw new Error('Choose prepare, stills, check, clip or sets. See README.md.');
  for (const key of Object.keys(v)) {
    if (key === 'upstream' || (mode === 'stills' ? !['name', 'seed', 'count'].includes(key) : key === 'count')) {
      throw new Error(`--${key} is unavailable for ${mode}`);
    }
  }
  if (!existsSync(python) || !existsSync(source)) throw new Error('Run prepare first');
  const seed = integer(v.seed, randomInt(0x100000000), 0, 0xffffffff);
  const name = v.name ?? `${mode}-${v.puzzle ?? '333'}-${seed}`;
  const out = runDirectory(base, name);
  const config = { mode, seed, commit, name };
  if (mode === 'stills') {
    const count = integer(v.count, 1, 1, 1000000);
    mkdirSync(out);
    return render(out, { ...config, count });
  }
  const { compile } = await import('./motion.mts');
  const puzzle = v.puzzle ?? '333';
  const fps = integer(v.fps, 30, 1, 120);
  const framesPerMove = integer(v['frames-per-move'], Math.max(3, Math.round(fps / 4)), 2, 240);
  const size = integer(v.size, 320, 128, 768);
  if (size % 2) throw new Error('Video size must be even');
  const samples = integer(v.samples, 12, 1, 256);
  const hands = v.hands ?? (puzzle === 'clock' ? 'none' : 'both');
  if (!['none', 'both', 'left', 'right'].includes(hands)) throw new Error('Choose both, left, right or none');
  const motion = compile(puzzle, seed, v.scramble, v.solution);
  const canUseSim = hands === 'both' && ['222', '333', '444'].includes(puzzle);
  const choice = v['hand-source'] ?? 'auto';
  if (!['auto', 'sim', 'stew', 'pair'].includes(choice)) throw new Error('Choose auto, sim, stew or pair');
  if (!canUseSim && (choice === 'sim' || choice === 'pair')) throw new Error('/sim requires --hands both on 222, 333 or 444');
  const selected = choice === 'auto' ? (canUseSim ? 'sim' : 'stew') : choice;
  const holdFrames = Math.max(1, Math.round(fps / 4));
  const request = { ...config, fps, framesPerMove, holdFrames, size, samples, hands, ...motion };
  for (const bin of ['ffmpeg', 'ffprobe']) execFileSync(bin, ['-version'], { stdio: 'ignore' });
  mkdirSync(out); // Exclusive run, even if a previous attempt stopped midway.
  if (selected === 'stew') return render(out, { ...request, handSource: hands === 'none' ? 'none' : 'stew' });

  const tmp = join(root, '.tmp/scratch');
  mkdirSync(tmp, { recursive: true });
  const scratch = mkdtempSync(join(tmp, 'recon-mano-'));
  try {
    writeFileSync(join(scratch, 'input.json'), JSON.stringify(request));
    // Resolve the same @/ imports as the web client. Isolate the rig from the Blender process.
    execFileSync(process.execPath, ['--import', 'tsx', join(import.meta.dirname, 'sim-hands.ts'), scratch],
      { cwd: resolve(import.meta.dirname, '../..'), stdio: 'inherit' });
    const { starts, radians, count } = JSON.parse(readFileSync(join(scratch, 'timing.json'), 'utf8'));
    // /sim can choose the opposite arc for an unmarked half turn. Both variants
    // must follow that identical sweep, including frames spent reaching between moves.
    request.steps.forEach((step, i) => {
      if (step.spins.length === 1 && step.turn?.quarters === 2) step.spins[0].radians = radians[i];
      if (step.spins.some(spin => spin.radians !== radians[i])) throw new Error('Inconsistent hand turn ' + step.token);
    });
    const paired = selected === 'pair';
    for (const handSource of paired ? ['stew', 'sim'] : ['sim']) {
      const dir = paired ? join(out, handSource) : out;
      if (paired) mkdirSync(dir);
      render(dir, { ...request, starts, frameCount: count, handSource, paired }, handSource === 'sim' ? scratch : undefined);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

await main();
