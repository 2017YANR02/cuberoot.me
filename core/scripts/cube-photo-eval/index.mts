import { parseArgs } from 'node:util';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { monitored } from './guard.mts';

const { positionals, values } = parseArgs({ allowPositionals: true, options: {
  session: { type: 'string' }, dataset: { type: 'string' }, name: { type: 'string', default: 'baseline' },
  base: { type: 'string' }, groups: { type: 'string', default: '48' }, seed: { type: 'string', default: '371' },
  size: { type: 'string', default: '3' }, split: { type: 'string', default: 'all' },
  yolo: { type: 'boolean' }, assist: { type: 'boolean' }, monitored: { type: 'boolean' }, 'last-slot': { type: 'boolean' },
} });
const [action] = positionals;
if (!action || action === 'help') {
  console.log(`pnpm photo:eval render --session ID --dataset ID --monitored [--size 3 --groups 48 --seed 371] [--last-slot (2x2 only)]
pnpm photo:eval score  --session ID --dataset ID --monitored [--name baseline --split dev|holdout|all --yolo --assist]
pnpm photo:eval report --session ID --dataset ID [--name experiment --base baseline]
Each group has eight images. Batch mode on macOS requires explicit authorization for monitored runs.`);
  process.exit(0);
}
const id = (value?: string) => {
  if (!value || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(value)) throw Error('Missing or invalid ID');
  return value;
};
const core = resolve(import.meta.dirname, '../..');
const root = resolve(core, '../.local-data/cube-photo-eval', id(values.session));
const dir = resolve(root, id(values.dataset));
const name = id(values.name);
if (/^(manifest|catalog)$/i.test(name)) throw Error('Reserved result name');
if (positionals.length !== 1 || !['render', 'score', 'report'].includes(action)) throw Error('Use photo:eval help');
const lastSlot = !!values['last-slot'];
if (lastSlot && (action !== 'render' || values.size !== '2')) throw Error('Use --last-slot only with render --size 2');
if (action === 'report') {
  const { writeReport } = await import('./report.mts');
  const load = (key: string) => JSON.parse(readFileSync(resolve(dir, id(key) + '.json'), 'utf8'));
  writeReport(dir, name, load(name), values.base ? load(values.base) : undefined);
  console.log(resolve(dir, name + '.html'));
} else {
  const groups = Number(values.groups), size = Number(values.size), seed = Number(values.seed);
  if (!Number.isInteger(groups) || groups < 1 || groups > 1000 || !Number.isSafeInteger(seed)
    || ![2,3,4].includes(size) || !['all', 'dev', 'holdout'].includes(values.split)) throw Error('Invalid options');
  if (!values.monitored) throw Error('Only run with authorization for a monitored batch. See docs/contributing/compute.md');
  mkdirSync(root, { recursive: true });
  const options = { dir, action, groups, seed, size, name, lastSlot, yolo: !!values.yolo, assist: !!values.assist, split: values.split };
  await monitored(root, process.execPath, ['--import', 'tsx', resolve(import.meta.dirname, 'worker.mts'), JSON.stringify(options)], core);
}
