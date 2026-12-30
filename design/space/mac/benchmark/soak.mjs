// Run the signed local game in place. No changes to its bundle or saved game.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
process.chdir(root);
const { values: options } = parseArgs({ options: {
  app: { type: 'string', default: '.local-data/space/mac/魔方空间.app' },
  out: { type: 'string', default: '.local-data/space/mac-soak' },
  smoke: { type: 'boolean', default: false },
  rain: { type: 'boolean', default: false },
  'active-seconds': { type: 'string' },
} });
if (options.rain) options.smoke = true;
const activeSeconds = Number(options['active-seconds'] ?? '900');
if (!Number.isSafeInteger(activeSeconds) || activeSeconds < 900 || activeSeconds >= 1080 ||
    (options.smoke && options['active-seconds'] !== undefined))
  throw Error('Use --active-seconds only for long runs, from 900 to 1079 s.');
const targetMs = options.smoke ? 0 : activeSeconds * 1000;
const hostSeconds = options.rain ? 285 : options.smoke ? 210 : 180 + Math.floor(17 * activeSeconds / 10);
const base = realpathSync('.local-data/space') + '/';
const app = realpathSync(options.app);
if (!app.startsWith(base) || !app.endsWith('/魔方空间.app') || !resolve(options.out).startsWith(base))
  throw Error('Use the local space package and evidence directory.');
const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();
// A locked session stops WebKit animation frames before the first visit. Do
// not spend a full launch on a test that cannot yield a visible measurement.
// Keep session data out of the report. Visibility is still checked on every sample.
function screenLocked() {
  const check = spawnSync('/usr/sbin/ioreg', ['-l', '-d', '1', '-w0'], { encoding: 'utf8' });
  return check.status === 0 && /"CGSSessionScreenIsLocked"\s*=\s*Yes\b/.test(check.stdout);
}
if (screenLocked()) throw Error('Mac screen locked. The WebKit play test needs a visible window.');
run('codesign', '--verify', '--deep', '--strict', app);
const code = spawnSync('codesign', ['--display', '--verbose=4', app], { encoding: 'utf8' }).stderr;
if (!code.includes('Identifier=me.cuberoot.space.local\n')) throw Error('Unexpected application identifier');
const resources = join(app, 'Contents/Resources');
const manifest = readFileSync(join(resources, 'World/assets/space/shanghai-stream/index.json'));
const hash = value => createHash('sha256').update(value).digest('hex');
const pack = JSON.parse(manifest);
const metadata = {
  ...(options.rain ? { rain: true } : {}),
  app, smoke: options.smoke, targetMs, hostSeconds, utc: new Date().toISOString(), platform: run('sysctl', '-n', 'hw.model'),
  git: run('git', 'rev-parse', 'HEAD'), code: code.match(/^CDHash=(.+)$/m)?.[1],
  source: pack.source, revision: pack.lineage?.revision ?? pack.source,
  tiles: pack.tiles.length, base: pack.base.sha256, manifest: hash(manifest),
  script: hash(readFileSync(join(resources, 'soak.js'))),
  runner: hash(readFileSync(fileURLToPath(import.meta.url))),
  vmProbe: hash(readFileSync(join(root, 'design/space/mac/benchmark/vm-pages.c'))),
};
if (metadata.script !== hash(readFileSync(new URL('./soak.js', import.meta.url))))
  throw Error('The bundled route changed. Rebuild the app before running this test.');
mkdirSync(options.out, { recursive: true });
if (!realpathSync(options.out).startsWith(base)) throw Error('Evidence directory escapes local space');
const out = mkdtempSync(join(options.out, options.rain ? 'rain-' : options.smoke ? 'check-' : 'game-'));
console.log(out);
const save = (name, data) => writeFileSync(join(out, name + '.json'), JSON.stringify(data, null, 2) + '\n');
save('version', metadata);

