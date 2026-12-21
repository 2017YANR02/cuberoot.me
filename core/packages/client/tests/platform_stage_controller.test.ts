// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Solve } from '@/app/[lang]/timer/_lib/types';
import StageAssessmentView, { type StageAssessmentSession } from '@/app/[lang]/timer/_shell/StageAssessmentView';
import { assessmentDraftCount } from '@/lib/platform-assessment-draft';
import { readEstimateChoice } from '@/lib/platform-stage-estimate';
import { assessmentEvent, readPracticeStage, readStageAssessment } from '@/lib/platform-stage-assessment';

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
const legacyDraftKey = 'cuberoot-stage-assessment-draft';
const draftKey = legacyDraftKey + ':u1:333';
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
  sessionStorage.setItem(legacyDraftKey, JSON.stringify({ owner: 'u1', solves: [{ ms: 1000, penalty: 'ok' }], scramble: 'U R' }));
  render();
  expect(session.initialScramble).toBe('U R');
  expect(sessionStorage.getItem(legacyDraftKey)).toBeNull();
  expect(session.solves[0]).toMatchObject({ event: '333', timeMs: 1000, penalty: 'ok' });
  solve(2);
  solve(2);
  act(() => button('+2').click());
  expect(session.solves).toHaveLength(2);
  expect(session.solves[1]?.penalty).toBe('+2');
  act(() => session.onScramble('D F'));
  expect(JSON.parse(localStorage.getItem(draftKey)!).solves[1]).toEqual({ id: '2', ts: 1002, ms: 2000, penalty: '+2' });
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
  act(() => button('暂停测评').click());
  expect(session.blocked).toBe(true);
  solve(2);
  act(() => button('继续测试').click());
  expect(session.blocked).toBe(false);
  expect(session.solves).toHaveLength(1);
  act(() => session.onExit());
  act(() => button('放弃本次测评', document.querySelector('[role="dialog"]')!).click());
  // A scramble may finish generating while the router is replacing the page.
  act(() => session.onScramble('F R'));
  expect(sessionStorage.getItem(legacyDraftKey + ':guest:333')).toBeNull();
  expect(localStorage.getItem(legacyDraftKey + ':guest:333')).toBeNull();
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
  expect(JSON.parse(localStorage.getItem(legacyDraftKey + ':u2:333')!)).toMatchObject({ owner: 'u2', solves: [{ ms: 1000 }] });
  expect(JSON.parse(sessionStorage.getItem(draftKey)!).solves).toHaveLength(5);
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

it.each(['222', '444', '555', '666', '777', 'pyra', 'mega', 'fto', '444bld', '555bld'] as const)(
  'uses the same timer session and keeps %s separate from 3×3 and free solves', async event => {
    const count = event.endsWith('bld') ? 3 : 5;
    const test = assessmentEvent(event)!;
    act(() => root.render(createElement(StageAssessmentView, { eventId: event, returnTo: '/zh/platform' })));
    expect(session.assessmentRound).toMatchObject({ event, count });
    expect(host.querySelectorAll('.stage-test-scores li')).toHaveLength(count);
    solve(1);
    expect(session.solves).toHaveLength(0);
    for (let i = 1; i <= count; i++) {
      act(() => session.onSolve({ id: String(i), event, ts: i, timeMs: i * 1000,
        penalty: i === 1 ? 'DNF' : i === 2 ? '+2' : 'ok', scramble: 'test' }));
    }
    expect(session.blocked).toBe(true);
    expect(session.solves.every(solve => solve.event === event)).toBe(true);
    expect(document.querySelector('.stage-test-average strong')?.textContent).toBe(count === 3 ? '3.00' : '4.33');
    expect(document.querySelectorAll('.stage-test-results [data-dropped]')).toHaveLength(count === 3 ? 0 : 2);
    act(() => button('DNF').click());
    expect(document.querySelector('.stage-test-average strong')?.textContent).toBe(count === 3 ? '4.00' : 'DNF');
    expect(readPracticeStage('u1', test).measurement?.solves).toHaveLength(count);
    expect(readPracticeStage('u2', test).measurement).toBeUndefined();
    expect(readStageAssessment('u1')).toBeUndefined();
    await act(async () => button('回到学习首页').click());
    expect(mocks.sync).not.toHaveBeenCalled();
    expect(mocks.replace).toHaveBeenCalledWith('/zh/platform');
  },
);

it('does not resume another puzzle’s pending test or scramble', () => {
  const mount = (eventId: string) => act(() => root.render(createElement(StageAssessmentView, { eventId, returnTo: '/platform' })));
  mount('444');
  act(() => session.onScramble('Rw F'));
  mount('555');
  expect(session.initialScramble).toBeUndefined();
  act(() => session.onScramble('Lw U'));
  mount('444');
  expect(session.initialScramble).toBe('Rw F');
  mocks.owner = 'u2';
  mount('444');
  expect(session.initialScramble).toBeUndefined();
  mocks.owner = 'u1';
  mount('444');
  expect(session.initialScramble).toBe('Rw F');
  render();
  expect(session.initialScramble).toBeUndefined();
});

