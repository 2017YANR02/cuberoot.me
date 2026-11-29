import { ACCOUNT_LOCATION_REQUIREMENTS } from './data/account_location_requirements';

export { ACCOUNT_LOCATION_REQUIREMENTS };

export const WEEKLY_ARENA_GRACE_MS = 120_000;
export const WEEKLY_ARENA_SLOTS = 20;
const WEEK_MS = 7 * 86_400_000;

export const WEEKLY_ARENA_SMART_PROJECTS = [
  { project: '333', enabled: true, driver: 'smart-333' },
  { project: '222', enabled: false, driver: null },
] as const satisfies ReadonlyArray<{ project: string; enabled: boolean; driver: string | null }>;

function weekOne(year: number): number {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  return +jan4 - ((jan4.getUTCDay() + 6) % 7) * 86_400_000;
}

export function currentUtcWeekKey(now = new Date()): string {
  const year = now.getUTCFullYear();
  const isoYear = +now < weekOne(year) ? year - 1 : +now >= weekOne(year + 1) ? year + 1 : year;
  const week = Math.floor((+now - weekOne(isoYear)) / WEEK_MS) + 1;
  return `${isoYear}-W${String(week).padStart(2, '0')}`;
}

export function parseUtcWeekKey(key: string): { year: number; week: number } | null {
  const match = /^([1-9][0-9]{3})-W([0-9]{2})$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const week = Number(match[2]);
  return week >= 1 && week <= (weekOne(year + 1) - weekOne(year)) / WEEK_MS ? { year, week } : null;
}

export function utcWeekWindow(key: string): { startsAt: Date; endsAt: Date } | null {
  const parsed = parseUtcWeekKey(key);
  if (!parsed) return null;
  const start = weekOne(parsed.year) + (parsed.week - 1) * WEEK_MS;
  return { startsAt: new Date(start), endsAt: new Date(start + WEEK_MS) };
}

export function withinWeeklyArenaGrace(endsAt: Date, now: Date): boolean {
  return +now < +endsAt + WEEKLY_ARENA_GRACE_MS;
}

export type WeeklyArenaScore = {
  top20MeanCs: number;
  top20SumCs: number;
  top20CutoffCs: number;
  bestSingleCs: number;
};

export function weeklyArenaScore(attempts: readonly (number | null)[]): WeeklyArenaScore | null {
  const top = attempts.filter((value): value is number => value != null).sort((a, b) => a - b).slice(0, WEEKLY_ARENA_SLOTS);
  if (!top.length) return null;
  const top20SumCs = top.reduce((sum, value) => sum + value, 0);
  return {
    top20MeanCs: Math.round(top20SumCs / top.length),
    top20SumCs,
    top20CutoffCs: top[top.length - 1],
    bestSingleCs: top[0],
  };
}

export type WeeklyArenaRankScore = Pick<WeeklyArenaScore, 'top20MeanCs' | 'bestSingleCs' | 'top20SumCs'>;
export function compareWeeklyArenaScores(a: WeeklyArenaRankScore, b: WeeklyArenaRankScore): number {
  return a.top20MeanCs - b.top20MeanCs || a.bestSingleCs - b.bestSingleCs || a.top20SumCs - b.top20SumCs;
}

/** Slowest effective single that moves ahead. Equal score keys keep the earlier
 * competitor ahead, since a new mean would be achieved after theirs. */
export function targetSingleCs(mine: WeeklyArenaScore, previous: WeeklyArenaRankScore): number | null {
  let low = 1;
  let high = mine.top20CutoffCs - 1;
  let target = null;
  while (low <= high) {
    const single = Math.floor((low + high) / 2);
    const top20SumCs = mine.top20SumCs - mine.top20CutoffCs + single;
    const score = {
      top20SumCs,
      top20MeanCs: Math.round(top20SumCs / WEEKLY_ARENA_SLOTS),
      bestSingleCs: Math.min(single, mine.bestSingleCs),
    };
    // Across different displayed means, require a strictly faster displayed mean.
    const ahead = mine.top20MeanCs > previous.top20MeanCs
      ? score.top20MeanCs < previous.top20MeanCs
      : compareWeeklyArenaScores(score, previous) < 0;
    if (ahead) {
      target = single;
      low = single + 1;
    } else {
      high = single - 1;
    }
  }
  return target;
}

export type WeeklyArenaPenalty = 'none' | '+2' | 'DNF';
export type WeeklyArenaDnf = 'scramble_timeout' | 'solve_timeout' | 'disconnected' | 'abandoned';

export type WeeklyArenaAttempt = {
  attemptId: string;
  attemptNumber: number;
  centiseconds: number | null;
  penalty: WeeklyArenaPenalty;
  effectiveCs: number | null;
  recordedAt: string;
  hasReplay: boolean;
  dnfReason?: WeeklyArenaDnf | null;
};

export type WeeklyArenaActiveAttempt = {
  attemptId: string;
  attemptNumber: number;
  scramble: string;
  issuedAt: string;
  inspectAt: string | null;
  solveAt: string | null;
  phase: 'scrambling' | 'inspecting' | 'solving';
};

export type WeeklyArenaEntry = {
  entryId: string;
  top20MeanCs: number | null;
  bestSingleCs: number | null;
  top20SumCs: number | null;
  top20CutoffCs: number | null;
  totalAttempts: number;
  validAttempts: number;
  qualified: boolean;
  achievedAt: string | null;
};

export type WeeklyArenaRow = WeeklyArenaEntry & WeeklyArenaScore & {
  rank: number;
  displayName: string;
  wcaId: string | null;
  countryCode: string | null;
  regionCode: string | null;
};

export type WeeklyArenaMe = {
  serverNow: string;
  entry: WeeklyArenaEntry | null;
  rank: number | null;
  prevCompetitor: WeeklyArenaRow | null;
  top20Attempts: WeeklyArenaAttempt[];
  recentAttempts: WeeklyArenaAttempt[];
  activeAttempt: WeeklyArenaActiveAttempt | null;
  locationStatus: { countryIso2: string | null; regionCode: string | null; locked: boolean; canSyncFromProfile: boolean };
};

export type WeeklyArenaResult = {
  attempt: WeeklyArenaAttempt;
  enteredTop20: boolean;
  replacedCs: number | null;
  deltaMeanCs: number | null;
  rank: number | null;
  rankDelta: number | null;
  me: WeeklyArenaMe;
};

export type WeeklyArenaSeason = { weekKey: string; startsAt: string; endsAt: string; status: 'active' | 'finalized' };
export type WeeklyArenaMeta = {
  current: WeeklyArenaSeason;
  serverNow: string;
  projects: typeof WEEKLY_ARENA_SMART_PROJECTS[number][];
  history: WeeklyArenaSeason[];
};
