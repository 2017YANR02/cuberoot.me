import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Solve } from '@cuberoot/shared/timer/types';
import { timerWcaCompetitionScrambleSlotIdentity } from '@cuberoot/shared/timer/wca-source-config';
import { markNativeWcaSolve } from '../src/lib/native-timer-wca-mark';

const auth = vi.hoisted(() => ({ getStoredSessionSnapshot: vi.fn(), requestJson: vi.fn() }));
vi.mock('../src/lib/auth', () => auth);

function saved(event: Solve['event'] = '333'): Solve {
  return {
    id: 'one', ts: 1, event, timeMs: 12345, penalty: '+2', scramble: 'R U',
    scrambleSource: {
      kind: 'wca',
      identity: timerWcaCompetitionScrambleSlotIdentity({
        competitionId: 'Test2026', eventId: event, roundTypeId: '1', groupId: 'B',
        isExtra: true, scrambleNumber: 2,
      }),
    },
  };
}

describe('native WCA auto-mark', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    auth.getStoredSessionSnapshot.mockReturnValue({ session: { token: 'saving-account' } });
  });

  it('posts the saved official slot with penalty and centisecond rounding under the saving account', async () => {
    const pending = markNativeWcaSolve(saved(), true);
    auth.getStoredSessionSnapshot.mockReturnValue({ session: { token: 'other-account' } });
    await pending;
    expect(auth.requestJson).toHaveBeenCalledExactlyOnceWith('/scramble-marks', {
      method: 'POST', token: 'saving-account',
      body: { ci: 'Test2026', e: '333', r: '1', g: 'B', x: 1, n: 2, country: '', timeCs: 1435 },
    });
  });

  it('does not publish move counts as elapsed centiseconds', async () => {
    await markNativeWcaSolve({ ...saved('333fm'), timeMs: 31, penalty: 'ok' }, true);
    expect(auth.requestJson.mock.calls[0][1].body).toMatchObject({ e: '333fm', timeCs: null });
  });

  it('skips disabled, invalid, unsolved, non-WCA, unidentifiable and signed-out attempts', async () => {
    await markNativeWcaSolve(saved(), false);
    for (const penalty of ['DNF', 'DNS'] as const) await markNativeWcaSolve({ ...saved(), penalty }, true);
    await markNativeWcaSolve({ ...saved(), timeMs: 0, penalty: 'ok' }, true);
    await markNativeWcaSolve({ ...saved(), scrambleSource: undefined }, true);
    await markNativeWcaSolve({ ...saved(), scrambleSource: { kind: 'wca', identity: 'wca|333' } }, true);
    auth.getStoredSessionSnapshot.mockReturnValue({ session: null });
    await markNativeWcaSolve(saved(), true);
    expect(auth.requestJson).not.toHaveBeenCalled();
  });

  it('propagates offline failure to the best-effort caller without retrying under another account', async () => {
    auth.requestJson.mockRejectedValueOnce(new Error('offline'));
    await expect(markNativeWcaSolve(saved(), true)).rejects.toThrow('offline');
    expect(auth.requestJson).toHaveBeenCalledTimes(1);
  });
});
