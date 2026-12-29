#!/usr/bin/env node
/**
 * From core/, print the web framing, check the saved company
 * scene, or take a few 16:9 stills. No screen capture or scene save is used.
 *
 * pnpm exec tsx ../design/space/scripts/x5_walkthrough.mts --plan --times 0,22.313,47.56
 * pnpm exec tsx ../design/space/scripts/x5_walkthrough.mts --check
 * pnpm exec tsx ../design/space/scripts/x5_walkthrough.mts --times 0,22.313,47.56 --width 640 --samples 4
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { sampleX5Walkthrough, X5_WALKTHROUGH_DURATION } from '../../../core/packages/client/app/[lang]/space/space-x5-walkthrough.ts';

const { values } = parseArgs({ options: {
  plan: { type: 'boolean' }, check: { type: 'boolean' },
  times: { type: 'string', default: '0' },
  width: { type: 'string', default: '640' },
  samples: { type: 'string', default: '4' },
  blender: { type: 'string' },
} });
const times = values.times.split(',').map(value => value.trim() ? Number(value) : NaN);
if (times.some(t => !Number.isFinite(t) || t < 0 || t > X5_WALKTHROUGH_DURATION)) {
  throw new Error(`--times takes comma-separated seconds from 0 to ${X5_WALKTHROUGH_DURATION}`);
}
const width = Number(values.width), samples = Number(values.samples);
if (!Number.isInteger(width) || width <= 0 || width % 16 || !Number.isInteger(samples) || samples <= 0) {
  throw new Error('Use a positive multiple of 16 for --width and a positive integer for --samples');
}
// Check both samplers between keys, including the full turns beyond -180°.
if (values.check && !values.plan) {
  for (let t = .25; t < X5_WALKTHROUGH_DURATION; t += .25) times.push(t);
  times.push(X5_WALKTHROUGH_DURATION);
}
const shots = times.map(seconds => ({ seconds, ...sampleX5Walkthrough(seconds) }));
if (values.plan) {
  console.log(JSON.stringify({ width, height: width * 9 / 16, samples, shots }, null, 2));
  process.exit(0);
}

const repo = resolve(import.meta.dirname, '../../..');
const source = join(repo, 'design/space/scenes/company-original.blend');
const volume = '/System/Volumes/Data';
const internal = execFileSync('plutil', ['-extract', 'Internal', 'raw', '-'], {
  input: execFileSync('diskutil', ['info', '-plist', volume]), encoding: 'utf8',
}).trim();
if (execFileSync('sysctl', ['-n', 'hw.model'], { encoding: 'utf8' }).trim() !== 'Mac17,10'
  || internal !== 'true' || repo !== join(homedir(), 'Developer/cuberoot.me')
  || realpathSync(source) !== source || statSync(source).dev !== statSync(volume).dev) {
  throw new Error('Use the MacBook Pro internal company-original source');
}
const app = join(homedir(), 'Applications/Blender 5.3.1.app/Contents/MacOS/Blender');
const blender = values.blender ?? process.env.CUBEROOT_BLENDER ?? (existsSync(app) ? app : 'blender');
const fingerprint = () => createHash('sha256').update(readFileSync(source)).digest('hex');
const before = fingerprint();
const result = spawnSync(blender, [
  '--background', '--factory-startup', '--disable-autoexec', source, '--threads', '2',
  '--python-exit-code', '1', '--python', join(import.meta.dirname, 'x5_walkthrough.py'), '--',
  JSON.stringify({ shots, width, samples, check: !!values.check }),
], { cwd: repo, stdio: 'inherit' });
if (before !== fingerprint()) throw new Error('Company source changed during preview. Recheck the saved revision.');
if (result.error) throw result.error;
if (result.status !== 0) throw new Error(`Blender preview failed (${result.signal ?? result.status})`);
console.log(`SPACE_X5_SOURCE ${before}`);
