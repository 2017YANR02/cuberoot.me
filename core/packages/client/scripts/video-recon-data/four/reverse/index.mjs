/** Reverse 4x4 candidates from measured colour fields.
 * Inputs never include a scramble, move list or stage positions. Frame indices
 * use the extracted fields. The caller maps them back to the original PTS.
 */
import { assert, fs, path, run, parent, digest, hash, compileReverse, searchPath, pickupPath } from './host.mjs';
export { compileReverse } from './host.mjs';
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const solved = Array.from({ length: 6 }, (_, i) => String(i).repeat(16)).join('');

export function reverseGuide({ root, file }) {
  const { frames } = json(path.join(root, 'selection.json'));
  const { measured, size, boxes } = json(path.join(root, 'boxes.json'));
  assert.equal(frames, measured.length);
  assert.equal(frames, boxes.length);
  const text = measured.map(([cx, cy, span], i) => {
    const [x, y, n] = boxes[i];
    const row = [(cx - x) * size / n, (cy - y) * size / n, span * size / n];
    assert(row.every(Number.isFinite) && row[2] > 0);
    return row.join(' ');
  }).join('\n') + '\n';
  fs.writeFileSync(file, text, { flag: 'wx' });
  return file;
}

const defaults = {
  SLOW: '1.3', EARLY: '.25', PACEFACTOR: '1.3', HULL: '1.5', SIDE: '1.06',
  PACE: '5', SCALE: '.7', WEIGHT: '32', CAP: '6', HIDDEN: '.1', ROT: '1',
  SLIP: '12', FALL: '4.5', SIDEWIDE: '.9',
};
const numeric = new Set([...Object.keys(defaults), 'EARLYDELAY', 'GAIN', 'PERSIST', 'CROSS', 'SLOTS',
  'BREAK', 'REDUCED', 'SIDEAWAY', 'BACKWARDS', 'DISRUPT', 'LOSS', 'OFFSET']);
const programs = /^(?:any|pll|parity|full|oll)(?:,(?:any|pll|parity|full|oll)){0,5}$/;

/** Single, bounded search. A non-solved drop is opt-in and is deliberately
 * returned as a separate observation, never as a solved reverse track.
 * limit can be a number or a function of the measured final frame index. */
export async function inferReverse({
  root, out, tracker, four = parent, view = 'follow', key = 'inverse',
  mask = path.join(root, view + '.bin'), shape = path.join(root, 'shape.txt'),
  catalog = path.join(four, 'catalog.txt'), guide,
  detector = 'direct',
  pickup = false, rate, exactRate = false, frames, limit, beam = 452, camera = 30, style = 3,
  costs = [.65, 2, 5, .27, 1.35, .8, 1.6, 15], phases = 'any,oll', env = {}, log = () => {},
}) {
  assert(['direct', 'release'].includes(detector));
  assert.equal(view, 'follow');
  assert(/^[a-z0-9_-]+$/i.test(key) && programs.test(phases));
  assert(costs.length === 8 && costs.every(Number.isFinite));
  assert(Number.isInteger(beam) && beam > 0 && beam <= 512);
  assert(Number.isInteger(camera) && camera > 0 && camera <= 64);
  assert(Number.isInteger(style) && style >= 0 && style <= 6);
  const location = path.resolve(out);
  fs.mkdirSync(location, { recursive: true });
  const prefix = path.join(location, key);
  const anchor = prefix + '.anchor';
  const file = prefix + '.dat';
  const record = prefix + '.json';
  assert(![anchor, file, record].some(f => fs.existsSync(f)), 'Use a fresh output key');
  if (!frames) frames = json(path.join(root, 'selection.json')).frames;
  if (!rate) {
    const { start, end } = json(path.join(root, 'source.json'));
    rate = frames / (end - start) / 25;
  }
  assert(Number.isInteger(frames) && frames >= 38 && frames <= 2400);
  assert(Number.isFinite(rate) && rate > 0);
  const exe = tracker || await compileReverse({ destination: path.join(location, 'bin'), four });
  if (!guide) guide = reverseGuide({ root, file: prefix + '.guide' });
  const base = { PATH: searchPath, OMP_NUM_THREADS: '1', GUIDE: guide };
  const params = { ...base, ...defaults, RATE: exactRate ? String(rate) : rate.toFixed(5), PHASES: phases };
  for (const [k, v] of Object.entries(env)) {
    assert(numeric.has(k) && Number.isFinite(Number(v)), 'Unsupported reverse option ' + k);
    if (k === 'ROT' && Number(v) === 0) delete params[k];
    else params[k] = String(v);
  }
  const started = Date.now();
  const finishEnv = detector === 'release' ? { ...base, DROP: '1' } : base;
  const finish = await run(exe, ['finish-motion', shape, mask, anchor], { env: finishEnv });
  const seed = fs.readFileSync(anchor, 'utf8').trim().split(/\s+/);
  const last = Number(seed[0]);
  assert(seed.length === 15 && Number.isInteger(last) && last >= 0 && last < frames);
  assert(seed.slice(1, 14).map(Number).every(Number.isFinite));
  assert(/^[0-5]{96}$/.test(seed.at(-1)));
  const finishedSolved = seed.at(-1) === solved;
  assert(finishedSolved || detector === 'release');
  const requested = typeof limit === 'function' ? limit(last) : limit ?? last + 1;
  log('reverse-finish', { last, detector, finishedSolved, summary: finish.stdout.trim() });
  if (requested == null || requested <= 0) return;
  assert(Number.isInteger(requested));
  const span = Math.min(requested, last + 1);
  if (pickup) {
    assert(span === last + 1, 'A pickup search requires a complete reverse pass');
    params.BRANCHES = '0 2 4 8';
  }
  const args = ['perm', shape, mask, beam, span, camera, style, 'reverse',
    prefix, ...costs, anchor, catalog].map(String);
  const { stderr } = await run(exe, args, { env: params });
  let opening;
  if (pickup) {
    opening = await pickupPath({ prefix, exe, shape, guide, field: mask, rate, four, log, branches: params.BRANCHES });
  }
  const data = fs.readFileSync(file, 'utf8');
  const lines = data.trim().split('\n');
  assert.equal(lines.length, span);
  assert.equal(lines[0].split(' ').at(-1), seed.at(-1));
  let fit = 0;
  for (const [i, line] of lines.entries()) {
    const row = line.split(/\s+/);
    assert(row.length === 23 && +row[0] === last - i && /^[0-5]{96}$/.test(row[22]));
    assert(Number.isFinite(+row[3]));
    fit += +row[3];
  }
  fit /= span;
  const proof = { key, opening, view, reverse: true, detector, finishedSolved, last, span, fit, costs,
    beam, camera, style, params, evidence: { tracker: await digest(exe), catalogue: await digest(catalog),
      shape: await digest(shape), mask: await digest(mask), guide: await digest(guide),
      anchor: await digest(anchor) },
    digest: hash(data), ms: Date.now() - started };
  fs.writeFileSync(record, JSON.stringify(proof, null, 2), { flag: 'wx' });
  log('reverse-track', { last, span, fit, summary: stderr.trim() });
  const result = { key, opening, view, file, record, anchor, fit, last, finishedSolved };
  if (!finishedSolved) {
    const [drop, index, token] = fs.readFileSync(anchor + '.release', 'utf8').trim().split(/\s+/);
    assert(+index === last && +drop > last && +drop < frames && /^[URFDLB]2?'?$/.test(token));
    return { ...result, release: { drop: +drop, offset: token, colors: seed.at(-1), lines } };
  }
  return { ...result, reverse: true, lines };
}
