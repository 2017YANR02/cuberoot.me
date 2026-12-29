/** Monitored, deterministic camera clips with the answers outside the MP4.
 * From core, run node --import tsx packages/client/scripts/video-recon-data/fast-render.mts --name clear --seed 2801.
 * Use --puzzle 444 --scramble "…" [--solution "…"] for one custom take.
 * With --turns N, the seed selects a new legal sequence for each puzzle.
 * --profile steady --tps 5 simulates a fixed camera during a continuous solve.
 * --recipe PATH (relative to this date's fast/ folder) takes a JSON array.
 * Each row needs id, source and either scramble + solution or turns. Optional
 * tps overrides the run setting. One row per puzzle. Keep private inputs local.
 * Repeat a recipe with --undo and another run name for the same scramble
 * with a visible extra turn and recovery inserted into the solution.
 * --profile varied changes viewing conditions, stress adds rapid turns with
 * motion blur. --resume reuses complete, hash-checked takes of the same plan. */
import { createHash } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';
import { buildRenderer, makeCamera, seeded, type Profile } from './fast-raster.mts';
import { randomTake, withUndo } from './fast-sequence.mts';
import { compile } from './motion.mts';

const root = resolve(import.meta.dirname, '../../../../..');
const examples: Record<string, [string, string]> = {
  '222': ["R L' U B R'", "R B' U' R' L"],
  '333': ["R L' B' U B", "B' U' B R' L"],
  '444': ["U D 2R' B Rw'", "Rw B' 2R U' D'"],
  '555': ["Uw D' R B' 2U", "2U' B R' Uw' D"],
  '666': ["3Rw L' Uw B' 2R", "2R' B Uw' 3Rw' L"],
  '777': ["2R L U' 3Rw' 3Uw", "3Uw' 3Rw U 2R' L'"],
  pyram: ["U l R' L U'", "U L' R U' l'"],
  skewb: ["R R B' U L' B", "B' L U' B R"],
  minx: ["U D++ BR' BL U", "U' BL' BR U' D--"],
  fto: ["U D' R B' BR", "BR' B R' U' D"],
  sq1: ['(1,0) / (0,3) / (3,0) (0,3)', '(-3,-3) / (0,-3) / (-1,0)'],
};
const { values } = parseArgs({ options: {
  name: { type: 'string' }, profile: { type: 'string', default: 'clear' },
  puzzle: { type: 'string' }, scramble: { type: 'string' }, solution: { type: 'string' }, recipe: { type: 'string' },
  seed: { type: 'string', default: '2801' }, size: { type: 'string', default: '384' }, fps: { type: 'string' },
  group: { type: 'string', default: new Date().toISOString().slice(0, 10).replaceAll('-', '') },
  turns: { type: 'string' }, tps: { type: 'string' }, undo: { type: 'boolean' }, resume: { type: 'boolean' }, worker: { type: 'boolean' },
} });
function integer(text: string, min: number, max: number) {
  const n = Number(text);
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new RangeError('Expected integer ' + min + '..' + max);
  return n;
}
const seed = integer(values.seed, 0, 0xffffffff);
const size = integer(values.size, 128, 768);
const turns = values.turns === undefined ? undefined : integer(values.turns, 3, 720);
const tps = values.tps === undefined ? undefined : Number(values.tps);
const profile = values.profile as Profile;
if (size % 2 || !['clear', 'varied', 'stress', 'steady'].includes(profile)) throw new Error('Expected even size and a valid profile');
if (!values.name || !/^\d{8}$/.test(values.group)) throw new Error('Specify --name and a valid date group');
if (values.puzzle !== undefined && !Object.hasOwn(examples, values.puzzle)) throw new Error('Invalid puzzle');
if (values.scramble !== undefined || values.solution !== undefined) {
  if (!values.puzzle || !values.scramble?.trim() || turns) throw new Error('Use --puzzle and --scramble without --turns for explicit moves');
}
const job = join(root, '.local-data/recon-multievent', values.group, 'fast');
const output = runDirectory(join(job, 'runs'), values.name);
type Recipe = { id: string; source: string; turns?: number; scramble?: string; solution?: string; tps?: number };
function loadRecipe(file: string): Recipe[] {
  if (values.puzzle || values.scramble || values.solution || turns || values.undo) throw new Error('Use --recipe alone for the move source');
  const rows: Recipe[] = JSON.parse(readFileSync(resolve(job, file), 'utf8'));
  if (!Array.isArray(rows) || !rows.length || rows.length > Object.keys(examples).length) throw new Error('Expected an array of takes');
  const seen = new Set<string>();
  const hasText = (s?: string) => typeof s === 'string' && s.trim().length > 0;
  for (const row of rows) {
    if (typeof row?.id !== 'string' || !Object.hasOwn(examples, row.id) || seen.has(row.id) || !hasText(row.source)) throw new Error('Expected unique puzzles with source');
    if (row.tps !== undefined && typeof row.tps !== 'number') throw new Error('Invalid tps for ' + row.id);
    if (row.turns !== undefined) {
      if (!Number.isSafeInteger(row.turns) || row.turns < 3 || row.turns > 720 || row.scramble !== undefined || row.solution !== undefined) {
        throw new Error('Expected only a random move count for ' + row.id);
      }
    } else if (!hasText(row.scramble) || !hasText(row.solution)) throw new Error('Incomplete moves for ' + row.id);
    seen.add(row.id);
  }
  return rows;
}
const rows = values.recipe !== undefined ? loadRecipe(values.recipe) : undefined;
const ids = rows?.map(r => r.id) ?? (values.puzzle ? [values.puzzle] : Object.keys(examples).filter(id => id !== '333'));
const plan = ids.map((id, i) => {
  const index = Object.keys(examples).indexOf(id);
  const fps = values.fps ? integer(values.fps, 12, 60) : profile === 'clear' || profile === 'steady' ? 30 : [24, 25, 30][index % 3];
  const row = rows?.[i];
  const rate = row?.tps ?? tps;
  if (rate !== undefined && !(rate >= 2 && rate <= fps / 4)) throw new Error('Require 2 <= tps <= fps / 4');
  const [scramble, solution] = row ? [row.scramble, row.solution] : turns ? [] : values.scramble ? [values.scramble, values.solution] : examples[id];
  return { id, seed: (seed + Math.imul(index, 2654435761)) >>> 0, fps, size, profile, scramble, solution, turns: row?.turns ?? turns,
    tps: rate, source: row?.source, undo: values.undo };
});
const write = (file: string, body: unknown) => writeFileSync(file, JSON.stringify(body, null, 2) + '\n', { flag: 'wx' });
const digest = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');

