// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CompetitionSelfTimer } from '@/components/competitions/CompetitionSelfTimer';
import { DuelTimer } from '@/components/competitions/DuelTimer';
import type { CompetitionDuel } from '@/lib/online-competition-api';

const api = vi.hoisted(() => ({ setCompetitionDuelPhase: vi.fn(), recordCompetitionDuel: vi.fn() }));
vi.mock('@/lib/online-competition-api', () => api);
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const epoch = Date.parse('2026-11-25T04:00:00Z');
const iso = (value: number) => new Date(value).toISOString();
const now = () => new Date().toISOString();

function duel(overrides?: Partial<NonNullable<CompetitionDuel['activeGame']>>): CompetitionDuel {
  return {
    id: 'match', eventId: 'event', project: '333', device: 'ordinary', status: 'in_progress', registrationId: 'a',
    supervisionMode: 'offline', requiresSupervision: false, checkedIn: false,
    ownName: 'Alice', opponentName: 'Bob', ownScore: 1, opponentScore: 0,
    serverNow: iso(epoch), gameNumber: 2, startAt: iso(epoch - 5000), canPlay: true,
    scramble: 'R U', ownReady: true, opponentReady: true, ownResult: null, opponentFinished: false, runId: null, opponentPhase: null,
    activeGame: { gameNumber: 2, authoritativeTiming: true, inspectAt: null, solveAt: null,
      scrambleDeadlineAt: iso(epoch + 55_000), inspectionSeconds: 15, ...overrides },
  };
}

