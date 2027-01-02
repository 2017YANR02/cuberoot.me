// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as roomApi from '@cuberoot/timer-ui/practice/trainer-room-api';
import { chainFor, chainLibrary, firstLooks, loadChainCases, pairScope, selection, targetOf } from '@cuberoot/timer-ui/practice/lsll/chain';
import { practiceTurn, replayChain } from '@cuberoot/timer-ui/practice/lsll/attempt';
import { listedZblsCases, solvedZbllKey, zbllRoundKeys } from '@/lib/lsll/class3';
import { lsllCaseFromStoredKey } from '@/lib/lsll/trainer-set';
import { invertAlg } from '@cuberoot/shared/alg-transform';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { caseKey } from '@/lib/trainer-case-key';
import { readPracticeSolves, useTrainerStore, TimerState } from '@/lib/trainer-store';
import { virtualTrainingSessionId } from '@/lib/training-set-metadata';

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });

describe('LSLL continuous practice', () => {
  it('keeps symmetric routes distinct and restores the correct target from saved keys', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
    const starts = listedZblsCases().filter(c => c.stab > 1).map(c => c.id);
    const ends = zbllRoundKeys();
    const scope = pairScope(starts, ends);
    const rows = await loadChainCases(scope);
    expect(new Set(rows.map(caseKey)).size).toBe(starts.length * ends.length);
    const sample = rows[ends.length + 2];
    expect(targetOf(lsllCaseFromStoredKey(caseKey(sample)))).toEqual(targetOf(sample));
    expect(selection(scope)?.l).toEqual(ends);
    expect(selection('pair-0-all-1')).toBeNull();
  });

  it('covers both libraries offline and solves ZBLL, PLL and skip with AUF', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
    const lib = await chainLibrary();
    expect(firstLooks().filter(z => !lib.z.has(z))).toEqual([]);
    expect(zbllRoundKeys().filter(l => !lib.l.has(l))).toEqual([solvedZbllKey()]);
    const z = firstLooks()[0];
    for (const l of [solvedZbllKey(), zbllRoundKeys()[1], zbllRoundKeys()[30]]) {
      const solution = lib.z.get(z)!.moves + ' ' + (lib.l.get(l)?.moves ?? '');
      for (const auf of ['', 'U', 'U2', "U'"]) {
        const chain = chainFor(auf + ' ' + invertAlg(solution) + ' ' + auf, lib, { z, l });
        expect(chain?.l).toBe(l);
        expect(chain?.last === null).toBe(l === solvedZbllKey());
      }
    }
    const round = await loadChainCases('zbls');
    expect(round).toHaveLength(302);
    expect(new Set(round.map(c => targetOf(c)?.l)).size).toBe(302);
  });

  it('measures the actual transition from physical moves, with no split from incomplete input', () => {
    const solution = "R U R' U R U R' U R U2 R' U";
    const moves = solution.split(' ').map((m, i) => practiceTurn(normalizeWcaScramble('z2 ' + m)!, 'z2', i * 100)!);
    const report = replayChain(invertAlg(solution), moves, 1100);
    expect(report?.stages[0].toIdx).toBe(2);
    expect(report?.stages[1].observationMs).toBe(200);
    expect(report?.actual).not.toBe(solvedZbllKey());
    expect(replayChain(invertAlg(solution), moves.slice(0, 5), 400)).toBeNull();
  });

  it('keeps the requested case in front when another ZBLL was actually solved', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
    const z = listedZblsCases().find(c => c.stab > 1)!.id;
    const lib = await chainLibrary();
    const rows = await loadChainCases(pairScope([z], zbllRoundKeys()));
    const seen = new Map<string, typeof rows[number]>();
    const other = rows.find(c => {
      const key = c.name.split(' ').at(-1)!;
      if (seen.has(key)) return true;
      seen.set(key,c);
      return false;
    })!;
    const current = seen.get(other.name.split(' ').at(-1)!)!;
    const target = targetOf(other)!;
    const scramble = invertAlg(lib.z.get(z)!.moves + ' ' + (lib.l.get(target.l)?.moves ?? ''));
    const alternate = chainFor(scramble, lib, target)!;
    const solution = (alternate.first.alg + ' ' + (alternate.last?.alg || alternate.auf)).trim();
    expect(chainFor(scramble, lib, targetOf(current))?.l).toBe(targetOf(current)?.l);
    current.setup = scramble;
    const release = useTrainerStore.getState().activateSessionScope();
    try {
      const store = useTrainerStore.getState();
      store.loadSession('3x3', 'lsll:zbls', [current], {defaultAll: true, noAufDefault: true});
      const original = useTrainerStore.getState();
      expect(original.currentKey).toBe(caseKey(current));
      // Replay a valid alternate ending for this same ZBLS.
      expect(original.currentScramble).toBe(scramble);
      store.startTimer(100);
      solution.split(' ').forEach((m,i) => store.recordChainTurn(m, 100 + i*100, ''));
      store.stopTimer(solution.split(' ').length * 100, 'smart-cube');
      store.setTimerState(TimerState.NOT_RUNNING);
      const result = useTrainerStore.getState();
      expect(result.solves.at(-1)?.chain?.missed).toBe(true);
      expect(result.currentKey).toBe(original.currentKey);
      expect(result.recapPos).toBe(original.recapPos);
    } finally { release(); }
  });

  it.each(['zbls', 'random'])('preserves %s session rules on remount without leaking them to global preferences', async scope => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
    const [seed] = await loadChainCases(scope);
    const store = useTrainerStore.getState();
    const prefs = { preAuf: true, postAuf: true, mode: 'recap' };
    localStorage.setItem('trainer:prefs', JSON.stringify(prefs));
    let release = store.activateSessionScope();
    try {
      store.hydratePrefs();
      store.loadSession('3x3', 'lsll:' + scope, [seed], { defaultAll: true, noAufDefault: true });
      const key = useTrainerStore.getState().currentKey;
      release();
      release = store.activateSessionScope();
      store.hydratePrefs();
      expect(useTrainerStore.getState()).toMatchObject({
        currentKey: key, preAuf: false, postAuf: false, mode: scope === 'random' ? 'train' : 'recap',
      });

      // A per-session AUF override survives navigation, but changing another switch
      // must never persist the session's other defaults to ordinary sets.
      store.setPreAuf(true);
      store.setShowStats(false);
      expect(JSON.parse(localStorage.getItem('trainer:prefs')!)).toMatchObject({ ...prefs, showStats: false });
      store.hydratePrefs();
      expect(useTrainerStore.getState()).toMatchObject({ preAuf: true, postAuf: false });
      store.loadSession('3x3', 'pll', []);
      expect(useTrainerStore.getState()).toMatchObject(prefs);
    } finally { release(); }
  });

  it('keeps both targets on random draws and the two queued scrambles', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
    const [seed] = await loadChainCases('random');
    const release = useTrainerStore.getState().activateSessionScope();
    try {
      useTrainerStore.getState().loadSession('3x3', 'lsll:random', [seed], { defaultAll: true, noAufDefault: true });
      const st = useTrainerStore.getState();
      expect(st.mode).toBe('train');
      for (const key of [st.currentKey, st.peek?.key, st.peek2?.key]) {
        const target = targetOf(st.cases.find(c => caseKey(c) === key));
        expect(firstLooks()).toContain(target?.z);
        expect(zbllRoundKeys()).toContain(target?.l);
      }
    } finally { release(); }
  });

  it('shares a full random round and reconstructs unseen combinations without changing solo selection', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
    const seed = await loadChainCases('random');
    const release = useTrainerStore.getState().activateSessionScope();
    try {
      useTrainerStore.getState().loadSession('3x3', 'lsll:random', seed, { defaultAll: true, noAufDefault: true });
      const solo = useTrainerStore.getState();
      const total = firstLooks().length;
      const create = vi.spyOn(roomApi, 'createRoom').mockResolvedValue({
        code: '0012', puzzle: '3x3', set: 'lsll_random', order: 'shuffle', round: 1, total,
      });
      const claim = vi.spyOn(roomApi, 'claimRoomBatch').mockImplementation(async () => ({
        kind: 'cases', round: 1, total,
        cases: create.mock.calls[0][3].filter(key => !solo.selected.includes(key)).slice(0, 3)
          .map((caseKey, index) => ({ caseKey, index })),
      }));
      await solo.createRoom();
      const keys = create.mock.calls[0][3];
      expect(new Set(keys).size).toBe(total);
      expect(keys.every(key => lsllCaseFromStoredKey(key))).toBe(true);
      await vi.waitFor(() => expect(useTrainerStore.getState().roomBusy).toBe(false));
      const room = useTrainerStore.getState();
      expect(room.selected).toEqual(solo.selected);
      expect(claim).toHaveBeenCalled();
      expect(room.currentKey).toBe(keys.find(key => !solo.selected.includes(key)));
      expect(room.peek?.key).toBeTruthy();
      expect(room.mode).toBe('recap');
      room.leaveRoom();
      expect(useTrainerStore.getState().mode).toBe('train');

    } finally { release(); vi.restoreAllMocks(); }
  });

  it('merges the two first-round histories once without erasing the old record', () => {
    const id = virtualTrainingSessionId('3x3', 'lsll', null, false);
    expect(id).toBe(virtualTrainingSessionId('3x3', 'lsll', 'zbls', false));
    const write = (name: string, at: number) => localStorage.setItem('trainer:3x3/' + name,
      JSON.stringify({ selected: [], solves: [{ at, ms: 2000, caseKey: 'x', caseName: 'x', scramble: 'R' }] }));
    write('lsll', 1);
    write(id, 2);
    expect(readPracticeSolves(id).map(s => s.at)).toEqual([1, 2]);
    expect(readPracticeSolves(id)).toHaveLength(2);
    expect(readPracticeSolves('lsll')).toHaveLength(1);
  });
});
