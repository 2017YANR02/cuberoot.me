import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { WcaTeamsResponse } from '@/lib/wca-teams-api';

const api = vi.hoisted(() => ({ listWcaTeams: vi.fn(), saveWcaTeams: vi.fn() }));
vi.mock('@/lib/wca-teams-api', () => api);
const empty: WcaTeamsResponse = { teams: [], assignments: [] };

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  api.listWcaTeams.mockReset().mockResolvedValue(empty);
  api.saveWcaTeams.mockReset();
});
afterEach(() => { vi.useRealTimers(); });

it('shares the same in-flight roster across two views and badges without sharing mutable data', async () => {
  const directory = await import('@/lib/wca-team-directory');
  const a = '2023GENG02', b = '2023XIUY01';
  const reply = Promise.withResolvers<WcaTeamsResponse>();
  api.listWcaTeams.mockReturnValue(reply.promise);
  const ids = [b, a];
  const first = directory.fetchWcaTeamDirectory(ids);
  const second = directory.fetchWcaTeamDirectory([a, b]);
  directory.requestWcaPersonTeams(a);
  directory.requestWcaPersonTeams(b);
  await vi.advanceTimersByTimeAsync(0);
  expect(api.listWcaTeams).toHaveBeenCalledTimes(1);
  expect(ids).toEqual([b, a]);
  const data = { teams: [{ id: 1, name: 'GAN' }], assignments: [{ wcaId: a, teamId: 1 }] };
  reply.resolve(data);
  const [left, right] = await Promise.all([first, second]);
  expect(left).toEqual(data);
  left.assignments[0].teamId = 9;
  left.teams[0].name = 'Changed locally';
  expect(right.assignments[0].teamId).toBe(1);
  expect(right.teams[0].name).toBe('GAN');
  expect(directory.getWcaPersonTeams(a)?.[0].name).toBe('GAN');
  expect(directory.getWcaPersonTeams(b)).toEqual([]);
  await directory.fetchWcaTeamDirectory(ids);
  expect(api.listWcaTeams).toHaveBeenCalledTimes(2);
});

it('keeps distinct, overlapping and empty rosters separate and allows retry after shared failure', async () => {
  const directory = await import('@/lib/wca-team-directory');
  const a = '2023GENG02', b = '2023XIUY01';
  api.listWcaTeams.mockImplementation(async (ids: string[]) => ({
    teams: [{ id: 1, name: 'GAN' }], assignments: [...ids, '2023EXTR01'].map(wcaId => ({ wcaId, teamId: 1 })),
  }));
  const rosters = [[a, b], [a], [b], []];
  const responses = await Promise.all(rosters.map(ids => directory.fetchWcaTeamDirectory(ids)));
  expect(responses.map(data => data.assignments.map(a => a.wcaId))).toEqual(rosters);
  expect(directory.getWcaPersonTeams('2023EXTR01')).toBeUndefined();
  expect(api.listWcaTeams).toHaveBeenCalledTimes(4);
  api.listWcaTeams.mockRejectedValueOnce(new Error('offline'));
  const failures = await Promise.allSettled([directory.fetchWcaTeamDirectory([b, a]), directory.fetchWcaTeamDirectory([a, b])]);
  expect(failures.map(result => result.status)).toEqual(['rejected', 'rejected']);
  expect((await directory.fetchWcaTeamDirectory([a, b])).assignments).toHaveLength(2);
  expect(api.listWcaTeams).toHaveBeenCalledTimes(6);
});

it('starts a fresh read after a save and never lets an older completion clear it or undo the edit', async () => {
  const directory = await import('@/lib/wca-team-directory');
  const id = '2023GENG02';
  const old = Promise.withResolvers<WcaTeamsResponse>();
  const fresh = Promise.withResolvers<WcaTeamsResponse>();
  api.listWcaTeams.mockReturnValueOnce(old.promise).mockReturnValueOnce(fresh.promise);
  const first = directory.fetchWcaTeamDirectory([id]);
  const saved = { teams: [{ id: 1, name: 'GAN' }], assignments: [{ wcaId: id, teamId: 1 }] };
  api.saveWcaTeams.mockResolvedValueOnce({ teams: saved.teams });
  await directory.saveWcaPersonTeams(id, ['GAN']);
  const second = directory.fetchWcaTeamDirectory([id]);
  expect(api.listWcaTeams).toHaveBeenCalledTimes(2);
  old.resolve(empty);
  expect(await first).toEqual(saved);
  const third = directory.fetchWcaTeamDirectory([id]);
  fresh.resolve(saved);
  expect(await Promise.all([second, third])).toEqual([saved, saved]);
  expect(api.listWcaTeams).toHaveBeenCalledTimes(2);
});

it('batches and deduplicates people, skips invalid IDs, and caches absent teams until stale', async () => {
  const directory = await import('@/lib/wca-team-directory');
  const ids = Array.from({ length: 101 }, (_, i) => `2023TEST${String(i + 1).padStart(2, '0')}`);
  // WCA IDs have exactly two trailing digits; use a second surname for person 101.
  ids[99] = '2023TESS01';
  ids[100] = '2023TESS02';
  for (const id of [...ids, ...ids, '', 'u123']) directory.requestWcaPersonTeams(id);
  await vi.runAllTimersAsync();
  expect(api.listWcaTeams.mock.calls.map(([batch]) => batch.length)).toEqual([100, 1]);
  expect(api.listWcaTeams.mock.calls.flatMap(([batch]) => batch)).toEqual(ids);
  expect(directory.getWcaPersonTeams(ids[0])).toEqual([]);
  directory.requestWcaPersonTeams(ids[0]);
  await vi.runAllTimersAsync();
  expect(api.listWcaTeams).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(60_000);
  directory.requestWcaPersonTeams(ids[0]);
  await vi.runAllTimersAsync();
  expect(api.listWcaTeams).toHaveBeenCalledTimes(3);
});