describe('ordinary duel timer', () => {
  let host: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  const keyboard = (type: 'keydown' | 'keyup', key = ' ') => {
    const event = new KeyboardEvent(type, { key, code: key === ' ' ? 'Space' : 'KeyK', cancelable: true });
    window.dispatchEvent(event);
    return event;
  };
  const button = (label: string) => Array.from(host.querySelectorAll('button')).find(element => element.textContent === label)!;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
    vi.setSystemTime(epoch);
    localStorage.clear();
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    api.setCompetitionDuelPhase.mockReset().mockImplementation(async (_id, _game, phase) => ({
      inspectAt: iso(epoch), solveAt: phase === 'solving' ? now() : null,
    }));
    api.recordCompetitionDuel.mockReset().mockImplementation(async (_id, _game, result) => ({ recorded: true, result }));
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.useRealTimers();
  });

  it('uses held Space to start directly and another key to stop', async () => {
    await act(async () => root.render(createElement(DuelTimer, { duel: duel(), clockOffset: epoch, onSaved: vi.fn() })));
    expect(host.querySelector('output')?.textContent).toBe('0.00');
    await act(async () => {
      keyboard('keydown');
      vi.advanceTimersByTime(100);
      keyboard('keyup');
    });
    expect(api.setCompetitionDuelPhase).not.toHaveBeenCalled();
    await act(async () => {
      expect(keyboard('keydown').defaultPrevented).toBe(true);
      vi.advanceTimersByTime(310);
    });
    expect(host.querySelector('output')?.hasAttribute('data-ready')).toBe(true);
    expect(api.setCompetitionDuelPhase).not.toHaveBeenCalled();
    await act(async () => { keyboard('keyup'); });
    expect(api.setCompetitionDuelPhase).toHaveBeenCalledExactlyOnceWith('match', 2, 'solving');
    await act(async () => {
      vi.advanceTimersByTime(1234);
      expect(keyboard('keydown', 'k').defaultPrevented).toBe(true);
    });
    expect(host.querySelector('output')?.textContent).toBe('1.23');
    await act(async () => button('提交本局成绩').click());
    expect(api.recordCompetitionDuel).toHaveBeenCalledWith('match', 2, { centiseconds: 123, penalty: 'none' }, expect.any(String));
  });

  it('displays the penalized time but submits the raw solve with exactly one +2', async () => {
    const result = { centiseconds: 843, penalty: '+2' };
    localStorage.setItem('competition-duel-result:match:2', JSON.stringify({ key: 'pending', result }));
    await act(async () => root.render(createElement(DuelTimer, { duel: duel(), clockOffset: epoch, onSaved: vi.fn() })));
    expect(host.querySelector('output')?.textContent).toBe('10.43 (+2)');
    await act(async () => button('提交本局成绩').click());
    expect(api.recordCompetitionDuel).toHaveBeenCalledExactlyOnceWith('match', 2, result, 'pending');
    expect(host.querySelector('output')?.textContent).toBe('10.43 (+2)');
  });

  it('keeps a 1:58 stop during the three seconds before confirmation', async () => {
    await act(async () => root.render(createElement(DuelTimer, {
      duel: duel({ inspectAt: iso(epoch), solveAt: iso(epoch) }), clockOffset: epoch, onSaved: vi.fn(),
    })));
    await act(async () => { vi.advanceTimersByTime(118_000); keyboard('keydown', 'k'); });
    await act(async () => { vi.advanceTimersByTime(3_000); });
    expect(api.setCompetitionDuelPhase).not.toHaveBeenCalled();
    await act(async () => button('提交本局成绩').click());
    expect(api.recordCompetitionDuel).toHaveBeenCalledExactlyOnceWith('match', 2, { centiseconds: 11800, penalty: 'none' }, expect.any(String));
  });

  it('keeps a self-service timer idle until the entrant holds and releases Space', async () => {
    const onResult = vi.fn();
    await act(async () => root.render(createElement(CompetitionSelfTimer, { disabled: false, onResult })));
    await act(async () => { keyboard('keydown'); keyboard('keyup'); });
    await act(async () => { vi.advanceTimersByTime(15100); });
    expect(host.querySelector('output')?.textContent).toBe('0.00');
    expect(onResult).not.toHaveBeenCalled();
    await act(async () => { keyboard('keydown'); vi.advanceTimersByTime(300); keyboard('keyup'); });
    await act(async () => { vi.advanceTimersByTime(5820); keyboard('keydown', 'k'); });
    expect(onResult).toHaveBeenCalledExactlyOnceWith({ centiseconds: 582, penalty: 'none' });
    expect(host.querySelector('output')?.textContent).toBe('5.82');
    expect(api.setCompetitionDuelPhase).not.toHaveBeenCalled();
    expect(api.recordCompetitionDuel).not.toHaveBeenCalled();
  });

  it('fills a DNF when a self-service solve runs out', async () => {
    const onResult = vi.fn();
    await act(async () => root.render(createElement(CompetitionSelfTimer, { disabled: false, onResult })));
    await act(async () => { keyboard('keydown'); vi.advanceTimersByTime(300); keyboard('keyup'); });
    await act(async () => { vi.advanceTimersByTime(120100); });
    expect(onResult).toHaveBeenCalledExactlyOnceWith({ centiseconds: null, penalty: 'DNF' });
    expect(host.querySelector('output')?.textContent).toBe('DNF');
  });

  it('restores inspection from the server timestamp and submits DNF after the grace period', async () => {
    api.setCompetitionDuelPhase.mockResolvedValueOnce({ inspectAt: iso(epoch - 14_000), solveAt: null })
      .mockResolvedValueOnce({ inspectAt: iso(epoch - 14_000), solveAt: null, result: { centiseconds: null, penalty: 'DNF' } });
    await act(async () => root.render(createElement(DuelTimer, {
      duel: duel({ inspectAt: iso(epoch - 14_000) }), clockOffset: epoch, onSaved: vi.fn(),
    })));
    expect(host.querySelector('output')?.textContent).toBe('1s');
    await act(async () => { vi.advanceTimersByTime(1500); });
    expect(host.querySelector('output')?.textContent).toBe('+2');
    await act(async () => { vi.advanceTimersByTime(1700); });
    expect(host.querySelector('output')?.textContent).toBe('DNF');
    expect(api.setCompetitionDuelPhase).toHaveBeenCalledWith('match', 2, 'timeout');
    expect(host.querySelector('[aria-label="长按计时区准备起表"]')).toBeNull();
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(api.setCompetitionDuelPhase).toHaveBeenCalledTimes(2);
    expect(button('提交本局成绩').disabled).toBe(true);
    expect(api.recordCompetitionDuel).not.toHaveBeenCalled();
  });

  it('keeps the timing face accessible for starting and stopping', async () => {
    await act(async () => root.render(createElement(DuelTimer, { duel: duel(), clockOffset: epoch, onSaved: vi.fn() })));
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="长按计时区准备起表"]')!.click());
    const stop = host.querySelector<HTMLButtonElement>('[aria-label="点击计时数字停表"]')!;
    await act(async () => { stop.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); });
    expect(stop.isConnected).toBe(true);
    await act(async () => {
      vi.advanceTimersByTime(1700);
      stop.click();
    });
    expect(host.querySelector('output')?.textContent).toBe('1.70');
  });
});