// Build outside the bundle. Older SDKs and kernels retain the vm_stat guard.
function vmProbe() {
  const folder = join(root, '.tmp/cache');
  mkdirSync(folder, { recursive: true });
  const dir = mkdtempSync(join(folder, 'space-vm-'));
  process.once('exit', () => rmSync(dir, { recursive: true, force: true }));
  const probe = join(dir, 'vm-pages');
  const build = spawnSync('/usr/bin/xcrun', ['clang', '-O2',
    join(root, 'design/space/mac/benchmark/vm-pages.c'), '-o', probe]);
  return build.status === 0 ? probe : undefined;
}
const probe = vmProbe();
function pages() {
  if (probe) {
    const result = spawnSync(probe, [], { encoding: 'utf8' });
    if (result.status === 0) {
      const { bytes, freePages, purgeablePages, swapouts, inactive, inactiveFile, fileBacked,
        speculative, cacheFloor } = JSON.parse(result.stdout);
      // Count only inactive files above the kernel's file-cache target.
      // Retain the 25% cap. Do not count speculative or purgeable pages twice.
      const excess = Math.max(0, fileBacked - speculative - cacheFloor);
      const allowance = Math.min(inactiveFile, inactive, Math.floor(fileBacked / 4), excess);
      return { vmSource: 'mach', pageBytes: bytes, inactive: inactive * bytes,
        swapouts, free: freePages * bytes, purgeable: purgeablePages * bytes,
        cacheAllowance: allowance * bytes, inactiveFile: inactiveFile * bytes,
        fileBacked: fileBacked * bytes, cacheFloor: cacheFloor * bytes, speculative: speculative * bytes };
    }
  }
  const stats = run('vm_stat');
  const read = regex => {
    const match = stats.match(regex);
    if (!match) throw Error('Invalid vm_stat');
    return Number(match[1]);
  };
  const bytes = read(/page size of (\d+) bytes/);
  const free = read(/^Pages free:\s+(\d+)/m) * bytes;
  // macOS can keep previously read city tiles in the file cache after an
  // app exits. Estimate the overlap that remains even if
  // every anonymous page were inactive. Never add purgeable pages again.
  const inactive = read(/^Pages inactive:\s+(\d+)/m);
  const anonymous = read(/^Anonymous pages:\s+(\d+)/m);
  const fileBacked = read(/^File-backed pages:\s+(\d+)/m);
  const purgeable = read(/^Pages purgeable:\s+(\d+)/m) * bytes;
  const cacheAllowance = Math.max(0, Math.min(inactive - anonymous, Math.floor(fileBacked / 4))) * bytes;
  return { vmSource: 'vm_stat', swapouts: read(/^Swapouts:\s+(\d+)/m), free, purgeable, cacheAllowance,
    pageBytes: bytes, inactive: inactive * bytes, anonymous: anonymous * bytes, fileBacked: fileBacked * bytes };
}
function system() {
  const sample = pages();
  const {free, purgeable, cacheAllowance} = sample;
  if (!Object.values(sample).every(v => typeof v === 'string' || (Number.isSafeInteger(v) && v >= 0)))
    throw Error('Invalid VM sample');
  return {
    boot: run('sysctl', '-n', 'kern.boottime'),
    pressure: Number(run('sysctl', '-n', 'kern.memorystatus_vm_pressure_level')),
    ...sample, headroom: free + Math.max(cacheAllowance, purgeable),
  };
}
const initial = system();
save('initial', initial);
if (initial.pressure !== 1 || initial.headroom < 12 * 2 ** 30)
  throw Error(`Insufficient headroom for WKWebView (${(initial.headroom/2**30).toFixed(2)} GiB, pressure ${initial.pressure})`);
const rss = () => run('ps', '-axo', 'pid=,rss=,comm=').split('\n')
  .map(row => row.trim().split(/\s+/)).filter(row => row.length >= 3);
const webkit = row => /\/com\.apple\.WebKit\.(WebContent|GPU|Networking)$/.test(row.at(-1));
const prior = new Set(rss().filter(webkit).map(row => row[0]));
// A different WebKit app can open halfway through a longer measurement.
// Keep both the launch cohort and the conservative all-new-process estimate.
const launchPids = new Set();
const start = performance.now();
const child = spawn(join(app, 'Contents/MacOS/CubeSpace'),
  [options.smoke ? '--space-soak-smoke' : '--space-soak'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, SPACE_SOAK_ACTIVE_SECONDS: String(activeSeconds), SPACE_SOAK_RAIN: options.rain ? '1' : '0' },
  });
