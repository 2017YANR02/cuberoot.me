// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Solve } from '@/app/[lang]/timer/_lib/types';
import StageAssessmentView, { type StageAssessmentSession } from '@/app/[lang]/timer/_shell/StageAssessmentView';
import { readStageAssessment } from '@/lib/platform-stage-assessment';

const mocks = vi.hoisted(() => ({ owner: 'u1', sync: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock('@/lib/platform-stage-preference', () => ({ accountLearningStage: mocks.sync }));
vi.mock('@/lib/auth-store', () => ({ useOwnerKey: () => mocks.owner, getOwnerKey: () => mocks.owner }));
vi.mock('@/hooks/useExplicitEnglishPath', () => ({ useExplicitEnglishPath: () => false }));
vi.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => false }));
vi.mock('@/hooks/useDocumentTitle', () => ({ useDocumentTitle: () => {} }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh', tr: ({ zh }: { zh: string }) => zh }));
vi.mock('@/components/AppLink', () => ({ default: 'a' }));

let session: StageAssessmentSession;
vi.mock('@/app/[lang]/timer/_shell/SoloView', () => ({
  default: ({ assessment }: { assessment: StageAssessmentSession }) => {
    session = assessment;
    return createElement('main', null, session.progress, session.statistics, session.devices, session.actions);
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const draftKey = 'cuberoot-stage-assessment-draft';
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  mocks.owner = 'u1';
  mocks.sync.mockReset();
  mocks.replace.mockReset();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  sessionStorage.clear();
  localStorage.clear();
});

function render() {
  act(() => root.render(createElement(StageAssessmentView, { returnTo: '/zh/platform' })));
}
function solve(index: number, penalty: Solve['penalty'] = 'ok') {
  act(() => session.onSolve({
    id: String(index), ts: 1000 + index, event: '333', timeMs: index * 1000, penalty,
    scramble: 'R U', videoReconstruction: 'pending', comment: 'private',
  }));
}
function button(label: string, container: ParentNode = document) {
  return [...container.querySelectorAll('button')].find(node => node.textContent === label)!;
}

it('resumes a legacy draft, scores five Solo results and syncs only assessment fields', async () => {
  sessionStorage.setItem(draftKey, JSON.stringify({ owner: 'u1', solves: [{ ms: 1000, penalty: 'ok' }], scramble: 'U R' }));
  render();
  expect(session.initialScramble).toBe('U R');
  expect(session.solves[0]).toMatchObject({ event: '333', timeMs: 1000, penalty: 'ok' });
  solve(2);
  solve(2);
  act(() => button('+2').click());
  expect(session.solves).toHaveLength(2);
  expect(session.solves[1]?.penalty).toBe('+2');
  act(() => session.onScramble('D F'));
  expect(JSON.parse(sessionStorage.getItem(draftKey)!).solves[1]).toEqual({ id: '2', ts: 1002, ms: 2000, penalty: '+2' });
  act(() => root.render(null));
  render();
  expect(session.initialScramble).toBe('D F');
  solve(3, 'DNF');
  solve(4);
  solve(5);
  solve(6);
  expect(session.blocked).toBe(true);
  expect(session.solves).toHaveLength(5);
  const average = document.querySelector('.stage-test-average strong')!;
  expect(average.textContent).toBe('4.33');
  const result = document.querySelector('.stage-test-results')!;
  expect(result.querySelectorAll('.stage-test-scores li')).toHaveLength(5);
  expect(result.querySelectorAll('.stage-test-scores li[data-dropped]')).toHaveLength(2);
  expect(result.querySelector('.course-penalty span')?.textContent).toBe('第 5 把罚时');
  act(() => button('DNF').click());
  expect(average.textContent).toBe('DNF');
  expect(readStageAssessment('u1')?.ao5Ms).toBeNull();
  act(() => button('OK').click());
  expect(readStageAssessment('u1')?.ao5Ms).toBe(4330);
  await act(async () => button('回到学习首页').click());
  expect(mocks.sync).toHaveBeenCalledWith(expect.anything(), 'sub10', false, {
    measuredAt: expect.any(String), ao5Ms: 4330,
    solves: [1, 2, 3, 4, 5].map(i => ({ ms: i * 1000, penalty: i === 2 ? '+2' : i === 3 ? 'dnf' : 'ok' })),
  });
  expect(mocks.replace).toHaveBeenCalledWith('/zh/platform');
  expect(sessionStorage.getItem(draftKey)).toBeNull();
});

it('remounts the timer on retest and blocks timing until exit is cancelled or confirmed', () => {
  mocks.owner = '';
  render();
  const first = host.querySelector('main');
  for (let i = 1; i <= 5; i++) solve(i);
  act(() => button('再测一次').click());
  expect(host.querySelector('main')).not.toBe(first);
  expect(session.solves).toEqual([]);
  expect(session.initialScramble).toBeUndefined();
  solve(1);
  act(() => button('退出测试').click());
  expect(session.blocked).toBe(true);
  solve(2);
  act(() => button('继续测试').click());
  expect(session.blocked).toBe(false);
  expect(session.solves).toHaveLength(1);
  act(() => session.onExit());
  act(() => button('退出测试', document.querySelector('[role="dialog"]')!).click());
  // A scramble may finish generating while the router is replacing the page.
  act(() => session.onScramble('F R'));
  expect(sessionStorage.getItem(draftKey)).toBeNull();
  expect(mocks.sync).not.toHaveBeenCalled();
  expect(mocks.replace).toHaveBeenCalledWith('/zh/platform');
});

it('isolates drafts and ignores a late sync after the account changes', async () => {
  let finish!: () => void;
  mocks.sync.mockReturnValue(new Promise<void>(resolve => { finish = resolve; }));
  render();
  for (let i = 1; i <= 5; i++) solve(i);
  act(() => button('回到学习首页').click());
  expect(button('再测一次').disabled).toBe(true);
  mocks.owner = 'u2';
  render();
  expect(session.solves).toEqual([]);
  solve(1);
  await act(async () => finish());
  expect(mocks.replace).not.toHaveBeenCalled();
  expect(JSON.parse(sessionStorage.getItem(draftKey)!)).toMatchObject({ owner: 'u2', solves: [{ ms: 1000 }] });
  expect(readStageAssessment('u2')).toBeUndefined();
});

it('keeps the timer rail and assessment result on the same centisecond scoring rule', () => {
  render();
  const times = [257, 201, 202, 202, 196];
  times.forEach((timeMs, i) => act(() => session.onSolve({
    event: '333', scramble: 'R U', id: String(i), timeMs, ts: 1000 + i,
    penalty: i === 0 ? '+2' : i === 1 ? 'DNF' : 'ok',
  })));
  expect(session.ao5Label).toBe('0.88');
  expect(document.querySelector('.stage-test-average strong')?.textContent).toBe(session.ao5Label);
  act(() => button('DNF').click());
  expect(session.ao5Label).toBe('DNF');
});

it('shows each timed solve and advances the active slot without exposing unrelated statistics', () => {
  render();
  const strip = host.querySelector('.stage-test-scores')!;
  expect(strip.querySelector('[aria-current=step]')).toBe(strip.children[0]);
  expect(strip.querySelectorAll('[data-filled]')).toHaveLength(0);
  solve(1);
  expect(strip.querySelectorAll('[data-filled]')).toHaveLength(1);
  expect(strip.querySelector('[aria-current=step]')).toBe(strip.children[1]);
  expect(strip.children[0].textContent).toContain('1.00');
  act(() => button('+2').click());
  expect(strip.children[0].textContent).toContain('3.00+');
  expect(host.querySelector('.stage-test-controls')?.textContent).toContain('上把罚时');
});