async function render(take: typeof plan[number], temp: string) {
  const { id, seed, fps } = take;
  const [scramble, path] = take.turns
    ? randomTake(id, seed, take.turns) : [take.scramble, take.solution];
  if (!scramble) throw new Error('Missing setup for ' + id);
  const solution = take.undo ? withUndo(id, seed, scramble, path) : path;
  const random = seeded(seed ^ 0xae431);
  const model = compile(id, seed, scramble, solution);
  if (model.steps.length > 720) throw new RangeError('Use shorter clips for local checks');
  const camera = makeCamera(seed, size, profile);
  const raster = buildRenderer(model, size, camera(0));
  const hold = Math.round(fps * .35);
  let start = hold;
  const moves = model.steps.map((step, i) => {
    const speed = profile === 'clear' || profile === 'steady' ? .26 : profile === 'varied' ? .19 : .12;
    const duration = Math.max(3, Math.round(fps * speed * (.76 + random() * .48) * (Math.abs(step.spins[0]?.radians) > 2.7 ? 1.28 : 1)));
    // Jitter the cumulative deadlines to avoid drift over hundreds of moves.
    const next = take.tps ? hold + Math.round(((i + 1) * fps / take.tps) + random() - .5)
      : start + duration + (profile === 'stress' ? 0 : Math.round(fps * (.055 + random() * .085)));
    const pause = take.tps && i + 1 < model.steps.length
      ? Math.min(next - start - 3, Math.round((next - start) * (.1 + .25 * random()))) : 0;
    const end = take.tps ? next - pause : start + duration;
    const move = { token: step.token, startFrame: start, endFrame: end, startSeconds: start / fps, endSeconds: end / fps };
    start = next;
    return move;
  });
  const frameCount = moves.at(-1)!.endFrame + hold + 1;
  const file = join(temp, 'solve.mp4');
  const encoder = spawn('ffmpeg', ['-v','error','-nostdin','-n','-f','rawvideo','-pix_fmt','rgb24','-s',size + 'x' + size,
    '-r',String(fps),'-i','-','-an','-c:v','libx264','-threads','2','-preset','veryfast','-crf',profile === 'stress' ? '26' : '16',
    '-pix_fmt','yuv420p','-movflags','+faststart',file], { stdio: ['pipe', 'ignore', 'inherit'] });
  const close = once(encoder, 'close');
  const frames = [];
  let index = 0;
  try {
    for (let n = 0; n < frameCount; n++) {
      const time = n / fps;
      while (index < moves.length && n >= moves[index].endFrame) index++;
      const move = moves[index], active = move && n >= move.startFrame;
      const u = active ? (n - move.startFrame) / (move.endFrame - move.startFrame) : 0;
      const progress = u * u * (3 - 2 * u);
      const pose = camera(time);
      const { frame, view } = raster(index, progress, pose, time);
      frames.push({ frame: n, seconds: time, move: active ? index : null, progress, view, focal: pose.focal });
      if (profile === 'stress' && active) {
        // Approximate a half-frame exposure using three shutter samples. All
        // samples remain on the same physical arc and on the original clock.
        for (const delta of [-.25, .25]) {
          const q = Math.max(0, Math.min(1, u + delta / (move.endFrame - move.startFrame)));
          const t = time + delta / fps;
          const sample = raster(index, q * q * (3 - 2 * q), camera(t), t).frame;
          const divisor = delta < 0 ? 2 : 3;
          for (let i = 0; i < frame.length; i++) frame[i] += (sample[i] - frame[i]) / divisor;
        }
      }
      if (!encoder.stdin.write(frame)) await once(encoder.stdin, 'drain');
    }
  } finally { encoder.stdin.end(); }
  if ((await close)[0] !== 0) throw new Error('Encoder failed for ' + id);
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error','-show_entries',
    'frame=best_effort_timestamp_time:stream=width,height,codec_type,avg_frame_rate','-of','json',file], { encoding: 'utf8', maxBuffer: 8192 * 1024 }));
  if (probe.streams.length !== 1 || probe.streams[0].codec_type !== 'video' || probe.streams[0].width !== size ||
    probe.streams[0].height !== size || probe.frames.length !== frameCount ||
    probe.frames.some((f: {best_effort_timestamp_time: string}, n: number) =>
      !(Math.abs(Number(f.best_effort_timestamp_time) - n / fps) < 1e-5))) throw new Error('Encoded timeline mismatch');
  const truth = { schema: 'cuberoot.fast-raster.v1', puzzle: id, seed, size, fps, frameCount, profile, tps: take.tps, solved: model.solved,
    source: take.source, faceConvention: model.faceConvention, scramble: model.initial.map(m => m.token), moves };
  write(join(temp, 'take.json'), truth);
  writeFileSync(join(temp, 'frames.jsonl'), frames.map(v => JSON.stringify(v) + '\n').join(''), { flag: 'wx' });
  const hashes = Object.fromEntries(['solve.mp4','take.json','frames.jsonl'].map(name => [name, digest(join(temp, name))]));
  write(join(temp, 'complete.json'), { frames: frameCount, video: probe.streams[0], hashes });
}

