/** Pixel-only reconstruction benchmark. Run from core. Absolute or relative
 * manifest entries resolve against the manifest's directory, never the cwd.
 * A manifest is a JSON array with { id, event, file, source?, sha256?,
 * scramble?, moves?: string[] | {token,startSeconds?,endSeconds?}[],
 * start?, end?, crop?, transform? }. Per-turn timestamps are source seconds.
 * A missing moves array is deliberately unscored, even with a scramble.
 * Use scrambleOrigin: "derived" for non-independent playback setups.
 * An optional evaluation.json array next to manifest.json accepts
 * {id,sha256,solvedAtEnd?,notation?:'lowcubes'|'simulator',evidence?}.
 * Optional ranges.json annotations bind parentId and sha256 to the whole
 * movie. Their start/end use absolute timestamps. The analyzer never
 * receives those boundaries, the labels or the evaluation metadata.
 * real/eval/answers-sq1.json only fills missing independent labels after
 * matching the original movie SHA, event, ID, filename and scramble.
 * --dense-fps 60|120 requests an additional stream where supported. See
 * video.requestedDenseFps for the request and input.denseFps for actual use.
 * Unsupported selections still run at 30 fps. frameTimes and
 * pixelsSha256 always describe the 30 fps primary stream. denseFrameTimes
 * and densePixelsSha256 cover all selected frames, including the primary.
 * --set public/development-high/manifest-666 selects manifest-666.json.
 * Disjoint reliable portions are scored independently in benchmark-multi-path.mts. */
import { execFileSync, fork } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { build, version as esbuildVersion } from 'esbuild';
import { videoPuzzle } from '../../lib/video-recon/multi/types';
import type { ReviewFrame } from '../../lib/video-recon/multi/decode';
import type { ReviewSampling } from '../../lib/video-recon/multi/review-sampling';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';
import { digest, loadClips, read, root, videoDigest, type Clip } from './benchmark-multi-cases.mts';
import type { Input, Output } from './benchmark-multi-infer.mts';
import { decodeClip, probeClip } from './benchmark-multi-pixels.mts';
import { markdown, summarize, type Attempt, type Mode, type Skipped } from './benchmark-multi-report.mts';
import { scoreResult } from './benchmark-multi-score.mts';

