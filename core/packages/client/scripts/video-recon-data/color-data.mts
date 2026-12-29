/** Fixed whole-take split. Never train from reconstruction demos or test video clips.
 * Run from core with node --import tsx packages/client/scripts/video-recon-data/color-data.mts
 * --job <directory under .local-data> --name <unique run> --stage render|train|score|audit.
 * Use --weights TRAIN_RUN when comparing a candidate before updating color-weights.json.
 * --camera fits extra distributions from local, AI-marked train-only clips.
 * --split train|val|audit optionally renders just one partition.
 * --stress warm|cool|variable|jpeg perturbs only the decoded development split.
 * --balance uses the product video correction when scoring and the still
 * variant for isolated real-image checks.
 * --real-check includes sparse local 3x3 labels during a final audit only.
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { runLocal } from './training-monitor.mts';
import { runDirectory } from './sets.mts';

export const dataRoot = resolve(import.meta.dirname, '../../../../../.local-data');
export const synthetic = join(dataRoot, 'recon-synthetic');
type Split = 'train' | 'val' | 'audit';
const renderTakes: [string, Split, number, string, string?, string?][] = [
  ['fto', 'train', 63191, "B' D R U BL' F BR L'"],
  ['minx', 'train', 63192, "R-- D++ U R++ D-- R++ D++ U'"],
  ['sq1', 'train', 63193, '(0,-1) / (3,0) / (0,-3) / (3,3)'],
  ['fto', 'val', 74191, "F R' B U' BR' D BL"],
  ['minx', 'val', 74192, 'R++ D++ R-- D-- U D-- R-- D++'],
  ['sq1', 'val', 74193, '(1,0) / (3,-3) / (-3,3) / (0,3)'],
  ['pyram', 'val', 74194, "B' U' r R L' l U"],
  ['skewb', 'val', 74195, "B L' U' B R' L"],
  ['555', 'val', 74196, "Fw' D2 Rw U' L2 B'"],
  ['666', 'val', 74197, "3Uw B2 Lw' F R' D2"],
  ['777', 'val', 74198, "Rw' U Fw' L 3Dw2 B'"],
  // Change viewing angle via the seed and vary occlusion. Separate pigments
  // from the lighting on the upward face by mixing currently visible faces.
  ['fto', 'train', 85201, "R' U R BR' B L BL' D' U B R", 'b', 'left'],
  ['fto', 'train', 85202, "D F' BL' B BR L' U F R D", 'c', 'right'],
  ['minx', 'train', 85203, "R++ D-- R-- D-- U' R++ D++ R++ D-- U", 'b', 'left'],
  ['minx', 'train', 85204, "R-- D++ R-- D++ R++ D++ U' F' R BL'", 'c', 'right'],
  ['sq1', 'train', 85205, '(0,2) / (3,0) / (0,3) / (3,-3)', 'b', 'left'],
  ['sq1', 'train', 85206, '(4,2) / (0,-3) / (3,3) / (-3,0)', 'c', 'right'],
  ['pyram', 'train', 85207, "u b' R' B L' U B' r' L", 'b'],
  ['skewb', 'train', 85208, "R' U L B R L' B'", 'b'],
  ['222', 'train', 85209, "R' U B F2 D L' U'", 'b'],
  ['444', 'train', 85210, "R Fw D' L2 Rw B' D2", 'b'],
  ['555', 'train', 85211, "Bw R2 D Lw' U2 R B", 'b'],
  ['666', 'train', 85212, "3Rw' F2 Bw L U' Rw", 'b'],
  ['777', 'train', 85213, "3Lw U2 Fw B' R D2", 'b'],
  ['333', 'train', 85214, "R U2 B' L D' F2 R'"],
  ['333', 'train', 85215, "y R2 D F' U B' L", 'b'],
  ['fto', 'audit', 99401, "U' BR F' L D B' R BL' U", 'b'],
  ['minx', 'audit', 99402, "D-- R-- U R++ D++ R-- D++ U'", 'b'],
  ['sq1', 'audit', 99403, '(0,-1) / (0,3) / (3,-3) / (-3,0)', 'b'],
  ['pyram', 'audit', 99404, "l B U R' u L' B'", 'b'],
  ['skewb', 'audit', 99405, "U R' B' U' L R", 'b'],
  ['222', 'audit', 99406, "U B' D F R2 L'", 'b'],
  ['333', 'audit', 99407, "F2 U R' L2 B D'", 'b'],
  ['333', 'audit', 99408, "R U2 L' D' B R'", 'left', 'left'],
  ['444', 'audit', 99409, "Lw D Rw' F R' U", 'b'],
  ['555', 'audit', 99410, "B' Dw U2 Lw' F R", 'b'],
  ['666', 'audit', 99411, "3Fw D L' U2 Bw R'", 'b'],
  ['777', 'audit', 99412, "3Dw R' U Lw F' B2", 'b'],
];
const generated = renderTakes.map(([puzzle, split, seed, scramble, group, hands = 'both']) => ({
  puzzle, split, seed, scramble, hands, name: ['color', split, group, puzzle].filter(Boolean).join('-'),
}));
export function splitTakes(split: Split) {
  // Older 3x3 captures with reused camera seeds are excluded even where
  // their move sequence and labels are distinct from the reference clips.
  const pairs = split === 'audit' ? [] : split === 'train' ? ['grip-333-x', 'grip-333-z']
    : ['grip-pair-222', 'grip-val-333', 'grip-pair-444'];
  return [...pairs.flatMap(pair => ['sim', 'stew'].map(source => pair + '/' + source)),
    ...generated.filter(row => row.split === split).map(row => row.name)];
}

async function main() {
  const { values } = parseArgs({ options: {
    job: { type: 'string' }, stage: { type: 'string' }, name: { type: 'string' }, weights: { type: 'string' },
    camera: { type: 'boolean' }, 'real-check': { type: 'boolean' }, stress: { type: 'string' },
    balance: { type: 'boolean' }, split: { type: 'string' },
  } });
  if (!values.job || !values.name || !values.stage || !['render', 'train', 'score', 'audit'].includes(values.stage))
    throw new Error('Expected --job DIR --name NAME --stage render|train|score|audit');
  if (values.camera && values.stage !== 'train') throw new Error('Use --camera with train');
  if (values.split && (values.stage !== 'render' || !['train','val','audit'].includes(values.split)))
    throw new Error('Use --split train|val|audit with render');
  if (values.stress && (values.stage !== 'score' || !['warm','cool','variable','jpeg'].includes(values.stress)))
    throw new Error('Use --stress warm|cool|variable|jpeg with score');
  if (values['real-check'] && values.stage !== 'audit') throw new Error('Use --real-check with audit');
  if (values.weights && !['score', 'audit'].includes(values.stage)) throw new Error('Use --weights when evaluating only');
  if (values.balance && !['score', 'audit'].includes(values.stage)) throw new Error('Use --balance when evaluating only');
  const job = resolve(dataRoot, values.job);
  if (!job.startsWith(dataRoot + '/')) throw new Error('Store model runs in .local-data/');
  const out = runDirectory(join(job, 'runs'), values.name);
  mkdirSync(job, { recursive: true });
  const task = (name: string, entry: string, args: string[], expected: string) => ({
    name, expected, binary: process.execPath,
    args: ['--import', import.meta.resolve('tsx'), join(import.meta.dirname, entry + '.mts'), ...args],
  });
  if (values.stage !== 'render') {
    const expected = values.stage === 'train' ? 'color-weights.json' : 'score.json';
    const args = [values.stage, out];
    if (values.weights) {
      const run = runDirectory(join(job, 'runs'), values.weights);
      if (!existsSync(join(run, 'completed.json'))) throw new Error('Incomplete training run');
      args.push('--weights', join(run, 'color-weights.json'));
    }
    if (values.camera) args.push('--camera');
    if (values.stress) args.push('--stress', values.stress);
    if (values.balance) args.push('--balance');
    if (values['real-check']) args.push('--real-check');
    await runLocal(job, out, [task(values.stage, 'color-fit', args, join(out, expected))]);
    return;
  }
  const tasks = generated.flatMap(({ puzzle, name, seed, split, scramble, hands }) => {
    if (values.split && values.split !== split) return [];
    const dest = join(synthetic, name), expected = join(dest, 'complete.json');
    if (existsSync(expected)) {
      const take = JSON.parse(readFileSync(join(dest, 'take.json'), 'utf8'));
      if (take.puzzle !== puzzle || take.seed !== seed || take.hands !== hands ||
          take.handSource !== 'stew' || take.scramble.join(' ') !== scramble)
        throw new Error('Existing clip has different parameters: ' + name);
      return [];
    }
    if (existsSync(dest)) throw new Error('Incomplete prior clip: ' + name);
    return [task(name, 'run', ['clip', '--puzzle', puzzle, '--name', name, '--seed', String(seed),
      '--scramble', scramble, '--hand-source', 'stew', '--hands', hands, '--fps', '20',
      '--size', split === 'train' ? '288' : '320', '--frames-per-move', split === 'train' ? '4' : '5',
      '--samples', '6'], expected)];
  });
  if (tasks.length) await runLocal(job, out, tasks);
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main();
