// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import PersonResultChanges from '@/components/persons/sections/PersonResultChanges';
import { useRowChangeMap, useCompRowChangeMap } from '@/components/persons/logic/use-row-change-map';

const api = vi.hoisted(() => ({ request: vi.fn(), locale: 'en' as 'zh' | 'en' }));
vi.mock('@/lib/session-fetch', () => ({ sessionFetch: api.request }));
vi.mock('nuqs', () => ({ useQueryStates: () => [null, vi.fn()], parseAsString: null }));
vi.mock('@/components/AppLink', () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock('@/components/CompCell/CompCell', () => ({ CompCell: () => null }));
vi.mock('@/components/EventIcon', () => ({ EventIcon: () => null }));
vi.mock('@/components/RecordBadge', () => ({ RecordBadge: ({ record }: { record: string }) => record }));
vi.mock('@/i18n/tr', () => ({ useLang: () => api.locale, tr: (labels: Record<string, string>) => labels[api.locale] }));

const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  api.request.mockReset();
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

function removed(id: number, eventId: string, b: number, a: number, rs?: string, ra?: string) {
  return { id, wcaId: 'A', eventId, competitionId: 'Example', roundTypeId: 'f', changeType: 'removed',
    status: 'approved', before: { b, a, rs, ra, at: [b] }, fields: [] };
}

it.each(['zh', 'en'] as const)('keeps the original single, invalid average and records for removed rounds in %s', async locale => {
  api.locale = locale;
  api.request.mockResolvedValueOnce(Response.json({ changes: [
    removed(1, '333mbf', 890300000, 0, 'WR'),
    removed(2, '333', 549, -1, 'NR'),
    removed(3, '222', 202, -2),
    removed(4, '444', 2056, 2301, 'NR', 'WR'),
  ] }));
  const render = (wcaId: string) => act(async () => root.render(createElement(PersonResultChanges, {
    wcaId, isZh: locale === 'zh', results: [], comps: [],
  })));
  await render('A');
  const text = Array.from(host.querySelectorAll('.wp-rc-row'), row => row.textContent);
  expect(text).toHaveLength(4);
  expect(text[0]).toContain('10/10');
  expect(text[0]).toContain('WR');
  expect(text[1]).toMatch(/DNF.*5\.49.*NR/);
  expect(text[2]).toMatch(/DNS.*2\.02/);
  expect(text[3]).toMatch(/23\.01.*WR.*20\.56.*NR/);
  expect(text[0]).toContain({ zh: '成绩已移除', en: 'Result removed' }[locale]);
  expect(host.textContent).not.toMatch(/未晋级|Did not advance/);
  api.request.mockRejectedValueOnce(new Error('offline'));
  await render('B');
  expect(host.textContent).toBe('');
});

it.each([useRowChangeMap, useCompRowChangeMap])('clears %s before rendering another entity, including failed loads', async useChanges => {
  const renders: number[] = [];
  function Probe({ id }: { id: string }) {
    renders.push(useChanges(id).map.size);
    return null;
  }
  const render = (id: string) => act(async () => root.render(createElement(Probe, { id })));
  api.request.mockResolvedValueOnce(Response.json({ changes: [removed(1, '333', 111, 0)] }));
  await render('A');
  expect(renders.at(-1)).toBe(1);
  renders.length = 0;
  let reject!: (error: Error) => void;
  api.request.mockReturnValueOnce(new Promise((_, fail) => { reject = fail; }));
  await render('B');
  expect(renders[0]).toBe(0);
  await act(async () => reject(new Error('offline')));
  expect(renders.every(n => n === 0)).toBe(true);
});
