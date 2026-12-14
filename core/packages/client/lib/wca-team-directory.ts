import { isWcaIdFormat } from '@cuberoot/shared/account';
import { listWcaTeams, saveWcaTeams, type WcaTeam, type WcaTeamsResponse } from './wca-teams-api';

const entries = new Map<string, { teams: WcaTeam[]; fetchedAt: number }>();
const listeners = new Map<string | undefined, Set<() => void>>();
const pending = new Set<string>();
const inFlight = new Set<string>();
const directoryReads = new Map<string, Promise<WcaTeamsResponse>>();
const versions = new Map<string, number>();
const FRESH_MS = 60_000;
let scheduled = false;

/** An omitted ID subscribes to the whole directory. Badges only need one person. */
export function subscribeWcaTeams(listener: () => void, wcaId?: string) {
  const group = listeners.get(wcaId) ?? new Set<() => void>();
  listeners.set(wcaId, group);
  group.add(listener);
  return () => {
    if (group.delete(listener) && !group.size) listeners.delete(wcaId);
  };
}
export function getWcaPersonTeams(wcaId: string): WcaTeam[] | undefined {
  return entries.get(wcaId)?.teams;
}

function updateTeams(id: string, teams: WcaTeam[]) {
  const previous = entries.get(id);
  if (previous && previous.teams.length === teams.length && previous.teams.every((team, index) =>
    team.id === teams[index].id && team.name === teams[index].name)) {
    // A fresh but unchanged response must retain its useSyncExternalStore snapshot.
    previous.fetchedAt = Date.now();
    return false;
  }
  entries.set(id, { teams, fetchedAt: Date.now() });
  return true;
}

function notify(ids: string[]) {
  for (const id of ids) listeners.get(id)?.forEach(listener => listener());
  listeners.get(undefined)?.forEach(listener => listener());
}

async function loadDirectory(ids: string[]): Promise<WcaTeamsResponse> {
  const before = new Map(ids.map(id => [id, versions.get(id) ?? 0]));
  const data = await listWcaTeams(ids);
  const teams = new Map(data.teams.map(team => [team.id, team]));
  const assignments = new Map<string, WcaTeam[]>();
  const selected = data.assignments.filter(item => before.has(item.wcaId));
  for (const item of selected) {
    const team = teams.get(item.teamId);
    if (team) assignments.set(item.wcaId, [...(assignments.get(item.wcaId) ?? []), team]);
  }
  const changed: string[] = [];
  let edited = false;
  for (const [id, version] of before) {
    // An edit during this request wins both in the cache and in the editable view.
    if ((versions.get(id) ?? 0) !== version) {
      edited = true;
      const saved = getWcaPersonTeams(id) ?? [];
      assignments.set(id, saved);
      for (const team of saved) teams.set(team.id, team);
      continue;
    }
    if (updateTeams(id, assignments.get(id) ?? [])) changed.push(id);
  }
  notify(changed);
  if (!edited) return { teams: data.teams, assignments: selected };
  return {
    teams: [...teams.values()].sort((a, b) => a.id - b.id),
    assignments: [...assignments.keys()].sort().flatMap(wcaId =>
      assignments.get(wcaId)!.map(team => ({ wcaId, teamId: team.id }))),
  };
}

/** The API orders assignments by person and team, independent of request order.
 * Share only concurrent, identical sets. Keep the server's validation of oversized lists. */
function readDirectory(ids: string[]) {
  if (ids.length > 100 || !ids.every(isWcaIdFormat)) return listWcaTeams(ids);
  const key = [...new Set(ids)].sort().join(',');
  const active = directoryReads.get(key);
  if (active) return active;
  const read = loadDirectory(ids).finally(() => {
    if (directoryReads.get(key) === read) directoryReads.delete(key);
  });
  directoryReads.set(key, read);
  return read;
}

export async function fetchWcaTeamDirectory(ids: string[]): Promise<WcaTeamsResponse> {
  const data = await readDirectory(ids);
  // Editors own their response. A local change cannot mutate another view or a badge.
  return { teams: data.teams.map(t => ({ ...t })), assignments: data.assignments.map(a => ({ ...a })) };
}

export async function saveWcaPersonTeams(wcaId: string, names: string[]) {
  const result = await saveWcaTeams(wcaId, names);
  // A write may create a team, changing the catalogue even for an empty roster.
  directoryReads.clear();
  versions.set(wcaId, (versions.get(wcaId) ?? 0) + 1);
  notify(updateTeams(wcaId, result.teams) ? [wcaId] : []);
  return result;
}

async function flush() {
  scheduled = false;
  const ids = [...pending];
  pending.clear();
  ids.forEach(id => inFlight.add(id));
  // The API accepts 100 people per request; bound concurrency on large tables.
  for (let offset = 0; offset < ids.length; offset += 100) {
    const batch = ids.slice(offset, offset + 100);
    try { await readDirectory(batch); }
    catch { /* Decorative badges never prevent names/results from rendering. Retry on a later mount. */ }
    finally { batch.forEach(id => inFlight.delete(id)); }
  }
}
export function requestWcaPersonTeams(wcaId: string) {
  if (!isWcaIdFormat(wcaId) || inFlight.has(wcaId)) return;
  const cached = entries.get(wcaId);
  if (cached && Date.now() - cached.fetchedAt < FRESH_MS) return;
  pending.add(wcaId);
  if (!scheduled) {
    scheduled = true;
    setTimeout(() => { void flush(); }, 0);
  }
}