const issues = new Set(), frames = [], samples = [], visits = [], times = [], trips = [];
const images = new Set(), marks = new Set(), focusEvents = [], pauseSteps = [];
let host, launch, finish, lastRecord = start;
const stop = reason => {
  issues.add(reason);
  child.kill('SIGTERM');
};
const timer = setInterval(() => {
  try {
    const s = system(), rows = rss(), wallMs = performance.now() - start;
    const hostKiB = Number(rows.find(row => Number(row[0]) === child.pid)?.[1] ?? 0);
    const helpers = rows.filter(row => webkit(row) && !prior.has(row[0]));
    if (!launch || !launchPids.size) for (const row of helpers) launchPids.add(row[0]);
    const webkitKiB = helpers.reduce((n, r) => n + Number(r[1]), 0);
    const own = helpers.filter(r => launchPids.has(r[0]));
    const launchKiB = own.reduce((n, r) => n + Number(r[1]), 0);
    // The benchmark has one nonpersistent WebView on one origin. Keep the
    // entire launch cohort, including simultaneous launches. If any helper
    // is missing or replaced, fall back to the larger estimate.
    const intact = own.length === launchPids.size && new Set(own.map(row => row.at(-1))).size === 3;
    const budgetKiB = hostKiB + (intact ? launchKiB : webkitKiB);
    times.push({ wallMs, ...s, hostKiB, webkitKiB, launchKiB, budgetKiB });
    appendFileSync(join(out, 'memory.jsonl'), JSON.stringify(times.at(-1)) + '\n');
    const reasons = [];
    if (s.vmSource !== initial.vmSource) reasons.push('vm-source');
    if (s.boot !== initial.boot) reasons.push('boot');
    if (s.swapouts !== initial.swapouts) reasons.push('swapouts');
    if (s.pressure !== 1) reasons.push('pressure');
    if (s.headroom < 2 * 2 ** 30) reasons.push('headroom');
    if (hostKiB >= 8 * 2 ** 20) reasons.push('host-rss');
    if (budgetKiB >= 16 * 2 ** 20) reasons.push('combined-rss');
    if (reasons.length) {
      const firstStop = !issues.has('Host memory protection');
      stop('Host memory protection');
      if (firstStop) save('memory-stop', { reasons, sample: times.length, wallMs,
        headroom: s.headroom, hostKiB, budgetKiB });
      return;
    }
    if (wallMs > (hostSeconds + 10) * 1000 ||
        performance.now() - lastRecord > (launch ? 15000 : 110000)) stop('Game stopped responding');
  } catch (error) { stop(String(error)); }
}, 2000);
process.once('SIGINT', () => stop('Interrupted'));
process.once('SIGTERM', () => stop('Terminated'));
child.stderr.on('data', data => appendFileSync(join(out, 'host.log'), data));
child.on('error', error => issues.add(String(error)));
const closed = new Promise(resolve => child.once('close', (exit, signal) => resolve({ exit, signal })));
for await (const line of createInterface({ input: child.stdout })) {
  try {
    const message = JSON.parse(line);
    const { event, name, state } = message;
    lastRecord = performance.now();
    if (event === 'image') {
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(name) || !marks.has(name)) throw Error('Unknown capture');
      const data = Buffer.from(message.jpeg, 'base64');
      if (data.length < 10000 || data[0] !== 255 || data[1] !== 216) throw Error('Invalid snapshot ' + name);
      writeFileSync(join(out, name + '.jpg'), data);
      images.add(name);
      continue;
    }
    appendFileSync(join(out, 'events.jsonl'), line + '\n');
    if (event === 'host') host = message;
    if (event === 'failure') issues.add(message.reason);
    if (event === 'ready') {
      if (launch) issues.add('Scene reloaded');
      launch = message;
      launch.wallMs = performance.now() - start;
    }
    if (event === 'mark') marks.add(name);
    if (event === 'visit') visits.push(message);
    if (event === 'travel') trips.push(message);
    if (event === 'pause-step') pauseSteps.push(message);
    if (event === 'page-focus' || event === 'page-blur') focusEvents.push(message);
    if (event === 'done') finish = message;
    if (state) {
      if (message.visible !== true || state.hidden || !state.viewport) {
        if (!issues.has('Viewport not visible') && screenLocked()) stop('Mac screen locked during play');
        issues.add('Viewport not visible');
      }
      if (message.keyWindow) issues.add('Window took keyboard focus');
      if (state.glError !== 0 || state.crossing || state.pressure !== 'normal' || state.streamIssue)
        issues.add('Invalid render state');
    }
    if (event === 'sample') {
      samples.push(state);
      frames.push(...message.records);
      if ((state.frames !== frames.length + 1 && !(state.frames === 0 && !frames.length)) ||
          frames.at(-1)?.[0] > message.ms) issues.add('Frame count or time mismatch');
    } else console.log(event, name ?? message.view ?? message.reason ?? '', Math.round(message.ms ?? 0));
  } catch (error) { stop('Invalid measurement: ' + error); }
}
const processResult = await closed;
clearInterval(timer);
const finalMemory = system();
save('final-memory', finalMemory);
const requiredModes = ['walk', 'swim', 'ship', 'bike', 'motorcycle', 'car', 'drone'];
const verify = (condition, name) => { if (!condition) issues.add(name); };
verify(processResult.exit === 0 && host && launch && finish && host.smoke === options.smoke, 'Incomplete game run');
verify(times.length && finalMemory.vmSource === initial.vmSource &&
  finalMemory.boot === initial.boot && finalMemory.swapouts === initial.swapouts &&
  finalMemory.pressure === 1 && finalMemory.headroom >= 2 * 2 ** 30, 'Missing or unsafe memory trace');
