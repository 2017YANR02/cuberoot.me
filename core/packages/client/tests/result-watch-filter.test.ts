// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ResultWatchClient from '@/app/[lang]/wca/result-watch/ResultWatchClient';

const changes = vi.hoisted(() => vi.fn(async (..._args: unknown[]): Promise<unknown[]> => []));
vi.mock('@/lib/result-watch-api', () => ({
  fetchResultWatchStatus: async () => ({ enabled: true, totalChanges: 1, pendingChanges: 0, persons: [] }),
  fetchPendingChanges: async () => [],
  fetchResultChanges: changes,
}));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/lib/auth-store', () => ({ useIsAdmin: () => true }));
vi.mock('@/hooks/useFlagData', () => ({ useFlagData: () => {} }));

const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
beforeEach(() => { root = createRoot(host); });
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it('can leave an emptied pending queue while keeping a lowercase competitor deep link scoped', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  await act(async () => root.render(createElement(NuqsTestingAdapter, {
    searchParams: '?view=pending&wcaId=2025lian01', children: createElement(ResultWatchClient),
  })));
  expect(host.querySelector('.rw-empty-title')?.textContent).toMatch(/待审核|awaiting review/);
  expect(host.querySelector('.rw-empty-sub')?.textContent).toMatch(/所选选手|selected cuber/);
  const all = host.querySelector<HTMLButtonElement>('.rw-stat-pending');
  expect(all?.textContent).toMatch(/全部变更|All changes/);
  await act(async () => all!.click());
  expect(changes.mock.calls[0]?.[0]).toBe('2025LIAN01');
  expect(host.querySelector('.rw-stat-pending')).toBeNull();
  expect(host.querySelector('.rw-empty-title')?.textContent).toMatch(/暂无成绩变更|No result changes/);
});

it('renders qualification and B finals without exposing unknown round codes', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  changes.mockResolvedValueOnce(['0', 'b', 'h', 'xyz'].map((roundTypeId, id) => ({
    id, roundTypeId, wcaId: '2025LIAN01', eventId: '333', status: 'approved',
    changeType: 'removed', detectedAt: '2026-10-09T00:00:00Z',
  })));
  await act(async () => root.render(createElement(NuqsTestingAdapter, {
    children: createElement(ResultWatchClient),
  })));
  const labels = Array.from(host.querySelectorAll('.rw-ctx-round'), el => el.textContent);
  expect(labels).toEqual([expect.stringMatching(/资格赛|Qualification round/),
    expect.stringMatching(/B组决赛|B Final/), expect.stringMatching(/资格赛|Qualification round/)]);
});
