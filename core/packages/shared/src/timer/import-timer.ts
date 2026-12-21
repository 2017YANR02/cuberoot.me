import type { EventId, Solve } from './types';

export type TimerImportSource = 'csTimer' | 'dcTimer';

/** One source session preserved as a separate CubeRoot session on bulk import. */
export interface TimerImportSession {
  /** Stable id within the imported file. */
  sessionId: string;
  /** Source display name, including empty sessions. */
  name: string;
  /** Best-effort target event. Falls back to 3x3 when unmatched. */
  event: EventId;
  /** False means the user must choose a target before importing solves. */
  matched: boolean;
  /** Parsed solves, sorted oldest to newest. */
  solves: Solve[];
  skipped?: number;
}

export interface TimerImportPlan {
  sessions: Array<{
    name: string;
    event?: EventId;
    solves: Solve[];
  }>;
  solveCount: number;
  unresolvedSessionIds: string[];
}

/** Resolve user-selected event overrides and identify the only sessions that block atomic import. */
export function planTimerImport(
  sessions: readonly TimerImportSession[],
  targets: Readonly<Record<string, EventId>> = {},
): TimerImportPlan {
  const unresolvedSessionIds: string[] = [];
  let solveCount = 0;
  const plannedSessions = sessions.map((session) => {
    const event = targets[session.sessionId] ?? (session.matched ? session.event : undefined);
    solveCount += session.solves.length;
    if (session.solves.length > 0 && !event) unresolvedSessionIds.push(session.sessionId);
    return {
      name: session.name,
      ...(event ? { event } : {}),
      solves: session.solves,
    };
  });

  return { sessions: plannedSessions, solveCount, unresolvedSessionIds };
}

/** Add whole groups to a copied database; hosts commit once after validation. */
export function appendTimerImportSessions(
  database: import('./persistence').TimerDatabase,
  sources: TimerImportPlan['sessions'],
  environment: { createId(): string; now(): number; defaultName: string },
): import('./persistence').TimerDatabase {
  if (!sources.length || sources.some(source => source.solves.length && !source.event)) throw new Error('Unresolved import');
  const next = { ...database, sessions: [...database.sessions], dataBySession: { ...database.dataBySession } };
  const usedIds = new Set(next.sessions.map(session => session.id));
  for (const source of sources) {
    let id = environment.createId();
    while (usedIds.has(id)) id = environment.createId();
    usedIds.add(id);
    next.sessions.push({ id, name: source.name.trim() ? source.name : environment.defaultName,
      createdTs: environment.now(), ...(source.event ? { event: source.event } : {}) });
    next.dataBySession[id] = source.event ? { [source.event]: source.solves.map(solve => ({ ...solve, event: source.event! })).sort((a,b) => a.ts-b.ts) } : {};
  }
  return next;
}

// Multiset comparison preserves genuinely repeated solves in the source. Never
// compare random IDs assigned by a parser or judge a duplicate by time alone.
export function previewTimerMigration(plan: TimerImportPlan, database?: import('./persistence').TimerDatabase) {
  const available = new Map<string, number>();
  const fingerprint = (event: EventId, solve: Solve) => JSON.stringify([
    event, solve.ts, solve.timeMs, solve.penalty, solve.scramble, solve.comment ?? '',
    solve.stages ?? null, solve.reconstruction ?? null,
  ]);
  const add = (key: string) => available.set(key,(available.get(key) ?? 0) + 1);
  const seen = (key: string) => {
    const n = available.get(key) ?? 0;
    if (n) available.set(key,n-1);
    return n > 0;
  };
  for (const session of database?.sessions ?? []) {
    const events = database!.dataBySession[session.id];
    const lists = Object.values(events);
    if (!lists.some(list => list?.length)) add(JSON.stringify([session.name,session.event]));
    for (const list of lists) for (const solve of list ?? []) add(fingerprint(solve.event,solve));
  }
  let duplicates = 0, first = Infinity, last = -Infinity;
  const groups = plan.sessions.map(session => {
    const solves = session.solves.filter(solve => {
      if (solve.ts >= Date.UTC(1990,0,1)) {
        first = Math.min(first,solve.ts);
        last = Math.max(last,solve.ts);
      }
      if (!session.event || !seen(fingerprint(session.event, solve))) return true;
      duplicates++;
      return false;
    });
    const skip = !solves.length && (session.solves.length > 0 || seen(JSON.stringify([session.name,session.event])));
    return { ...session, solves, skip };
  });
  const sessions = groups.filter(group => !group.skip).map(({skip, ...group}) => group);
  return { sessions, groups, duplicates, first, last, added: plan.solveCount - duplicates };
}