verify(launch?.source === metadata.source && launch?.revision === metadata.revision &&
  launch?.state.tiles === metadata.tiles, 'Incorrect scene source');
verify(finish?.elapsed >= (options.smoke ? 0 : 900000) && finish.elapsed <= performance.now() - start, 'Invalid duration');
verify(images.size === marks.size && ['shore', 'swimming', 'ashore', 'sailing', 'disembarked', 'carrier', 'on-foot',
  'night-huangpu', 'night-westBundLuminaDoor', 'night-tankMeadow', 'night-waibaidu',
  'depth-whiteMagnolia', 'depth-whiteMagnoliaWindow', 'bridge-waibaiduPier']
  .every(m => images.has(m)),
  'Missing snapshots');
verify(samples.some(s => s.weather === 'rain' && s.time === '19:25') && samples.some(s => s.weather === 'sunny' &&
  s.time === '10:45'), 'Weather or clock did not switch');
verify(samples.some(s => s.strokes > 0 && s.near <= .0241), 'Incomplete swim');
verify(['star', 'antonis'].every(k => samples.some(s => s.ship === k && s.speed > 0)), 'No sustained ship motion');
verify(['bike', 'motorcycle', 'u9x', 'tractor', 'drone', 'car', 'walk']
  .every(name => trips.some(t => t.travel === name && t.far >= 1)), 'Missing free travel');
verify(frames.length === finish?.state?.frames - 1 && frames.every((row, i) => Number.isFinite(row[1]) &&
  row[1] > 0 && row[5] > 0 && row[6] > 0 && row[7] > 0 &&
  (i === 0 || (row[0] > frames[i - 1][0] && Math.abs(row[0] - frames[i - 1][0] - row[1]) < 0.001))),
  'Invalid frame trace');
