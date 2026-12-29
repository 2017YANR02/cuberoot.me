// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CompetitionManagement } from '@/components/competitions/OnlineCompetitions';
import type { OnlineCompetition, CompetitionRegistration, CompetitionResult } from '@/lib/online-competition-api';

const api = vi.hoisted(() => ({
  listCompetitionDisputes: vi.fn(),
  getCompetitionSettlement: vi.fn(),
  resolveCompetitionDispute: vi.fn(),
}));
vi.mock('@/lib/online-competition-api', async original => ({ ...await original<object>(), ...api }));
vi.mock('@/components/competitions/CompetitionEvidenceFiles', () => ({ CompetitionEvidenceFiles: () => null }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh', tr: ({ zh }: { zh: string }) => zh, T: ({ zh }: { zh: string }) => zh }));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
const attempts: CompetitionResult['attempts'] = [500, 600, 700, 800, 900].map((centiseconds, i) =>
  ({ centiseconds, penalty: i === 0 ? '+2' : 'none' }));
const competition = {
  id: 'event', status: 'published', format: 'average', canPublish: true, endsAt: '2026-01-02T12:00:00Z',
  baseFeeMinor: 100, projects: [] as OnlineCompetition['projects'],
} as OnlineCompetition;
const registration = { id: 'entry', device: 'smart', attempts, displayName: 'Player', resultRecordedAt: competition.endsAt } as CompetitionRegistration;
const issue = { id: 'review', registrationId: 'entry', createdAt: competition.endsAt, reason: '核查录像' };
beforeEach(() => {
  document.body.append(host);
  root = createRoot(host);
  vi.resetAllMocks();
  api.listCompetitionDisputes.mockResolvedValue({ disputes: [issue] });
  api.getCompetitionSettlement.mockResolvedValue({ settlement: null });
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

async function render(section: 'scores' | 'settlement') {
  await act(async () => root.render(createElement(CompetitionManagement, {
    competition, registrations: [registration], bracket: null, section, revision: 0, onSaved() {},
  })));
}
function button(label: string) {
  return Array.from(host.querySelectorAll('button')).find(button => button.textContent === label)!;
}

it('keeps appeals visible on statement failure and retries only the statement', async () => {
  api.getCompetitionSettlement.mockRejectedValueOnce(new Error('offline'));
  await render('scores');
  expect(host.textContent).toContain(issue.reason);
  await render('settlement');
  expect(button('定稿比赛成绩').disabled).toBe(true);
  expect(host.textContent).toContain('结算账单加载失败');
  await act(async () => button('重试').click());
  expect(host.textContent).not.toContain('结算账单加载失败');
  expect(api.getCompetitionSettlement).toHaveBeenCalledTimes(2);
  expect(api.listCompetitionDisputes).toHaveBeenCalledTimes(1);
});

it('never reports an empty list or enables finalization when appeals cannot load', async () => {
  api.listCompetitionDisputes.mockRejectedValueOnce(new Error('offline'));
  await render('scores');
  expect(host.textContent).not.toContain('暂无申诉');
  await render('settlement');
  expect(button('定稿比赛成绩').disabled).toBe(true);
  await act(async () => button('重试').click());
  await render('scores');
  expect(host.textContent).toContain(issue.reason);
  expect(api.getCompetitionSettlement).toHaveBeenCalledTimes(1);
  expect(api.listCompetitionDisputes).toHaveBeenCalledTimes(2);
});

it('permits a single smart cube DNF and preserves all other exact times and penalties', async () => {
  await render('scores');
  const note = host.querySelector('textarea')!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(note, '复核');
    note.dispatchEvent(new Event('input', { bubbles: true }));
    button('根据复核结果更正成绩').click();
  });
  expect(host.querySelector('input[type=number]')).toBeNull();
  expect(button('确认处理').disabled).toBe(true);
  act(() => button('第 2 把判 DNF').click());
  await act(async () => button('确认处理').click());
  expect(api.resolveCompetitionDispute).toHaveBeenCalledWith('review', '复核', [
    attempts[0], { centiseconds: null, penalty: 'DNF' }, ...attempts.slice(2),
  ]);
});
