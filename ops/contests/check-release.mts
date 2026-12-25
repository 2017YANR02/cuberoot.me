import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const fork = '2017YANR02/RecordRanks';
const route = 'client/app/api/default/cuberoot/route.ts';
const helper = 'client/helpers/current-records.ts';
const boards = ['most-events', 'most-partnerships', 'most-competitors-by-event', 'most-events-by-contest'];

export function checkAdapter(source: string) {
  for (const view of ['catalog', 'competitions', 'contest', 'rankings', 'records', 'persons', 'person', 'person-bests', 'fun-stats']) {
    if (!new RegExp(`case\\s+["']${view}["']\\s*:`).test(source)) throw Error(`Missing RecordRanks view: ${view}`);
  }
  for (const stat of boards) {
    if (!new RegExp(`["']${stat}["']`).test(source)) throw Error(`Missing leaderboard: ${stat}`);
  }
}

function checkPin(sha: string, checkout?: string) {
  if (!/^[a-f0-9]{40}$/.test(sha)) throw Error('Expected a full RecordRanks commit SHA');
  if (checkout) {
    const actual = execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    if (sha !== actual) throw Error('Unexpected RecordRanks checkout');
    readFileSync(join(checkout, helper));
    checkAdapter(readFileSync(join(checkout, route), 'utf8'));
  } else {
    const get = (url: string, ...args: string[]) => execFileSync('curl', [
      '-fsS', '--connect-timeout', '5', '--max-time', '15', '--retry', '2', ...args, url,
    ], { encoding: 'utf8' });
    const actual = get(`https://api.github.com/repos/${fork}/commits/${sha}`, '-H', 'Accept: application/vnd.github.sha');
    if (actual.trim() !== sha) throw Error('GitHub did not confirm the pinned SHA');
    const raw = `https://raw.githubusercontent.com/${fork}/${sha}`;
    get(`${raw}/${helper}`);
    checkAdapter(get(`${raw}/${route}`));
  }
  console.log(`Verified ${fork} public adapter at ${sha}`);
}

type Marker = { started: string, public_contests: number, imported: number };
export class StaleImport extends Error {}

export function checkSync(marker: Marker, expected?: string, now = Date.now()) {
  const started = Date.parse(marker.started);
  if (!Number.isFinite(started) || started > now + 300_000)
    throw Error(`Missing or invalid contest sync: ${marker.started}`);
  if (now - started > 36 * 3600_000)
    throw new StaleImport(`Last contest sync exceeded the 36h limit: ${marker.started}`);
  if (expected && started !== Date.parse(expected)) throw Error('Database does not contain this run’s import marker');
  if (!Number.isSafeInteger(marker.imported) || marker.imported < 1 || marker.imported !== marker.public_contests)
    throw Error(`Contest count mismatch: ${marker.imported} imported, ${marker.public_contests} expected`);
}

type Leader = {
  rank: number, count: number, eventId?: string, eventIds?: string[],
  persons?: { id: number }[], contests?: unknown[], contest?: { competitionId: string },
};
type Result = { worldRank: number, text: string } | null;
type PersonalBest = { eventId: string, single: Result, average: Result };
export function checkPayload(name: string, data: { rows: Leader[], hasMore: boolean } | PersonalBest[]) {
  if (name === 'person-bests') {
    if (!Array.isArray(data) || !data.some(row => row?.eventId && [row.single, row.average].some(
      result => result && Number.isSafeInteger(result.worldRank) && result.worldRank > 0 && result.text)))
      throw Error('Missing public personal bests or world rankings');
    return;
  }
  if (!data || Array.isArray(data) || !Array.isArray(data.rows)) throw Error(`Missing leaderboard: ${name}`);
  const row = data.rows[0];
  if (typeof data?.hasMore !== 'boolean' || row?.rank !== 1 || !Number.isSafeInteger(row.count) || row.count < 1)
    throw Error(`Invalid leaderboard: ${name}`);
  const valid = name === 'most-events' ? row.persons?.[0]?.id && row.eventIds?.length === row.count
    : name === 'most-partnerships' ? row.persons?.length === 2 && row.eventId && row.contests?.length === row.count
    : name === 'most-competitors-by-event' ? row.eventId
    : row.contest?.competitionId && row.eventIds?.length === row.count;
  if (!valid) throw Error(`Incomplete first row: ${name}`);
}

function checkPublic() {
  const dir = mkdtempSync(join(tmpdir(), 'contests-probe-'));
  const probe = fileURLToPath(new URL('../ci/probe-https.sh', import.meta.url));
  const queries = [
    ['person-bests', 'view=person-bests&id=32&source=all'],
    ...boards.map(stat => [stat, `view=fun-stats&stat=${stat}&source=all&offset=0`]),
  ];
  try {
    execFileSync('bash', [probe, '-L', '-o', 'page', 'https://cuberoot.me/zh/contests',
      '-o', 'stats', 'https://cuberoot.me/zh/contests/fun-stats',
      ...queries.flatMap(([name, query]) => ['-o', name, `https://api.cuberoot.me/v1/contests?${query}`]),
    ], { cwd: dir, stdio: 'inherit' });
    const read = (name: string) => readFileSync(join(dir, name), 'utf8');
    for (const [page, heading] of [['page', '非官方比赛与纪录'], ['stats', '趣味统计']]) {
      const html = read(page);
      if (!html.includes('<html') || !html.includes(heading) || html.includes('Internal Server Error'))
        throw Error(`Missing contest page: ${heading}`);
    }
    for (const [name] of queries) checkPayload(name, JSON.parse(read(name)).data);
    console.log('Contests pages, personal bests and four leaderboards verified');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , command, arg, checkout] = process.argv;
  try {
    if (command === 'pin') checkPin(arg, checkout);
    else if (command === 'sync') {
      checkSync(JSON.parse(readFileSync(0, 'utf8')), arg);
      console.log('Contest import time and count verified');
    } else if (command === 'public') checkPublic();
    else throw Error('Expected pin, sync or public');
  } catch (error) {
    if (error instanceof StaleImport && process.env.GITHUB_OUTPUT)
      appendFileSync(process.env.GITHUB_OUTPUT, 'stale=true\n');
    if (command === 'pin') console.error(`Cannot verify ${fork} at ${arg}. Publish the fork first and check the pin and network.`);
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