// The first RAF establishes a baseline. The stills follow free travel.
const baselineMs = frames[0]?.[0] - frames[0]?.[1];
const lastTravelMs = trips.at(-1)?.ms;
const travelSpanMs = frames.findLast(row => row[0] <= lastTravelMs)?.[0] - baselineMs;
verify(options.smoke || travelSpanMs >= 900000, 'Less than 15 minutes before night stills');
for (const car of ['u9x', 'tractor']) {
  const focus = focusEvents.find(e => e.travel === car && e.event === 'page-focus' && e.synthetic);
  const blur = focusEvents.find(e => e.travel === car && e.event === 'page-blur' && e.synthetic);
  const leg = trips.find(e => e.travel === car);
  verify(focus?.ms < leg?.ms && leg.ms < blur?.ms && leg.state.car === car && blur.state.car === car &&
    leg.state.rms > 1e-6 && Number.isFinite(blur.state.rms) && blur.state.rms >= 0 && blur.state.rms < 1e-6,
    'Missing synthetic page mute transition in ' + car);
}
function describe(rows) {
  if (!rows.length) return null;
  const ms = rows.map(row => row[1]).sort((a, b) => a - b);
  const total = ms.reduce((a, b) => a + b, 0);
  const percentile = p => ms[Math.ceil(p * ms.length) - 1];
  return { gaps: ms.length, total, fps: 1000 * ms.length / total, p50: percentile(.5), p95: percentile(.95),
    p99: percentile(.99), worst: ms.at(-1) };
}
const active = frames.filter(row => row[3] && row[4] === 'play');
const movement = describe(active);
const held = describe(frames.filter(f => f[10] === true));
verify(frames.every(f => typeof f[10] === 'boolean' && (!f[10] || f[3] && f[4] === 'play')) &&
  finish?.targetMs === targetMs && held && Math.abs(held.total - finish.heldMs) < .001 &&
  (options.smoke || held.total > targetMs), 'Incomplete held input');
function motionKind(prev, row) {
  const mask = row[12], a = prev?.[11], b = row[11];
  if (!mask || !a || !b || prev[4] !== 'play' || prev[2] !== row[2] || a[3] !== b[3] || a[4] !== b[4]) return 0;
  const limit = Math.max(.001, .00005 * row[1]); // 1 mm and 5 cm/s, or 1 mrad and .05 rad/s
  const moved = ((mask & 271) && Math.hypot(b[1] - a[1], b[2] - a[2]) >= limit) ||
    ((mask & 48) && row[2] === 'drone' && Math.abs(row[14] - prev[14]) >= limit);
  const yaw = Math.abs(row[13] - prev[13]);
  const turned = (mask & 192) && Math.min(yaw, 2 * Math.PI - yaw) >= limit;
  return (moved ? 1 : 0) | (turned ? 2 : 0);
}
const translated = [], rotated = [], movedRows = new Set();
for (const [i, row] of frames.entries()) {
  const xz = row[11];
  verify(xz?.[0] === 'xz1' && [xz[1], xz[2], row[13], row[14]].every(Number.isFinite) &&
    xz[5] > 0 && xz[6] > 0 && Number.isInteger(row[12]) && row[12] >= 0 && row[12] <= 511 &&
    (!row[12] || row[10] && frames[i-1]?.[3]), 'Invalid controller trace');
  const kind = motionKind(frames[i-1], row);
  if (kind & 1) translated.push(row);
  if (kind & 2) rotated.push(row);
  if (kind) movedRows.add(row);
}
const moving = [...movedRows];
const qualified = moving.filter(f => f[1] <= 250 && f[0] <= lastTravelMs);
const motion = {
  controlled: describe(frames.filter(f => f[12])), translated: describe(translated), rotated: describe(rotated),
  combined: describe(moving), qualified: describe(qualified), heldWithoutMotion: describe(frames.filter(f => f[10] && !movedRows.has(f))),
  byMode: Object.fromEntries(requiredModes.map(m => [m, describe(qualified.filter(f => f[2] === m))])),
};
verify(motion.qualified && Math.abs(motion.qualified.total - finish?.motionMs) < .001 &&
  (options.smoke || motion.qualified.total > targetMs) && rotated.length &&
  [...requiredModes, 'u9x', 'tractor', 'cybercab', 'star', 'antonis'].every(m =>
    translated.some(f => f[1] <= 250 && f[0] <= lastTravelMs && (f[2] === m || f[11][4] === m))),
  'Insufficient controlled displacement or rotation');