const { values } = parseArgs({ options: {
  name: { type: 'string' }, set: { type: 'string' }, manifest: { type: 'string' },
  group: { type: 'string', default: new Date().toISOString().slice(0, 10).replaceAll('-', '') },
  events: { type: 'string' }, ids: { type: 'string' }, mode: { type: 'string', default: 'both' },
  'dense-fps': { type: 'string' },
  'local-review': { type: 'boolean' },
  resume: { type: 'boolean' }, worker: { type: 'boolean' }, help: { type: 'boolean' },
} });
if (values.help) {
  console.log([
    'cd core',
    'node --import tsx packages/client/scripts/video-recon-data/benchmark-multi.mts --name probe --group 20261228 --set demo,clear --events 222,fto',
    '--set demo (Blender), real, baseline, special, public/corrected-alpha1 or a fast/runs name such as clear, varied, long, undo or stress',
    '--set public/development-high,public/development-high/manifest-666,public/development-minx,real/minx-development',
    '--manifest path/to/manifest.json adds one local evaluation set',
    '--events 222,pyram --ids cr-1370 --mode both|blind|known',
    '--dense-fps 60|120 optional supplemental stream where supported. Other clips retain 30 fps.',
    '--local-review shares the desktop video recognizer resource monitor and lock for a new evaluation set.',
    '--resume continues a stopped, unchanged plan. Completed runs are never replaced.',
  ].join('\n'));
  process.exit(0);
}
const csv = (value?: string) => value === undefined ? [] : [...new Set(value.split(',').map(v => v.trim()))];
const sets = csv(values.set), events = csv(values.events), ids = csv(values.ids);
const manifest = values.manifest && resolve(values.manifest);
const dense = values['dense-fps'];
if (dense !== undefined && dense !== '60' && dense !== '120') throw new Error('Expected --dense-fps 60|120');
const sampling: ReviewSampling | undefined = dense ? { denseFps: dense === '60' ? 60 : 120 } : undefined;
if (sets.includes('manifest')) throw new Error('Use --manifest path');
if (manifest) sets.push('manifest');
if (!values.name || !sets.length || !/^\d{8}$/.test(values.group)) throw new Error('Specify --name and --set or --manifest. See --help');
if (!['both', 'known', 'blind'].includes(values.mode)) throw new Error('Expected --mode both|blind|known');
const modes: Mode[] = values.mode === 'both' ? ['blind', 'known'] : [values.mode as Mode];
const group = join(root, '.local-data/recon-multievent', values.group);
// A desktop batch and an interactive four-layer retry must not run at the same time.
// Both use the existing local reader baseline, stop marker and process lock.
const localReview = values['local-review'];
const job = localReview ? join(root, '.local-data/video-recon/four') : join(group, 'benchmark');
const output = runDirectory(join(localReview ? join(group, 'local-review') : job, 'runs'), values.name);
const file = (name: string) => join(output, name);
const write = (name: string, data: string) => writeFileSync(file(name), data, { flag: 'wx' });
const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
const tsx = import.meta.resolve('tsx');
const artifact = file('analyzer.mjs');
const version = (binary: string, ...args: string[]) =>
  execFileSync(binary, args, { cwd: root, encoding: 'utf8' }).trim().split('\n')[0];

/** Capture only modules that contribute to inference. Changes to the source
 * files cannot replace the imported engine between two attempts. */
async function freezeAnalyzer() {
  const packageResult = await build({
    absWorkingDir: root, entryPoints: [join(import.meta.dirname, 'benchmark-multi-infer.mts')],
    bundle: true, platform: 'node', format: 'esm', target: 'node22', charset: 'utf8',
    loader: { '.wasm': 'binary' }, metafile: true, write: false,
  });
  const [module] = Object.values(packageResult.metafile.outputs);
  if (packageResult.outputFiles.length !== 1 || module.imports.some(i => !isBuiltin(i.path))) {
    throw new Error('Expected one standalone analyzer with no external dependencies');
  }
  const inputs = Object.entries(module.inputs).filter(([, part]) => part.bytesInOutput > 0);
  const modules = Object.fromEntries(inputs.map(([path, part]) => [path, { ...part, sha256: digest(resolve(root, path)) }]));
  writeFileSync(artifact, packageResult.outputFiles[0].contents, { flag: 'wx' });
  return { file: 'analyzer.mjs', sha256: digest(artifact), esbuildVersion, modules };
}

function harnessHashes() {
  const recon = resolve(import.meta.dirname, '../../lib/video-recon');
  const paths = [
    ...['', '-cases', '-pixels', '-report', '-score', '-path'].map(s => join(import.meta.dirname, 'benchmark-multi' + s + '.mts')),
    ...['geometry.ts', 'cube-geometry.ts', 'poly-geometry.ts', 'poly-geometry.generated.json',
      'sq1-geometry.ts', 'sq1-geometry-caps.generated.json', 'review-sampling.ts', 'puzzles.ts', 'types.ts'].map(s => join(recon, 'multi', s)),
    join(recon, 'engine/frame-stream.ts'), join(recon, 'engine/source-crop.ts'),
    fileURLToPath(import.meta.resolve('@cuberoot/shared/recon-completion')),
    fileURLToPath(import.meta.resolve('@cuberoot/shared/kilominx-notation')),
  ];
  return Object.fromEntries(paths.map(p => [relative(root, p), digest(p)]));
}

