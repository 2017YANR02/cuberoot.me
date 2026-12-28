// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Progress from '@/app/[lang]/alg/progress/page';
import Cases from '@/app/[lang]/alg/progress/cases/page';
import { dayKey, newSrsRec, scheduleNext } from '@/lib/alg-srs';

vi.mock('next/link', () => ({
  useLinkStatus: () => ({ pending: false }),
  default: ({ children, ...props }: { children?: React.ReactNode }) => createElement('a', props, children),
}));
vi.mock('@/lib/alg_case_alignment', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/alg_case_alignment')>(),
  loadAlg: vi.fn(async () => ({ cases: [] })),
}));
vi.mock('@/lib/session-fetch', () => ({ sessionFetch: async () => new Response('[]') }));

const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
const now = Date.now();
const reset = { ...newSrsRec(), t: now };
const learned = scheduleNext(undefined, 3, now);

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  root = createRoot(host);
  localStorage.clear();
  localStorage.setItem('srs:daily', JSON.stringify({ [dayKey(now)]: [1, 0] }));
  localStorage.setItem('srs:recs:3x3/oll', JSON.stringify({ '|X': reset }));
});
afterEach(async () => {
  await act(async () => root.unmount());
  localStorage.clear();
});

it('keeps the manual mark but orders a reset card after a reviewed card and drops its old due label', async () => {
  localStorage.setItem('trainer:marks:3x3/pll', JSON.stringify({
    '|T': { s: 'mastered', t: now }, '|Y': { s: 'mastered', t: now },
  }));
  localStorage.setItem('srs:recs:3x3/pll', JSON.stringify({ '|T': reset, '|Y': learned }));
  await act(async () => root.render(createElement(NuqsTestingAdapter, {
    searchParams: '?mark=mastered', children: createElement(Cases),
  })));
  const dates = [...host.querySelectorAll('.alg-case-meta > i')].map(i => i.textContent);
  expect(dates).toHaveLength(2);
  expect(dates[0]).toMatch(/in 3d|3 天后/);
  expect(dates[1]).toMatch(/Not scheduled|未排期/);
});

it.each([0, 3, 30])('shows a forecast section only when its buckets contain reviews (%i days)', async days => {
  if (days) localStorage.setItem('srs:recs:3x3/pll', JSON.stringify({
    '|T': { ...learned, d: now + days * 86400000, iv: days },
  }));
  await act(async () => root.render(createElement(Progress)));
  expect(host.querySelector('.alg-prog-heat')).toBeTruthy();
  expect(host.querySelectorAll('.alg-prog-group')).toHaveLength(days ? 1 : 0);
  expect(/公式集进度|Progress by set/.test(host.textContent ?? '')).toBe(days > 0);
  expect(/未来两周|Next two weeks/.test(host.textContent ?? '')).toBe(days === 3);
});