it('deduplicates in-flight requests and allows retry after failure without recording absence', async () => {
  const directory = await import('@/lib/wca-team-directory');
  let reject!: (error: Error) => void;
  api.listWcaTeams.mockReturnValueOnce(new Promise((_, fail) => { reject = fail; }));
  directory.requestWcaPersonTeams('2023GENG02');
  await vi.advanceTimersByTimeAsync(0);
  directory.requestWcaPersonTeams('2023GENG02');
  expect(api.listWcaTeams).toHaveBeenCalledTimes(1);
  reject(new Error('offline'));
  await vi.runAllTimersAsync();
  expect(directory.getWcaPersonTeams('2023GENG02')).toBeUndefined();
  directory.requestWcaPersonTeams('2023GENG02');
  await vi.runAllTimersAsync();
  expect(api.listWcaTeams).toHaveBeenCalledTimes(2);
});

it('notifies badges after edits and prevents an older fetch from undoing a saved team or removal', async () => {
  const directory = await import('@/lib/wca-team-directory');
  const listener = vi.fn();
  const unsubscribe = directory.subscribeWcaTeams(listener);
  const gan = { id: 1, name: 'GAN' };
  const cubicle = { id: 2, name: 'Cubicle' };
  for (const saved of [[gan, cubicle], [gan], []]) {
    let resolve!: (data: WcaTeamsResponse) => void;
    api.listWcaTeams.mockReturnValueOnce(new Promise<WcaTeamsResponse>(done => { resolve = done; }));
    const reading = directory.fetchWcaTeamDirectory(['2023GENG02']);
    api.saveWcaTeams.mockResolvedValueOnce({ teams: saved });
    await directory.saveWcaPersonTeams('2023GENG02', saved.map(team => team.name));
    expect(directory.getWcaPersonTeams('2023GENG02')).toEqual(saved);
    expect(listener).toHaveBeenCalled();
    resolve({ teams: [gan], assignments: saved.length ? [] : [{ wcaId: '2023GENG02', teamId: 1 }] });
    expect((await reading).assignments).toEqual(saved.map(team => ({ wcaId: '2023GENG02', teamId: team.id })));
    expect(directory.getWcaPersonTeams('2023GENG02')).toEqual(saved);
  }
  unsubscribe();
});

it('retains every membership and a stable snapshot for badges', async () => {
  const directory = await import('@/lib/wca-team-directory');
  const teams = [{ id: 1, name: 'MFG' }, { id: 2, name: 'Cubicle' }];
  api.listWcaTeams.mockResolvedValueOnce({ teams, assignments: teams.map(team => ({ wcaId: '2023XIUY01', teamId: team.id })) });
  await directory.fetchWcaTeamDirectory(['2023XIUY01']);
  const snapshot = directory.getWcaPersonTeams('2023XIUY01');
  expect(snapshot).toEqual(teams);
  expect(directory.getWcaPersonTeams('2023XIUY01')).toBe(snapshot);
});

it('updates only badges whose memberships changed and preserves the cache on failed refresh', async () => {
  const directory = await import('@/lib/wca-team-directory');
  const id = '2023XIUY01';
  const other = '2023GENG02';
  const team = { id: 1, name: 'MFG' };
  const assignments = [{ wcaId: id, teamId: team.id }];
  api.listWcaTeams.mockResolvedValue({ teams: [team], assignments });
  await directory.fetchWcaTeamDirectory([id, other]);
  const snapshot = directory.getWcaPersonTeams(id);
  const badge = vi.fn();
  const secondBadge = vi.fn();
  const unrelated = vi.fn();
  const remove = directory.subscribeWcaTeams(badge, id);
  const removeSecond = directory.subscribeWcaTeams(secondBadge, id);
  const removeOther = directory.subscribeWcaTeams(unrelated, other);
  // A refresh yields new objects even for unchanged assignments.
  api.listWcaTeams.mockResolvedValueOnce({ teams: [{ ...team }], assignments });
  await directory.fetchWcaTeamDirectory([id, other]);
  expect(directory.getWcaPersonTeams(id)).toBe(snapshot);
  expect(badge).not.toHaveBeenCalled();
  api.listWcaTeams.mockRejectedValueOnce(new Error('offline'));
  await expect(directory.fetchWcaTeamDirectory([id])).rejects.toThrow('offline');
  expect(directory.getWcaPersonTeams(id)).toBe(snapshot);
  api.listWcaTeams.mockResolvedValueOnce({ teams: [{ ...team, name: 'New name' }], assignments });
  await directory.fetchWcaTeamDirectory([id]);
  expect(badge).toHaveBeenCalledTimes(1);
  expect(secondBadge).toHaveBeenCalledTimes(1);
  remove();
  api.saveWcaTeams.mockResolvedValueOnce({ teams: [] });
  await directory.saveWcaPersonTeams(id, []);
  expect(badge).toHaveBeenCalledTimes(1);
  expect(secondBadge).toHaveBeenCalledTimes(2);
  expect(unrelated).not.toHaveBeenCalled();
  removeSecond();
  removeOther();
});
