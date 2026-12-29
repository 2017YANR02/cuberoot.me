// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type User = { uid: number } | null;
const auth = vi.hoisted(() => ({
  user: { uid: 1 } as User,
  onChange: (_next: User, _prev: User) => {},
  request: vi.fn<typeof fetch>(),
}));
vi.mock('@/lib/auth-store', () => ({
  getAuthUser: () => auth.user,
  getSessionToken: () => auth.user ? 'session-' + auth.user.uid : '',
  subscribeAuthUser: (fn: typeof auth.onChange) => { auth.onChange = fn; },
  getWcaToken: () => '',
}));
vi.mock('@/lib/session-fetch', () => ({ sessionFetch: auth.request }));
vi.mock('@/lib/api-base', () => ({ apiUrl: (path: string) => path }));
vi.mock('@/i18n/tr', () => ({ tr: (input: { en: string }) => input.en }));

function switchTo(next: User) {
  const previous = auth.user;
  auth.user = next;
  auth.onChange(next, previous);
}
const response = (data: unknown) => new Response(JSON.stringify(data));

describe('web practice profiles', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    auth.user = { uid: 1 };
    auth.request.mockReset().mockImplementation(async () =>
      response({ recs: {}, marks: {}, sweeps: {}, daily: [], updatedAt: 0 }));
    localStorage.clear();
  });
  afterEach(() => { vi.useRealTimers(); });

  it('isolates signed-in upgrades, in-memory stores, queued writes and scans across logout and login', async () => {
    const legacy = 'trainer:marks:3x3/pll';
    localStorage.setItem(legacy, JSON.stringify({ old: { s: 'mastered', t: 1 } }));
    const { useAlgSrs, scanLocalSrsOverview } = await import('@/lib/alg-srs-store');
    const { useTrainerMarks, scanLocalOverview } = await import('@/lib/trainer-marks');
    const { usePreferredAlgs } = await import('@/lib/alg-preferred-algs');
    const { useAlgSweep, readLocalSweep } = await import('@/lib/alg-sweep-store');
    expect(scanLocalOverview()).toEqual({});
    useAlgSrs.getState().loadSrs('3x3', 'pll');
    useTrainerMarks.getState().loadMarks('3x3', 'pll');
    useAlgSweep.getState().loadSweep('3x3', 'pll');
    await vi.advanceTimersByTimeAsync(0);
    useAlgSrs.getState().grade('T', 2);
    useTrainerMarks.getState().applyMarks(['T'], { s: 'mastered' });
    useAlgSweep.getState().recordSweep(null, []);
    usePreferredAlgs.getState().setPreferred('3x3', 'pll', 'T', 'R');
    auth.request.mockClear();
    for (const next of [null, { uid: 2 }]) {
      switchTo(next);
      expect(useAlgSrs.getState().recs).toEqual({});
      expect(useAlgSrs.getState().daily).toEqual({});
      expect(useTrainerMarks.getState().marks).toEqual({});
      expect(useAlgSweep.getState().sweep.counts).toEqual({});
      expect(usePreferredAlgs.getState().snapshots).toEqual({});
      expect(scanLocalOverview()).toEqual({});
      expect(scanLocalSrsOverview(Date.now()).recs).toEqual({});
      expect(readLocalSweep('3x3', 'pll').counts).toEqual({});
    }
    await vi.advanceTimersByTimeAsync(2000);
    expect(auth.request).not.toHaveBeenCalled();
    switchTo({ uid: 1 });
    expect(scanLocalOverview()['3x3/pll'].mastered).toBe(1);
    expect(scanLocalSrsOverview(Date.now()).recs['3x3/pll'].T.n).toBe(1);
    expect(readLocalSweep('3x3', 'pll').counts).toEqual({ '': 1 });
    expect(localStorage.getItem(legacy)).toContain('old');
  });

  it('keeps prior guest progress local and separate from a new account', async () => {
    auth.user = null;
    localStorage.setItem('trainer:marks:3x3/pll', JSON.stringify({ A: { s: 'learning', t: 1 } }));
    const { scanLocalOverview } = await import('@/lib/trainer-marks');
    expect(scanLocalOverview()['3x3/pll'].learning).toBe(1);
    switchTo({ uid: 3 });
    expect(scanLocalOverview()).toEqual({});
    switchTo(null);
    expect(scanLocalOverview()['3x3/pll'].learning).toBe(1);
  });
});
