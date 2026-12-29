// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { CompetitionDuelSupervisionDesk } from '@/components/competitions/CompetitionSupervisionDesk';
import type { CompetitionBracketMatch, CompetitionRegistration } from '@/lib/online-competition-api';

const api = vi.hoisted(() => ({ cameras: vi.fn(), rule: vi.fn() }));
vi.mock('@/lib/online-competition-api', async load => ({
  ...await load<typeof import('@/lib/online-competition-api')>(),
  getCompetitionSupervisionCameras: api.cameras,
  ruleCompetitionDuelSeat: api.rule,
}));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => false }));

it('keeps both tables visible and discards an unsubmitted ruling when switching seats', async () => {
  const start = new Date(Date.now() - 1000).toISOString();
  const matches: CompetitionBracketMatch[] = [1, 2].map(number => ({
    id: `table-${number}`, ticketId: 'ticket', project: '333', device: 'ordinary',
    side: 'winners', round: 1, number, bestOf: 3, playerA: `a-${number}`, playerB: `b-${number}`,
    nameA: `选手 A${number}`, nameB: `选手 B${number}`,
    status: 'in_progress', gameNumber: number, gameStartsAt: start, checkedInA: true, checkedInB: true,
    readyA: true, readyB: true, scoreA: 0, scoreB: 0, winner: null, nextWin: null, nextLoss: null,
  }));
  const entries: CompetitionRegistration[] = matches.flatMap(table => [table.playerA!, table.playerB!].map(id => ({
    id, userId: 1, displayName: id, project: '333', device: 'ordinary', sessionId: 'session', orderId: 'order',
    status: 'confirmed', canCheckIn: false, canRecordResult: false, canJoinVideo: true, matchId: table.id, resultRecordedAt: null,
  })));
  const score = (revision: string, centiseconds: number) => ({
    claim: { revision, state: 'submitted', result: { centiseconds, penalty: 'none' } }, result: null,
  });
  api.cameras.mockResolvedValue({
    cameras: { 'table-1': { a: true, b: true }, 'table-2': { a: true, b: true } },
    participants: { 'table-1': { a: 'u1', b: 'u2' }, 'table-2': { a: 'u3', b: 'u4' } },
    rulings: { 'table-1': { game: 1, verification: true, a: score('A1', 836), b: score('B1', 924) },
      'table-2': { game: 2, verification: true, a: score('A2', 844), b: score('B2', 963) } },
  });
  api.rule.mockResolvedValue({ applied: true });
  function Desk() {
    const [id, setId] = useState<string | null>('table-1');
    return createElement(CompetitionDuelSupervisionDesk, {
      competitionId: 'event', matches, entries, activeId: id ?? '', onSelect: setId, onRuling: () => {},
      renderRoom: (match, grid, listen) => createElement('div', { 'data-table': match.id, 'data-listen': listen },
        grid(identity => createElement('span', null, identity))),
    });
  }
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const buttons = () => [...host.querySelectorAll<HTMLButtonElement>('button')];
  vi.useFakeTimers();
  try {
    await act(async () => root.render(createElement(Desk)));
    expect(host.querySelectorAll('.competition-judge-camera-select')).toHaveLength(4);
    expect(host.querySelector('[data-listen=true]')?.getAttribute('data-table')).toBe('table-1');
    await act(async () => buttons().find(button => button.textContent === '罚 +2 秒')!.click());
    expect(host.querySelector('form')?.textContent).toContain('8.36 → 10.36');
    const note = host.querySelector<HTMLTextAreaElement>('form textarea')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(note, '复核录像');
      note.dispatchEvent(new Event('input', { bubbles: true }));
    });
    api.cameras.mockRejectedValueOnce(new Error('offline'));
    await act(async () => vi.advanceTimersByTimeAsync(5000).then(() => {}));
    expect(host.textContent).toContain('机位与成绩刷新失败');
    expect(host.querySelector('form textarea')).toBe(note);
    expect(host.querySelector('[data-table="table-1"]')?.textContent).toContain('u1');
    await act(async () => buttons().find(button => button.textContent === '重试')!.click());
    expect(host.textContent).not.toContain('机位与成绩刷新失败');
    expect(note.value).toBe('复核录像');
    expect(api.cameras).toHaveBeenCalledTimes(3);
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(api.cameras).toHaveBeenCalledTimes(4);
    expect(host.querySelector('form textarea')).toBe(note);
    await act(async () => buttons().find(button => button.getAttribute('aria-label')?.includes('选手 B2'))!.click());
    expect(host.querySelector('form')).toBeNull();
    expect(host.querySelector('[data-listen=true]')?.getAttribute('data-table')).toBe('table-2');
    await act(async () => buttons().find(button => button.textContent === '确认成绩')!.click());
    expect(host.querySelector('form')?.textContent).toContain('第 2 局 B 席 选手 B2');
    await act(async () => host.querySelector<HTMLButtonElement>('form button[type=submit]')!.click());
    expect(api.rule).toHaveBeenCalledExactlyOnceWith('table-2', expect.objectContaining({
      action: 'confirm', gameNumber: 2, side: 'b', revision: 'B2',
    }), expect.any(String));
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
    host.remove();
  }
});
