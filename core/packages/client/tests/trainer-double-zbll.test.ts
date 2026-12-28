import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlgCase } from '@cuberoot/shared/alg';
const orientation = vi.hoisted(() => ({ swapped: false }));
vi.mock('@cuberoot/timer-ui/practice/double-zbll', () => ({
  doubleZbllSupports: () => true,
  doubleZbllTrainingPair: (top: string, bottom: string) => ({ key: orientation.swapped ? bottom : top,
    bottomKey: orientation.swapped ? top : bottom, scramble: `${top}/${bottom}${orientation.swapped ? '/z2' : ''}` }),
  isDoubleZbllPllCase: (c: AlgCase) => c.subgroup.startsWith('PLL/'),
  doubleZbllPllCases: () => Array.from({ length: 21 }, (_, i) => ({ subgroup: 'PLL/PLL', name: String(i), setup: 'R', standard: 'R', algs: [], sticker: { kind: 'pll' } })),
}));
const saved = new Map<string, string>();
Object.assign(globalThis, {
  window: { location: { pathname: '/' }, addEventListener() {} },
  localStorage: { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => saved.set(key, value), removeItem: (key: string) => saved.delete(key), get length() { return saved.size; }, key: (i: number) => [...saved.keys()][i] ?? null },
});
const { useTrainerStore: store, completedRecapCount, TimerState } = await import('@/lib/trainer-store');
const cases = ['A', 'B', 'C', 'D', 'E'].map(name => ({ subgroup: 'T', name, setup: "R U R'", standard: "R U R'", algs: [], sticker: { kind: 'pll' } }) as unknown as AlgCase);
const current = () => { const { hist } = store.getState(); return hist.list[hist.idx]; };
function boot(count: number) {
  const st = store.getState(); st.loadSession('3x3', 'zbll', cases.slice(0, count));
  st.setSelected(cases.slice(0, count).map(c => `T|${c.name}`)); st.setMode('recap'); st.setRecapOrder('seq'); st.setDoubleZbll(true);
}
beforeEach(() => { orientation.swapped = false; saved.clear(); store.setState({ doubleZbll: false, scope: null, timerState: TimerState.NOT_RUNNING, mode: 'recap', multiScramble: false, showRecapRoundEnd: true }); });
describe('Double ZBLL trainer', () => {
  it.each([false, true])('resumes paired draws through another set and the selector (PLL %s)', includePll => {
    let release = store.getState().activateSessionScope();
    boot(5);
    store.getState().setDoubleZbllIncludePll(includePll);
    store.getState().nextScramble();
    const entry = current();
    const preview = store.getState().peek;
    release();
    release = store.getState().activateSessionScope();
    store.getState().loadSession('3x3', 'oll', cases, { defaultAll: true });
    release();
    release = store.getState().activateSessionScope();
    store.getState().loadSession('3x3', 'zbll', cases);
    release();
    store.getState().activateSessionScope();
    store.getState().setDoubleZbll(true);
    expect(current()).toBe(entry);
    expect(store.getState().peek).toBe(preview);
    expect(store.getState().currentScramble).toBe(entry.scramble);
  });

  it('keeps swapped layer identities, previews, coverage and saved solves aligned', () => {
    orientation.swapped = true;
    boot(5);
    expect(current()).toMatchObject({ key: 'T|B', bottomKey: 'T|A', name: 'B', scramble: 'T|A/T|B/z2' });
    expect(store.getState().currentKey).toBe('T|B');
    expect(store.getState().currentScramble).toBe(current().scramble);
    const preview = store.getState().peek;
    expect(preview).toMatchObject({ key: 'T|D', bottomKey: 'T|C' });
    store.getState().setPreAuf(false);
    expect(store.getState().peek).toEqual(preview);
    vi.useFakeTimers();
    store.getState().startTimer(1000); store.getState().stopTimer(9000);
    expect(store.getState().solves[0]).toMatchObject({ caseKey: 'T|B', bottomKey: 'T|A', scramble: 'T|A/T|B/z2' });
    vi.clearAllTimers(); vi.useRealTimers();
    store.setState({ timerState: TimerState.NOT_RUNNING });
    store.getState().nextScramble(); expect(current()).toEqual(preview);
    expect(completedRecapCount(current().recap, false)).toBe(2);
  });
  it('consumes both layers once, preserves previews and accounts for the odd tail', () => {
    boot(5);
    expect(current().scramble).toBe('T|A/T|B');
    expect(completedRecapCount(current().recap, false)).toBe(0);
    const preview = store.getState().peek;
    expect(preview?.scramble).toBe('T|C/T|D');
    store.getState().setPreAuf(false);
    expect(store.getState().peek).toEqual(preview);
    store.getState().nextScramble(); expect(current()).toEqual(preview);
    expect(completedRecapCount(current().recap, false)).toBe(2);
    store.getState().nextScramble(); expect(current().scramble).toBe('T|E/T|E');
    expect(current().recap).toEqual({ pos: 5, total: 5, count: 1 });
    expect(completedRecapCount(current().recap, false)).toBe(4);
    store.getState().nextScramble(); expect(store.getState().recapRoundDone).toBe(true);
    expect(completedRecapCount(current().recap, true)).toBe(5);
  });
  it('supports one selected case and rejects incompatible modes', () => {
    boot(1); expect(current().scramble).toBe('T|A/T|A');
    store.getState().setMode('memo'); expect(store.getState().mode).toBe('recap');
    store.getState().setScrambleKind('inv'); expect(store.getState().scrambleKind).toBe('htm');
  });
  it('replaces both layers and previews when selection or scope changes', () => {
    boot(5);
    store.getState().setSelected(['T|D', 'T|E']);
    expect(current().scramble).toBe('T|D/T|E');
    expect(current().recap).toEqual({ pos: 2, total: 2, count: 2 });
    expect(store.getState().hist.list).toHaveLength(1);
    expect(store.getState().peek?.scramble).toBe('T|D/T|E');
    store.getState().setSelected(cases.map(c => `T|${c.name}`));
    expect(current().scramble).toBe('T|A/T|B');
    store.getState().setScope(['T|A', 'T|B', 'T|E']);
    expect(current().recap).toEqual({ pos: 2, total: 3, count: 2 });
    expect(store.getState().peek?.scramble).toBe('T|E/T|E');
    store.getState().setSelected([]);
    expect(store.getState().currentScramble).toBeNull();
    expect(store.getState().hist.list).toHaveLength(0);
  });
  it('adds PLL to the selected scope, removes it cleanly and remembers the toggle', () => {
    boot(2);
    store.getState().setScope(['T|A']);
    store.getState().setDoubleZbllIncludePll(true);
    expect(store.getState().cases).toHaveLength(23);
    expect(store.getState().selected).toHaveLength(23);
    expect(store.getState().scope).toHaveLength(22);
    expect(current().scramble).toBe('T|A/PLL/PLL|0');
    store.getState().setDoubleZbllIncludePll(false);
    expect(store.getState().cases).toHaveLength(2);
    expect(store.getState().scope).toEqual(['T|A']);
    expect(current().scramble).toBe('T|A/T|A');
    expect(store.getState().hist.list).toHaveLength(1);
    store.getState().setDoubleZbllIncludePll(true);
    store.getState().setDoubleZbll(false);
    expect(store.getState().cases).toHaveLength(2);
    expect(store.getState().selected).toEqual(['T|A', 'T|B']);
    store.getState().setDoubleZbll(true);
    expect(store.getState().doubleZbllIncludePll).toBe(true);
    expect(store.getState().cases).toHaveLength(23);
    store.setState({ timerState: TimerState.RUNNING });
    store.getState().setDoubleZbllIncludePll(false);
    expect(store.getState().doubleZbllIncludePll).toBe(true);
  });
  it('stores paired times separately and restores each mode’s history', () => {
    boot(2);
    vi.useFakeTimers();
    store.getState().startTimer(1000); store.getState().stopTimer(9000);
    expect(store.getState().solves[0].bottomKey).toBe('T|B');
    expect(JSON.parse(saved.get('trainer:3x3/zbll:double')!).solves[0].ms).toBe(8000);
    store.setState({ timerState: TimerState.NOT_RUNNING }); store.getState().setDoubleZbll(false);
    expect(store.getState().solves).toHaveLength(0);
    store.getState().setDoubleZbll(true); expect(store.getState().solves[0].ms).toBe(8000);
    vi.clearAllTimers(); vi.useRealTimers();
  });
});

it('resumes solve grading after returning from a longer double ZBLL history', async () => {
  const { useAlgSrs } = await import('@/lib/alg-srs-store');
  useAlgSrs.getState().loadSrs('3x3', 'zbll');
  vi.useFakeTimers();
  try {
    boot(4);
    const st = store.getState;
    st().setSrsFromSolves(true);
    const attempt = () => {
      st().startTimer(1000);
      st().stopTimer(2000);
      st().setTimerState(TimerState.NOT_RUNNING);
    };
    attempt();
    expect(st().solves[0].bottomKey).toBeTruthy();
    expect(useAlgSrs.getState().recs).toEqual({});
    st().setDoubleZbll(false);
    expect(st().solves).toHaveLength(0);
    const key = st().currentKey!;
    attempt();
    expect(useAlgSrs.getState().recs[key]?.n).toBe(1);
  } finally {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  }
});
