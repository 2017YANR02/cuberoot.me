// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CompetitionSeatRuling } from '@/components/competitions/CompetitionSeatRuling';
import { ruleCompetitionDuelSeat } from '@/lib/online-competition-api';

vi.mock('@/lib/online-competition-api', () => ({ ruleCompetitionDuelSeat: vi.fn() }));
vi.mock('@/components/competitions/CompetitionEvidenceFiles', () => ({ CompetitionEvidenceFiles: () => null }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
beforeEach(() => { document.body.append(host); root = createRoot(host); vi.clearAllMocks(); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

function renderSeat(state: 'held' | 'suspected' | 'submitted', chief = true) {
  act(() => root.render(createElement(CompetitionSeatRuling, {
    chief, connected: true, target: 'Table 1', matchId: 'match', gameNumber: 2,
    side: 'a', registrationId: 'entry', project: '333', ordinary: true, onApplied() {},
    seat: { result: null, claim: { revision: 'revision', state, result: { centiseconds: 500, penalty: 'none' } } },
  })));
}
function choose(action: string) {
  act(() => Array.from(host.querySelectorAll('button')).find(button => button.textContent === action)!.click());
  setText(host.querySelector('textarea')!, 'review');
  return host.querySelector<HTMLButtonElement>('button[type=submit]')!;
}
function setText(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

it.each(['held', 'suspected'] as const)('allows the chief to rule %s DNF without a video', async state => {
  renderSeat(state);
  const submit = choose('判本局 DNF');
  await act(async () => submit.click());
  expect(ruleCompetitionDuelSeat).toHaveBeenCalledWith('match', expect.objectContaining({ action: 'DNF', note: 'review' }), expect.any(String));
});

it('keeps video mandatory for disqualification', () => {
  renderSeat('suspected');
  expect(choose('判定作弊并取消本组资格').disabled).toBe(true);
});
it('keeps video mandatory for a non-chief on a held seat', () => {
  renderSeat('held', false);
  expect(choose('判本局 DNF').disabled).toBe(true);
});
it('limits duel time corrections to 120 seconds before submission', async () => {
  renderSeat('submitted');
  const submit = choose('更正用时');
  setText(host.querySelector('input')!, '120.01');
  expect(submit.disabled).toBe(true);
  expect(host.querySelector('[role="alert"]')?.textContent).toContain('120');
  setText(host.querySelector('input')!, '120.00');
  await act(async () => submit.click());
  expect(ruleCompetitionDuelSeat).toHaveBeenCalledWith('match', expect.objectContaining({ action: 'correct', centiseconds: 12000 }), expect.any(String));
});
