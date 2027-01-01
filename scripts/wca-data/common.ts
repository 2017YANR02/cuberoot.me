import { automationAgent, automationFetch } from './site-automation.ts';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, renameSync, writeFileSync, mkdirSync, statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

export const REPO = '2017YANR02/cuberoot.me';
export const TAG = 'wca-data-latest';
export const FILES = ['nemesizer/persons.bin.gz', 'nemesizer/ranks.bin.gz', 'nemesizer/counts.bin.gz', 'nemesizer/meta.json', 'persons_search.json.gz'] as const;
export const MAX_ARCHIVE = 128 * 1024 * 1024;

// Shared by both publishers and the independent, read-only browser check.
// This public label grants no credentials or rate-limit exemption.
export const WCA_STATS_USER_AGENT = automationAgent('wca-stats');

export function fetchPublicStat(path: string, version: 'wca' | 'snapshot', digest: string) {
  return automationFetch('wca-stats', `https://static.cuberoot.me/stats/${path}?${version}=${digest}`, {
    signal: AbortSignal.timeout(45_000),
  });
}

const MANIFEST_START = '<!-- wca-data-manifest:start -->';
const MANIFEST_END = '<!-- wca-data-manifest:end -->';

/** Accept the original JSON body and the human-readable Release notes. */
export function readReleaseBody(body: string): any {
  if (!body.trim()) return {};
  if (body.trimStart().startsWith('{')) return JSON.parse(body);
  check(body.split(MANIFEST_START).length === 2 && body.split(MANIFEST_END).length === 2, 'Missing or duplicate Release manifest');
  const block = body.split(MANIFEST_START)[1].split(MANIFEST_END)[0].trim();
  const match = /^```json\s*\n([\s\S]*?)\n```$/.exec(block);
  check(match, 'Invalid Release manifest block');
  const value = JSON.parse(match[1]);
  check(value && typeof value === 'object' && !Array.isArray(value), 'Invalid Release manifest object');
  return value;
}