async function analyze(clip: Clip, mode: Mode, plan: ReturnType<typeof probeClip>, probeMs: number,
                       analyzerSha256: string): Promise<Attempt> {
  if (digest(artifact) !== analyzerSha256) throw new Error('Analyzer checksum mismatch');
  const at = new Date().toISOString();
  const input: Input = { event: clip.event, duration: plan.info.end - plan.info.start,
    scramble: mode === 'known' ? clip.scramble : '', ...plan.sampling };
  const start = performance.now();
  const child = fork(artifact, [], {
    execArgv: ['--max-old-space-size=2048'], serialization: 'advanced',
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  });
  let response: Output | undefined;
  let failure: Error | undefined;
  child.on('error', error => { failure = error; });
  child.once('message', (reply: Output) => { response = reply; });
  const closed = new Promise<number | null>(done => child.once('close', done));
  const send = (message: Input | ReviewFrame | 'end') => new Promise<void>((done, fail) => {
    if (!child.connected) return fail(failure ?? new Error('Analyzer disconnected'));
    child.send(message, error => error ? fail(error) : done());
  });
  try {
    // No paths, IDs, labels, reference timing, sampling plan or video metadata on IPC.
    await send(input);
    const decoded = await decodeClip(resolve(root, clip.file), plan, send);
    await send('end');
    const exit = await closed;
    const wallMs = performance.now() - start;
    if (failure || exit !== 0 || !response) throw failure ?? new Error('Analyzer exited without a result, code ' + exit);
    const { result } = response;
    if (result.event !== clip.event || result.puzzle !== videoPuzzle(clip.event)) throw new Error('Wrong result event');
    const sequences = [result.moves, ...(result.additionalSegments?.map(s => s.moves) ?? [])];
    if (sequences.some(seq => seq.some((m, i) => !m.token.trim() || !Number.isFinite(m.start) || !Number.isFinite(m.end) ||
        m.start < 0 || m.end < m.start || i && m.start < seq[i - 1].start))) throw new Error('Malformed prediction');
    const score = await scoreResult(result, clip.scramble, clip.truth, clip.evaluation);
    return { ...clip, mode, at, input, analyzerSha256, video: { ...plan.info, ...decoded }, probeMs, wallMs, ...response, score };
  } finally {
    if (child.exitCode === null && !child.signalCode) child.kill();
  }
}

