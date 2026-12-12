/** Local, small YOLO Pose comparison. Keep runs, inputs and checkpoints outside the source tree. */
import { existsSync, mkdirSync } from 'node:fs';
import { runLocal } from './training-monitor.mts';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { mixSets, runDirectory } from './sets.mts';

const base = resolve(import.meta.dirname, '../../../../../.local-data/recon-synthetic');
const job = join(base, 'grip-training-333');
const { values } = parseArgs({ options: {
  name: {type: 'string'}, dataset: {type: 'string'}, epochs: {type: 'string', default: '30'},
  size: {type: 'string', default: '224'}, device: {type: 'string', default: 'mps'},
  seed: {type:'string', default:'341'},
  mixed: {type: 'boolean'}, camera: {type: 'boolean'}, 'balance-colors': {type: 'boolean'},
} });
if (!values.name || !values.dataset) throw new Error('Expected --name RUN --dataset SETS');
const dataset = runDirectory(base, values.dataset);
const out = runDirectory(join(job, 'runs'), values.name);
const epochs = Number(values.epochs), size = Number(values.size);
const seed = Number(values.seed);
if (!Number.isSafeInteger(seed) || seed < 0 || seed > 2147483647) throw new Error('Expected a 31-bit nonnegative seed');
if (!Number.isInteger(epochs) || epochs < 1 || epochs > 150 || size % 32 !== 0 || size < 160 || size > 320 ||
    !['cpu', 'mps'].includes(values.device!)) throw new Error('Expected 1–150 epochs, 160–320 px in multiples of 32 and cpu or mps');
if (values.camera && values.mixed) throw new Error('Camera training needs per-source instance masks');
if (values['balance-colors'] && !values.camera) throw new Error('--balance-colors requires --camera');
const binary = join(job, values.camera ? '.venv/bin/python' : '.venv/bin/yolo');
const model = join(job, 'models/yolo11n-pose.pt');
for (const file of [binary, model, ...['stew', 'sim'].map(s => join(dataset, s + '.yaml'))]) {
  if (!existsSync(file)) throw new Error('Missing ' + file);
}
const entry = values.camera ? ['-B', '-u', join(import.meta.dirname, 'camera_train.py')] : ['pose', 'train'];
if (values['balance-colors']) entry.push('--balance-colors');
const args = [...entry, 'model=' + model, 'project=' + out, 'device=' + values.device,
  'epochs=' + epochs, 'imgsz=' + size, 'batch=8', 'workers=0', 'seed=' + seed, 'optimizer=AdamW', 'lr0=0.002',
  'warmup_epochs=2', 'patience=0', 'amp=False', 'cache=False', 'plots=False', 'save=True', 'save_period=10',
  'mosaic=0', 'mixup=0', 'copy_paste=0', 'hsv_h=0', 'hsv_s=0', 'fliplr=0', 'flipud=0', 'scale=0.3', 'translate=0.1'];

const input = values.mixed ? join(job,'mixed-sets',values.name) : dataset;
if (values.mixed) {
  if (existsSync(out)) throw new Error('Choose a new run name');
  mkdirSync(join(job,'mixed-sets'),{recursive:true});
  mixSets(dataset,input);
}
await runLocal(job, out, (values.mixed ? ['mixed'] : ['stew', 'sim']).map(source => ({
  name: source, binary, args: [...args, 'name=' + source, 'data=' + join(input, source + '.yaml')],
  expected: join(out, source, 'weights/best.pt'),
})));
