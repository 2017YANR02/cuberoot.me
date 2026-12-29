// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, expect, it, vi } from 'vitest';
import ResultWatchClient from '@/app/[lang]/wca/result-watch/ResultWatchClient';

const changes = vi.hoisted(() => vi.fn(async (..._args: unknown[]) => []));
vi.mock('@/lib/result-watch-api', () => ({
  fetchResultWatchStatus: async () => ({ enabled: true, totalChanges: 1, pendingChanges: 0, persons: [] }),
  fetchPendingChanges: async () => [],
  fetchResultChanges: changes,
}));
vi.mock('@/components/PageHeading', () => ({ default: () => null }));
vi.mock('@/lib/auth-store', () => ({ useIsAdmin: () => true }));
vi.mock('@/hooks/useFlagData', () => ({ useFlagData: () => {} }));

const host = document.createElement('div');
const root = createRoot(host);
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

it('can leave an emptied pending queue while keeping a lowercase competitor deep link scoped', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  await act(async () => root.render(createElement(NuqsTestingAdapter, {
    searchParams: '?view=pending&wcaId=2025lian01', children: createElement(ResultWatchClient),
  })));
  expect(host.querySelector('.rw-empty')).toBeTruthy();
  const all = host.querySelector<HTMLButtonElement>('.rw-stat-pending');
  expect(all?.textContent).toMatch(/全部变更|All changes/);
  await act(async () => all!.click());
  expect(changes.mock.calls[0]?.[0]).toBe('2025LIAN01');
  expect(host.querySelector('.rw-stat-pending')).toBeNull();
});