const pause = pauseSteps.map(({ name, ms, state: s }) => ({
  name, ms, position: s.position, paused: s.paused, panel: s.panel, active: s.active,
  audioEngine: s.audioEngine, audioTime: s.audioTime, rms: s.rms, draw: s.draw,
}));
const [before, frozen, pressed, resumed, moved] = pause;
const playing = s => !s.paused && !s.panel && s.audioEngine === 'running';
const paused = s => s.paused && s.panel && s.audioEngine === 'suspended';
verify(pause.map(s => s.name).join() === 'before,frozen,held,resumed,moved' &&
  pauseSteps.every(({ state: s }) => s.phase === 'pause' && s.mode === 'walk' && s.view === 'tankMeadow') &&
  playing(before) && before.rms > 1e-6 && paused(frozen) && paused(pressed) &&
  pressed.active.includes('KeyW') && pressed.ms - frozen.ms >= 800 &&
  pressed.draw === frozen.draw && pressed.audioTime === frozen.audioTime &&
  pressed.position.every((v, i) => v === frozen.position[i]) &&
  playing(resumed) && resumed.draw > frozen.draw && playing(moved) && moved.active.includes('KeyW') &&
  moved.draw > resumed.draw && moved.rms > 1e-6 && moved.audioTime > resumed.audioTime &&
  Math.hypot(moved.position[0] - resumed.position[0], moved.position[2] - resumed.position[2]) >= .5,
  'Incomplete K pause, W hold and K resume');
const audio = Object.fromEntries([...requiredModes, 'u9x', 'tractor', 'cybercab', 'star', 'antonis'].map(mode => {
  const matches = state => mode === state.mode || (state.mode === 'car' && mode === state.car) ||
    (state.mode === 'ship' && mode === state.ship);
  const levels = samples.filter(s => matches(s) && s.phase === 'play' && s.audioEngine === 'running' &&
    Number.isFinite(s.rms)).map(s => s.rms);
  return [mode, { samples: levels.length, peakRms: levels.length ? Math.max(...levels) : null }];
}));
for (const [mode, data] of Object.entries(audio)) verify(data.peakRms > .000001, 'Missing audio signal in ' + mode);
const byPhase = Object.fromEntries(['settle', 'visit', 'select', 'weather', 'blur', 'pause', 'play'].map(
  phase => [phase, describe(frames.filter(f => f[4] === phase))]));
const byMode = Object.fromEntries(requiredModes.map(mode => [mode, describe(active.filter(f => f[2] === mode))]));
verify(requiredModes.every(m => byMode[m]), 'Missing input frames');
const legs = trips.map(({ view, travel, ms, duration, far, metres, longestStop, state }) => {
  const trace = active.filter(frame => frame[0] > ms - duration && frame[0] <= ms);
  const mean = column => trace.length ? trace.reduce((sum, row) => sum + row[column], 0) / trace.length : null;
  return { view, travel, weather: state.weather, time: state.time, duration, far, metres, longestStop,
    motion: describe(trace.filter(f => movedRows.has(f))),
    movement: describe(trace), meanCalls: mean(6), meanTriangles: mean(7), meanSubmitMs: mean(8),
    shadowUpdates: trace.filter(f => f[9]).length };
});
verify(legs.every(leg => leg.movement && leg.motion && leg.metres > 0 && leg.longestStop < 15000), 'Incomplete motion trace');
// Match the first 18 seconds of each visit. Finish the normal action loop
// and retain its full duration and frame trace in trips and events.jsonl.
let rain;
if (options.rain) {
  const route = ['regentEntrance/bike', 'tankMeadow/walk', 'regentEntrance/car'];
  const probes = trips.filter(t => t.rainProbe);
  const combined = [];
  const segments = probes.map(({ view, travel, duration, state, rainProbe: p }, i) => {
    const rows = active.filter(f => f[0] > p.start && f[0] <= p.start + 18000);
    const movement = describe(rows);
    const held = describe(rows.filter(f => f[10]));
    const motion = describe(rows.filter(f => movedRows.has(f)));
    const expected = view + '/' + travel;
    verify(expected === route[i] && p.view === view && duration >= 18000 && p.samples > 0 &&
      p.minDpr > 0 && p.maxDpr >= p.minDpr && state.weather === 'rain' && state.time === '19:25' &&
      state.view === view && state.mode === travel && (travel !== 'car' || state.car === 'cybercab') &&
      held && motion && rows.every(f => f[2] === travel && f[11]?.[3] === view &&
        (travel !== 'car' || f[11]?.[4] === 'cybercab')), 'Missing or invalid rain segment ' + expected);
    combined.push(...rows);
    return { ...p, travel, movement, held, motion, motionMeetsTarget: motion?.fps >= 30 && motion?.p95 <= 50,
      meetsTarget: movement?.fps >= 30 && movement?.p95 <= 50 };
  });
  verify(segments.length === route.length, 'Incomplete rain diagnostics');
  rain = { windowMs: 18000, segments, movement: describe(combined),
    motion: describe(combined.filter(f => movedRows.has(f))),
    allMotionMeetTarget: segments.length === route.length && segments.every(s => s.motionMeetsTarget),
    held: describe(combined.filter(f => f[10])), allMeetTarget: segments.length === route.length &&
      segments.every(s => s.meetsTarget) };
}
const whole = describe(frames);
// Partition all observed intervals exactly once. Launch and shutdown are outside the page clock.
const timing = {
  headMs: baselineMs - finish?.started, tailMs: finish?.started + finish?.elapsed - frames.at(-1)?.[0],
  transitions: describe(frames.filter(f => ['visit', 'select', 'weather'].includes(f[4]))),
  nonInputPlay: describe(frames.filter(f => f[4] === 'play' && !f[3])),
  other: describe(frames.filter(f => ['settle', 'pause', 'blur'].includes(f[4]))),
};
const accounted = [movement, timing.transitions, timing.nonInputPlay, timing.other].reduce((n, x) => n + (x?.total ?? 0), 0);
verify(timing.headMs >= 0 && timing.tailMs >= 0 && Math.abs(accounted - whole?.total) < .001 &&
  Math.abs(timing.headMs + accounted + timing.tailMs - finish?.elapsed) < .001 &&
  finish.ms >= finish.started + finish.elapsed && finish.ms - finish.started - finish.elapsed < 4500,
  'Incomplete elapsed time accounting');