async function run() {
  if (readFileSync(join(job, 'train.lock'), 'utf8') !== String(process.ppid)) throw new Error('Missing monitor');
  for (const tool of ['ffmpeg', 'ffprobe']) execFileSync(tool, ['-version'], { stdio: 'ignore' });
  const request = join(output, 'plan.json');
  if (!values.resume) write(request, plan);
  if (JSON.stringify(JSON.parse(readFileSync(request, 'utf8'))) !== JSON.stringify(plan)) throw new Error('Resume plan changed');
  const scratch = join(root, '.tmp/scratch/recon-fast');
  mkdirSync(scratch, { recursive: true });
  for (const take of plan) {
    const path = join(output, take.id);
    if (existsSync(path)) {
      const { hashes } = JSON.parse(readFileSync(join(path, 'complete.json'), 'utf8'));
      if (!values.resume || ['solve.mp4','take.json','frames.jsonl'].some(n => digest(join(path, n)) !== hashes[n])) {
        throw new Error('Cannot reuse ' + path);
      }
      continue;
    }
    const temp = mkdtempSync(join(scratch, 'take-'));
    try {
      await render(take, temp);
      renameSync(temp, path);
    } finally { rmSync(temp, { recursive: true, force: true }); }
    console.log(new Date().toISOString(), process.pid, path);
  }
  write(join(output, 'index.json'), { schema: 'cuberoot.fast-raster.v1', ids, seed, profile });
}

if (values.worker) await run();
else {
  if (values.resume && (!existsSync(join(output, 'plan.json')) || existsSync(join(output, 'index.json')))) throw new Error('No incomplete run');
  const monitor = values.resume ? output + '-resume-' + Date.now() : output;
  await runLocal(job, monitor, [{ name: 'render', binary: process.execPath, expected: join(output, 'index.json'),
    args: ['--import', import.meta.resolve('tsx'), import.meta.filename, ...process.argv.slice(2), '--group', values.group, '--worker'] }]);
}
