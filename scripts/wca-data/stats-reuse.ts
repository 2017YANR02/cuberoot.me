// An identical export is only sufficient when both imports and both publications
// still belong to the completed generation. No timestamps or cache hits alone.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, run, sha } from './common.ts';
import { BASELINE, validate } from './snapshot.ts';

const MANIFEST = 'stats-build-manifest.json';
const digest = (s?: string) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
const today = () => new Date().toISOString().slice(0, 10);

interface Delivery {
  day: string;
  dump: string;
  binary: string;
  run: string;
  history: string;
  extra: string;
  count: number;
}

function validDelivery(d: Delivery) {
  return d && /^\d{4}-\d\d-\d\d$/.test(d.day) && /^[1-9]\d*$/.test(d.run)
    && [d.dump, d.binary, d.history, d.extra].every(digest)
    && Number.isSafeInteger(d.count) && d.count > 0;
}

// Included in the WCA owner patch. It cannot be reused until the snapshot is live.
export function recordDelivery(root: string, env: NodeJS.ProcessEnv) {
  const file = join(root, MANIFEST);
  const m = JSON.parse(readFileSync(file, 'utf8'));
  check(m.schema === 1 && m.complete === true && m.codeFingerprint === env.STATS_BUILD_CODE,
    'Expected a complete statistics build');
  const delivery = {
    day: env.STATS_DAY!, dump: env.STATS_DUMP_SHA256!, run: env.GITHUB_RUN_NUMBER!,
    binary: /^candidate-([a-f0-9]{64})\.json$/.exec(env.BINARY ?? '')?.[1] ?? '',
    history: env.HISTORY_SHA!, extra: env.EXTRA_SHA!, count: Object.keys(m.stats).length,
  };
  check(validDelivery(delivery), 'Missing statistics delivery identities');
  writeFileSync(file, JSON.stringify({ ...m, delivery }, null, 2) + '\n');
}

// Read only. Check the active generation while excluding concurrent publication
// or imports. The receipt IDs include the run number and exact uploaded bytes.
function readLive(env: NodeJS.ProcessEnv) {
  const host = env.DEPLOY_USER + '@' + env.DEPLOY_HOST;
  check(env.DEPLOY_HOST && env.DEPLOY_USER && /^[a-zA-Z0-9][a-zA-Z0-9.@:-]+$/.test(host), 'Missing deploy host');
  return run('ssh', ['-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', '-o', 'ServerAliveInterval=30',
    '-o', 'ServerAliveCountMax=3', '-i', join(homedir(), '.ssh/hr_id'), host, 'bash -se'], {
    timeout: 60_000,
    input: [
      'set -euo pipefail',
      'exec 8</tmp/cuberoot-wca-data.lock 9</var/lib/cuberoot-stats-import/lock',
      'flock -s -w 10 8 && flock -s -w 10 9 || exit 1',
      'cd /www/wwwroot/toolkit/stats',
      'test ! -e .wca-data/transaction.json && test ! -e .stats-data/transaction.json || exit 1',
      'readlink .wca-data/current',
      'readlink .stats-data/current',
      `node -p "require('./.stats-data/current/publication.json').archiveSha256"`,
      'sha256sum stats-build-manifest.json | cut -d" " -f1',
      "/usr/local/bin/dump_fingerprints.sh <<'SQL'",
      "SELECT key, value::jsonb->>'id' FROM meta_historical",
      "WHERE key IN ('saved_import_extra','saved_import_history') AND NOT (value::jsonb ? 'vacuum') ORDER BY key;",
      'SQL',
    ].join('\n') + '\n',
  });
}

export function canReuse(root: string, env: NodeJS.ProcessEnv, live = readLive, log?: (reason: string) => void): boolean {
  const miss = (reason: string) => { log?.(reason); return false; };
  const path = join(root, MANIFEST);
  if (env.STATS_FILTER?.trim() || env.PIPELINE !== 'full') return miss('Explicit partial build');
  if (!existsSync(path)) return miss('No previous manifest');
  const bytes = readFileSync(path);
  const m = JSON.parse(bytes.toString());
  const d: Delivery = m?.delivery;
  if (m?.schema !== 1 || m.complete !== true || !validDelivery(d)) return miss('No completed delivery record');
  if (d.dump !== env.STATS_DUMP_SHA256) return miss('New WCA export');
  if (d.day !== today()) return miss('UTC day changed');
  if (!digest(env.STATS_BUILD_CODE) || m.codeFingerprint !== env.STATS_BUILD_CODE) return miss('Build code changed');
  if (d.binary !== env.BINARY || !digest(env.SNAPSHOT)) return miss('Release changed');

  const base = validate(JSON.parse(readFileSync(join(root, BASELINE), 'utf8')));
  const files = new Map(base.files.map(f => [f.path, f.sha256]));
  const ids = Object.keys(m.stats);
  if (base.kind !== 'snapshot' || files.get(MANIFEST) !== sha(bytes) || ids.length !== d.count ||
      !ids.every(id => digest(m.stats[id].input) && digest(m.stats[id].output) &&
        files.get(id + '.json') === m.stats[id].output)) return miss('Statistics inventory changed');
  const expected = [
    'datasets/' + d.binary, 'datasets/' + env.SNAPSHOT, env.SNAPSHOT, sha(bytes),
    'saved_import_extra\t' + d.run + ':' + d.extra,
    'saved_import_history\t' + d.run + ':' + d.history,
  ];
  if (live(env) !== expected.join('\n')) return miss('Live versions or database receipts differ');
  return d.day === today() || miss('UTC day changed during verification');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const env = process.env;
  if (process.argv[2] === 'record') recordDelivery('stats', env);
  else {
    check(process.argv[2] === 'check' && env.GITHUB_OUTPUT, 'Expected check or record');
    let hit = false;
    try { hit = canReuse('stats', env, readLive, reason => console.log('Checking prior build:', reason)); }
    catch { console.warn('Could not verify prior delivery. Continuing with normal import checks.'); }
    appendFileSync(env.GITHUB_OUTPUT, 'hit=' + hit + '\n');
    console.log(hit ? 'Verified unchanged WCA export and live delivery. Skipping computation and imports.'
      : 'WCA inputs or publication state require normal processing.');
  }
}