const budget = {
  ready: launch?.ready <= 7500,
  fps: movement?.fps >= 30,
  p95: movement?.p95 <= 50,
  motionFps: motion.combined?.fps >= 30,
  motionP95: motion.combined?.p95 <= 50,
  stall: whole?.worst < 4500 && timing.headMs < 4500 && timing.tailMs < 4500,
};
const playable = !issues.size && !options.smoke;
const passed = playable && Object.values(budget).every(Boolean);
const peak = (rows, key) => rows.reduce((max, row) => Math.max(max, row[key] ?? 0), 0);
const report = {
  result: passed ? 'PASS' : options.smoke && !issues.size ? 'SMOKE_ONLY' : 'FAIL',
  gameplay: playable ? 'PASS' : options.smoke && !issues.size ? 'SMOKE_ONLY' : 'FAIL', audio,
  issues: [...issues], budget, processResult, metadata, host, launch, finish, movement, whole, byMode, byPhase,
  visits: visits.map(({ view, travel, duration }) => ({ view, travel, duration })),
  trips: legs, baselineMs, travelSpanMs, targetMs, held, pause, rain, timing, motion,
  // These legs are diagnostic. The existing budget applies to all active gaps combined.
  slowLegs: legs.filter(t => t.movement && (t.movement.fps < 30 || t.movement.p95 > 50))
    .map(({ view, travel, weather, time, movement }) => ({ view, travel, weather, time, movement })),
  images: [...images], samples: samples.length, residentDecodedMiB: peak(samples, 'resident') / 2 ** 20,
  heapMiB: samples.some(s => s.heap) ? peak(samples, 'heap') / 2 ** 20 : null,
  hostMiB: peak(times, 'hostKiB') / 1024, newWebKitMiB: peak(times, 'webkitKiB') / 1024,
  launchWebKitMiB: launchPids.size ? peak(times, 'launchKiB') / 1024 : null,
  peakBudgetMiB: peak(times, 'budgetKiB') / 1024,
};
report.exitCode = report.result === 'FAIL' ? 1 : rain && (!rain.allMeetTarget || !rain.allMotionMeetTarget ||
  !Object.values(budget).every(Boolean)) ? 2 : 0;
save('result', report);
if (rain) console.log('Rain 18s', JSON.stringify(rain));
console.log(report.result, report.issues, budget, movement);
if (report.exitCode === 2) console.error('Rain diagnostic missed budget', budget,
  rain.segments.filter(s => !s.meetsTarget || !s.motionMeetsTarget).map(s => s.view + '/' + s.travel));
process.exitCode = report.exitCode;