async function evaluate() {
  if (readFileSync(join(job, 'train.lock'), 'utf8') !== String(process.ppid)) throw new Error('Use the resource monitor');
  const clips = await loadClips(group, sets, events, ids, manifest);
  const analyzer = values.resume
    ? read<{ analyzer: Awaited<ReturnType<typeof freezeAnalyzer>> }>(file('plan.json')).analyzer
    : await freezeAnalyzer();
  if (!analyzer || digest(artifact) !== analyzer.sha256) throw new Error('Missing or changed analyzer artifact');
  const plan = {
    name: values.name!, group: values.group, modes, sets, events, ids, clips, sampling,
    gitHead: version('git', 'rev-parse', 'HEAD'), node: process.version, arch: process.arch,
    ffmpeg: version('ffmpeg', '-version'), ffprobe: version('ffprobe', '-version'), analyzer, hashes: harnessHashes(),
  };
  const results = file('results.jsonl');
  const rows: Attempt[] = [];
  if (values.resume) {
    if (readFileSync(file('plan.json'), 'utf8') !== json(plan)) throw new Error('Inputs or code changed, use a new name');
    if (existsSync(results)) {
      for (const line of readFileSync(results, 'utf8').split('\n').filter(Boolean)) {
        const row: Attempt = JSON.parse(line);
        const match = (c: Clip) => c.set === row.set && c.id === row.id;
        const clip = clips.find(match);
        if (!clip || !modes.includes(row.mode) || rows.some(a => match(a) && a.mode === row.mode) ||
            row.sha256 !== clip.sha256 || row.manifestSha256 !== clip.manifestSha256 || row.analyzerSha256 !== analyzer.sha256 ||
            row.input.scramble !== (row.mode === 'known' ? clip.scramble : '')) throw new Error('Conflicting checkpoint');
        rows.push(row);
      }
    }
  } else {
    write('plan.json', json(plan));
    write('results.jsonl', '');
  }
  const skipped: Skipped[] = [];
  for (const clip of clips) {
    const existing = rows.filter(row => row.set === clip.set && row.id === clip.id);
    const remaining = modes.filter(mode => !existing.some(a => a.mode === mode));
    if (remaining.includes('known') && !clip.scramble) skipped.push({
      set: clip.set, id: clip.id, mode: 'known', reason: clip.scrambleOrigin === 'derived' ? 'derived-scramble' : 'no-scramble',
    });
    const active = remaining.filter(mode => mode === 'blind' || clip.scramble);
    if (!active.length) continue;
    const t = performance.now();
    const probe = probeClip(resolve(root, clip.file), clip.selection, sampling && { ...sampling, event: clip.event });
    if (sampling) console.log(clip.set, clip.id, 'requested', sampling.denseFps, 'fps',
      probe.sampling ? 'supplemental stream enabled' : 'primary only, unsupported event or selection duration');
    const probeMs = performance.now() - t;
    if (clip.expectedFrames !== undefined && clip.expectedFrames !== probe.info.sourceFrames) throw new Error('Wrong frame count ' + clip.file);
    let pixelsSha256 = existing[0]?.video.pixelsSha256;
    let densePixelsSha256 = existing[0]?.video.densePixelsSha256;
    for (const mode of active) {
      console.log(new Date().toISOString(), clip.set, clip.id, mode, 'start');
      const row = await analyze(clip, mode, probe, probeMs, analyzer.sha256);
      if (pixelsSha256 && (pixelsSha256 !== row.video.pixelsSha256 || densePixelsSha256 !== row.video.densePixelsSha256)) {
        throw new Error('Pixels changed across modes');
      }
      if (await videoDigest(resolve(root, clip.file)) !== clip.sha256) throw new Error('Video changed while decoding ' + clip.id);
      pixelsSha256 = row.video.pixelsSha256;
      densePixelsSha256 = row.video.densePixelsSha256;
      appendFileSync(results, JSON.stringify(row) + '\n');
      rows.push(row);
      console.log(row.result.status, row.result.issue ?? '', row.score.alignment?.matched ?? '-', '/', row.truth?.length ?? '-',
        'wall', Math.round(row.wallMs), 'ms');
    }
  }
  if (digest(artifact) !== analyzer.sha256) throw new Error('Analyzer changed, discard this run');
  write('report.json', json({ name: plan.name, finished: new Date().toISOString(), analyzer,
    summary: summarize(rows), skipped, results: rows }));
  write('report.md', markdown(plan.name, rows, skipped));
}

if (values.worker) {
  await evaluate();
} else {
  if (values.resume && (!existsSync(file('plan.json')) || existsSync(file('report.json')))) throw new Error('Expected an unfinished plan');
  const monitor = values.resume ? output + '-resume-' + Date.now() : output;
  if (localReview) mkdirSync(join(group, 'local-review/runs'), { recursive: true });
  const args = ['--import', tsx, import.meta.filename, '--group', values.group, '--name', values.name, '--mode', values.mode, '--worker'];
  if (values.set) args.push('--set', values.set);
  if (values.events) args.push('--events', values.events);
  if (values.ids) args.push('--ids', values.ids);
  if (localReview) args.push('--local-review');
  if (dense) args.push('--dense-fps', dense);
  if (manifest) args.push('--manifest', manifest);
  if (values.resume) args.push('--resume');
  await runLocal(job, monitor, [{ name: 'benchmark', binary: process.execPath, expected: file('report.md'), args }]);
  console.log(file('report.md'));
}