it.each(['', '333', 'bad', '333fm', '333mbld'])('does not start a 3×3 stage test from a practice link for %s', eventId => {
  act(() => root.render(createElement(StageAssessmentView, { eventId, returnTo: '/platform' })));
  expect(host.querySelector('.stage-test-progress')).toBeNull();
  expect(host.querySelector('a')?.getAttribute('href')).toBe('/platform');
  expect(mocks.sync).not.toHaveBeenCalled();
});

it('does not hand an assessment return path to an account switched in the timer', () => {
  const mount = () => act(() => root.render(createElement(StageAssessmentView, {
    eventId: '444', returnTo: '/zh/platform?puzzle=444',
  })));
  mount();
  mocks.owner = 'u2';
  mount();
  act(() => session.onExit());
  act(() => button('退出测试', document.querySelector('[role="dialog"]')!).click());
  expect(mocks.replace).toHaveBeenCalledWith('/zh/platform');
});

it('resumes a paused test after the tab is closed and never reports a partial average', () => {
  const test = assessmentEvent('333')!;
  render();
  expect(host.textContent).toContain('至少需 5 分钟');
  solve(1);
  solve(2, '+2');
  act(() => session.onScramble('F2 U'));
  act(() => button('暂停测评').click());
  act(() => button('暂停，先去学习').click());
  expect(mocks.replace).toHaveBeenCalledWith('/zh/platform');
  expect(mocks.sync).not.toHaveBeenCalled();
  expect(readStageAssessment('u1')).toBeUndefined();
  act(() => root.render(null));
  sessionStorage.clear();
  expect(assessmentDraftCount('u1', test)).toBe(2);
  expect(assessmentDraftCount('u2', test)).toBe(0);
  expect(assessmentDraftCount('u1', assessmentEvent('444')!)).toBe(0);
  render();
  expect(session.initialScramble).toBe('F2 U');
  expect(session.solves[1]?.penalty).toBe('+2');
  solve(3);
  solve(4);
  expect(session.ao5Label).toBeUndefined();
  expect(readStageAssessment('u1')).toBeUndefined();
  solve(5);
  expect(session.ao5Label).toBe('3.67');
  expect(assessmentDraftCount('u1', test)).toBe(0);
  expect(localStorage.getItem(draftKey)).toBeNull();
});

it.each(['333', '444', '444bld'] as const)('keeps %s quick estimates separate from drafts and tests', async event => {
  const mount = (quick: boolean) => act(() => root.render(createElement(StageAssessmentView, {
    quick, eventId: event === '333' ? undefined : event, returnTo: '/zh/platform',
  })));
  const record = () => act(() => session.onSolve({ id: '1', ts: 1, event, timeMs: 70009, penalty: 'ok', scramble: 'R' }));
  const test = assessmentEvent(event)!;
  mount(false);
  record();
  act(() => session.onScramble('U R'));
  mount(true);
  expect(session.assessmentRound).toEqual({ event, count: 1 });
  expect(session.solves).toHaveLength(0);
  expect(session.initialScramble).toBeUndefined();
  record();
  expect(session.ao5Label).toBeUndefined();
  expect(document.querySelector('.stage-test-average small')?.textContent).toBe('单次成绩');
  expect(document.querySelector('.stage-test-breakdown')).toBeNull();
  act(() => button('DNF').click());
  expect(button('暂用这把推荐课程')).toBeUndefined();
  act(() => button('再测一次').click());
  record();
  act(() => button('+2').click());
  expect(readEstimateChoice('u1', event)).toBeUndefined();
  await act(async () => button('暂用这把推荐课程').click());
  expect(readEstimateChoice('u1', event)?.estimate).toEqual({ kind: 'single', ms: 72000 });
  expect(readStageAssessment('u1')).toBeUndefined();
  expect(readPracticeStage('u1', test).measurement).toBeUndefined();
  expect(mocks.sync).not.toHaveBeenCalled();
  expect(mocks.replace).toHaveBeenCalledWith('/zh/platform');
  expect(assessmentDraftCount('u1', test)).toBe(1);
  mount(false);
  expect(session.initialScramble).toBe('U R');
  expect(session.solves[0]?.timeMs).toBe(70009);
});

it('offers a tab-only pause when durable storage fails and still lets the learner leave if both stores fail', () => {
  const original = Storage.prototype.setItem;
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function(this: Storage, key, value) {
    if (this === localStorage) throw new Error('Full');
    original.call(this, key, value);
  });
  try {
    render();
    solve(1);
    act(() => session.onExit());
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain('关闭此标签页前续测');
    expect(assessmentDraftCount('u1', assessmentEvent('333')!)).toBe(1);
    act(() => button('继续测试').click());
    write.mockImplementation(() => { throw new Error('Blocked'); });
    solve(2);
    act(() => session.onExit());
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain('无法保存进度');
    expect(button('暂停，先去学习')).toBeUndefined();
    act(() => button('放弃本次测评').click());
    expect(mocks.replace).toHaveBeenCalledWith('/zh/platform');
  } finally {
    write.mockRestore();
  }
});