export function renderReleaseBody(value: unknown): string {
  parseManifest(value);
  return `这里保存 CubeRoot 使用的 WCA 数据与统计结果，供网站更新、自动检查和开发环境恢复使用。日常使用请直接访问 [CubeRoot](https://cuberoot.me/)，无需下载附件。

| 文件 | 用途 |
| --- | --- |
| \`wca-data-….tar\` | 选手搜索、Nemesizer 排名等数据 |
| \`stats-snapshot-….tgz\` | 当前发布的统计数据快照，供自动检查和开发环境恢复使用 |
| \`stats-patch-….tgz\` | 发布过程中的增量补丁；成功合并后删除，未完成的补丁最多保留 7 天（等待中的发布除外） |

数据会在同一个 Release 中持续更新。请看附件各自的更新时间；页面顶部和 \`Source code\` 的日期对应固定标签，不代表网站或数据停更。

\`Source code (zip / tar.gz)\` 是 GitHub 自动附带的标签源码压缩包，与上面的数据包用途不同，GitHub 不支持单独移除。最新源码见 [main 分支](https://github.com/2017YANR02/cuberoot.me/tree/main)。

<details>
<summary>数据清单与校验值（供发布脚本读取）</summary>

${MANIFEST_START}
\`\`\`json
${JSON.stringify(value, null, 2)}
\`\`\`
${MANIFEST_END}

</details>
`;
}
export type Manifest = {
  schema: 1; sourceCommit: string; generatedAt: string; exportDate: string;
  personCount: number; rankCount: number;
  archive: { name: string; bytes: number; sha256: string };
  files: { path: string; bytes: number; sha256: string }[];
};
export function check(value: unknown, message: string): asserts value { if (!value) throw new Error(message); }
export function sha(bytes: Buffer): string { return createHash('sha256').update(bytes).digest('hex'); }
export function run(command: string, args: string[], options = {}): string {
  return execFileSync(command, args, { encoding: 'utf8', maxBuffer: 2 * 1024 * 1024, ...options }).trim();
}
/** The reusable publisher sees the caller's workflow name. */
export function requirePublisher() {
  check(process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_JOB === 'publish'
    && ['Update Stats', 'Publish WCA data'].includes(process.env.GITHUB_WORKFLOW ?? ''),
    'Use the serialized Publish WCA data job');
}
export function outputCandidate(name: string) {
  check(process.env.GITHUB_OUTPUT, 'GitHub Actions step output is required');
  appendFileSync(process.env.GITHUB_OUTPUT, `candidate=${name}\n`);
}
export function transfer(command: string, args: string[], timeout: number) {
  try { return run(command, args, { timeout }); }
  catch (error) {
    const failure = error as { status?: number; code?: string; stderr?: string };
    const diagnostic = String(failure.stderr ?? '');
    const permanent = /permission denied|host key verification failed|no space left on device|disk quota exceeded/i.test(diagnostic);
    const network = /connection (?:closed|refused|reset|timed out)|broken pipe|network is unreachable|no route to host|temporary failure in name resolution|i\/o timeout|unexpected EOF|HTTP 50[234]/i.test(diagnostic);
    const disconnected = failure.status === 255 && (command === 'ssh' || command === 'scp' || command === 'rsync');
    const rsyncTimeout = command === 'rsync' && (failure.status === 30 || failure.status === 35);
    if (process.env.GITHUB_ENV && !permanent && (disconnected || rsyncTimeout || failure.code === 'ETIMEDOUT' || (command !== 'ssh' && network))) {
      appendFileSync(process.env.GITHUB_ENV, 'WCA_TRANSFER_FAILED=true\n');
    }
    throw error;
  }
}
export function readBounded(path: string, max = MAX_ARCHIVE): Buffer {
  const st = statSync(path);
  check(st.isFile() && st.size > 0 && st.size <= max, `Invalid file/size: ${path}`);
  return readFileSync(path);
}
export function validateDataset(root: string) {
  const meta = JSON.parse(readBounded(join(root, 'nemesizer/meta.json'), 1024 * 1024).toString());
  check(/^\d{4}-\d{2}-\d{2}$/.test(meta.exportDate) && Number.isFinite(Date.parse(meta.generatedAt)), 'Invalid dataset dates');
  check(Number.isSafeInteger(meta.personCount) && meta.personCount > 0 && meta.personCount < 2_000_000, 'Invalid personCount');
  check(Number.isSafeInteger(meta.rankCount) && meta.rankCount > 0 && meta.rankCount < 20_000_000, 'Invalid rankCount');
  // Only envelope checks here; the canonical API decoder validates the format at activation.
  // Gzip CRC validation rejects truncation; bounded decompression rejects oversized input.
  for (const file of FILES.filter(p => p.endsWith('.bin.gz'))) {
    const raw = gunzipSync(readBounded(join(root, file)), { maxOutputLength: 384 * 1024 * 1024 });
    check(raw.length >= 16, `Empty binary: ${file}`);
    const expected = file.endsWith('ranks.bin.gz') ? meta.rankCount : meta.personCount;
    check(raw.readUInt32LE(8) === expected, `Metadata/count mismatch: ${file}`);
  }
  const index = JSON.parse(gunzipSync(readBounded(join(root, 'persons_search.json.gz')), { maxOutputLength: 128 * 1024 * 1024 }).toString());
  check(Array.isArray(index) && index.length >= meta.personCount && index.length < 2_000_000, 'Invalid search index count');
  let previous = '';
  for (const row of index) {
    check(Array.isArray(row) && row.length === 3 && row.every(x => typeof x === 'string') && /^\d{4}[A-Z]{4}\d{2}$/.test(row[0]) && row[0] > previous && row[1].length > 0, 'Invalid or unsorted search index');
    previous = row[0];
  }
  return meta;
}
export function parseManifest(value: unknown): Manifest {
  const m = value as Manifest;
  check(m?.schema === 1 && /^[a-f0-9]{40}$/.test(m.sourceCommit), 'Invalid manifest/source commit');
  check(Number.isFinite(Date.parse(m.generatedAt)) && /^\d{4}-\d{2}-\d{2}$/.test(m.exportDate), 'Invalid manifest dates');
  check(m.archive && /^[a-f0-9]{64}$/.test(m.archive.sha256) && m.archive.name === `wca-data-${m.archive.sha256}.tar`, 'Invalid archive identity');
  check(Number.isSafeInteger(m.archive.bytes) && m.archive.bytes > 0 && m.archive.bytes <= MAX_ARCHIVE, 'Invalid archive size');
  check(Array.isArray(m.files) && m.files.length === FILES.length, 'Invalid file inventory');
  check(new Set(m.files.map(f => f.path)).size === FILES.length, 'Duplicate files');
  for (const f of m.files) check(FILES.includes(f.path as typeof FILES[number]) && Number.isSafeInteger(f.bytes) && f.bytes > 0 && f.bytes < MAX_ARCHIVE && /^[a-f0-9]{64}$/.test(f.sha256), 'Invalid file record');
  return m;
}
export function pack(root: string, out: string, sourceCommit: string): Manifest {
  const meta = validateDataset(root);
  mkdirSync(out, { recursive: true });
  const tar = join(out, 'candidate.tar');
  // GNU-compatible format with no macOS metadata, links, or implicit directories.
  run('tar', ['--format=ustar', '-cf', tar, '-C', root, ...FILES], { env: { ...process.env, COPYFILE_DISABLE: '1' } });
  const bytes = readBounded(tar);
  const hash = sha(bytes);
  const m = parseManifest({ schema: 1, sourceCommit, generatedAt: meta.generatedAt, exportDate: meta.exportDate, personCount: meta.personCount, rankCount: meta.rankCount,
    archive: { name: `wca-data-${hash}.tar`, bytes: bytes.length, sha256: hash },
    files: FILES.map(path => { const b = readBounded(join(root, path)); return { path, bytes: b.length, sha256: sha(b) }; }) });
  renameSync(tar, join(out, m.archive.name));
  writeFileSync(join(out, `candidate-${hash}.json`), JSON.stringify(m, null, 2));
  return m;
}
export function unpack(archive: string, manifest: Manifest, destination: string) {
  const m = parseManifest(manifest), bytes = readBounded(archive);
  check(bytes.length === m.archive.bytes && sha(bytes) === m.archive.sha256, 'Archive checksum mismatch');
  const names = run('tar', ['-tf', archive]).split('\n');
  const types = run('tar', ['-tvf', archive]).split('\n');
  check(names.length === FILES.length && new Set(names).size === FILES.length && names.every(n => FILES.includes(n as typeof FILES[number])) && types.every(t => t.startsWith('-')), 'Archive contains unexpected entries or links');
  mkdirSync(destination, { recursive: true });
  check(readdirSync(destination).length === 0, 'Extraction destination must be empty');
  run('tar', ['-xf', archive, '-C', destination, '--no-same-owner', '--no-same-permissions']);
  for (const f of m.files) { const b = readBounded(join(destination, f.path)); check(b.length === f.bytes && sha(b) === f.sha256, `Checksum mismatch: ${f.path}`); }
  const meta = validateDataset(destination);
  check(meta.generatedAt === m.generatedAt && meta.exportDate === m.exportDate && meta.personCount === m.personCount && meta.rankCount === m.rankCount, 'Manifest metadata mismatch');
  writeFileSync(join(destination, 'manifest.json'), JSON.stringify(m, null, 2));
}
export function assertFresh(next: Manifest, previous?: Manifest) {
  if (!previous) return;
  check(next.exportDate >= previous.exportDate && Date.parse(next.generatedAt) >= Date.parse(previous.generatedAt), 'Refusing stale candidate');
  if (next.generatedAt === previous.generatedAt) check(JSON.stringify(next.files) === JSON.stringify(previous.files), 'Same generation has different content');
}

// The tags endpoint does not return draft releases. Authenticated listing does.
export function resolveRelease(result: { status: number | null; stdout: string; stderr: string }, list: () => any[], create?: () => any) {
  let r: any;
  if (result.status === 0) r = JSON.parse(result.stdout);
  else {
    check(result.stderr.includes('404'), `Cannot read data Release: ${result.stderr}`);
    r = list().find(item => item.tag_name === TAG);
    if (!r) { check(create, 'Latest data Release does not exist'); r = create(); }
  }
  check(!r.immutable, 'Latest WCA data Release must be mutable');
  return r;
}

export function obsoleteAssets(assets: any[], activeName: string, completedCandidate: string, _now = Date.now(), previousName?: string) {
  return assets.filter(a => {
    if (/^candidate-[a-f0-9]{64}\.json$/.test(a.name)) return a.name === completedCandidate;
    // Expiry belongs to the maintenance workflow, which checks pending publishes.
    if (/^wca-data-[a-f0-9]{64}\.tar$/.test(a.name)) return a.name !== activeName && a.name === previousName
      && !assets.some(candidate => candidate.name === `candidate-${a.name.slice(9, -4)}.json` && candidate.name !== completedCandidate);
    return false;
  });
}
