// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ALL_EVENT_IDS } from '@/lib/event-constants';
import { BestComboBody, type PlayerBest } from '@/components/wca-stats/BestComboBody';
import PersonBestCombos from '@/components/persons/sections/PersonBestCombos';

vi.mock('@/i18n/tr', () => ({ tr: (text: { en: string }) => text.en }));
vi.mock('@/components/AppLink', () => ({
  default: ({ children }: { children: ReactNode }) => createElement('a', null, children),
}));
vi.mock('@/components/EventIcon', () => ({ EventIcon: ({ event }: { event: string }) => event }));
vi.mock('@/components/InfoTooltip/InfoTooltip', () => ({ InfoTooltip: () => null }));
vi.mock('@/components/LoadingIndicator', () => ({ LoadingIndicator: () => 'Loading' }));

function player(wcaId: string, inclCancelled = false): PlayerBest {
  const first = { rank: 1, combos: Array.from({ length: 16 }, () => ['333']), comboCount: 18 };
  return { wcaId, name: '', countryId: '', iso2: null, inclCancelled, best: { single: first, average: first } };
}
const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
const requests: { finish: (res: Response) => void; signal: AbortSignal; url: string }[] = [];
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  root = createRoot(host);
  requests.length = 0;
  vi.stubGlobal('fetch', (url: string, { signal }: RequestInit) =>
    new Promise<Response>(finish => requests.push({ url, signal: signal!, finish })));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

const render = (wcaId = '2020TEST01', type: 'single' | 'average' = 'single', includeCancelled = false) =>
  act(async () => root.render(createElement(BestComboBody, {
    wcaId, pb: player(wcaId, includeCancelled), type, includeCancelled, hrefFor: () => '/',
  })));
const click = (selector = '.sor-pb-expand') =>
  act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());
const resolve = (i: number, body: unknown, status = 200) =>
  act(async () => requests[i]!.finish(Response.json(body, { status })));

it.each([
  ['2021TEST02', 'single', false],
  ['2020TEST01', 'average', false],
  ['2020TEST01', 'single', true],
] as const)('isolates pages after switching to %s %s cancelled=%s', async (id, type, cancelled) => {
  await render();
  await click();
  await resolve(0, { combos: [['444']] });
  await click();
  expect(requests[1]!.url).toContain('offset=17');
  await render(id, type, cancelled);
  expect(requests[1]!.signal.aborted).toBe(true);
  expect(host.textContent).not.toContain('444');
  await click();
  await resolve(1, { combos: [['555']] });
  expect(host.textContent).not.toContain('555');
  expect(host.querySelector<HTMLButtonElement>('.sor-pb-expand')!.disabled).toBe(true);
  expect(requests[2]!.url).toContain('offset=16');
  await resolve(2, { combos: [['666']] });
  expect(host.textContent).toContain('666');
});

it('retries the failed page and cancels it on collapse without surfacing stale errors', async () => {
  await render();
  await click();
  await resolve(0, {}, 503);
  expect(host.querySelector('[role=alert]')?.textContent).toContain('Retry');
  await click('[role=alert] button');
  expect(requests[1]!.url).toBe(requests[0]!.url);
  await resolve(1, { combos: [['444']] });
  expect(host.textContent).toContain('444');
  await click();
  await click('.sor-pb-collapse');
  expect(requests[2]!.signal.aborted).toBe(true);
  await resolve(2, {}, 503);
  await click();
  expect(host.querySelector('[role=alert]')).toBeNull();
  expect(requests[3]!.url).toBe(requests[0]!.url);
});

it('does not paginate the previous player card while a new scope is loading', async () => {
  const card = (inclCancelled: boolean) => act(async () =>
    root.render(createElement(PersonBestCombos, { wcaId: '2020TEST01', inclCancelled })));
  await card(false);
  await resolve(0, player('2020TEST01'));
  await click();
  await card(true);
  expect(requests[1]!.signal.aborted).toBe(true);
  expect(host.querySelector('.sor-pb-expand')).toBeNull();
  await resolve(2, player('2020TEST01', true));
  await click();
  expect(requests[3]!.url).toContain('cancelled=1');
});

it.each([false, true])('excludes both multi-blind events only for average combinations (cancelled=%s)', async includeCancelled => {
  const pb = player('2020TEST01', includeCancelled);
  const show = (type: 'average' | 'single') => act(async () => root.render(createElement(BestComboBody, {
    wcaId: pb.wcaId, pb, type, includeCancelled, hrefFor: () => '/',
  })));
  const eventCounts: Record<string, number> = { '333': 18, '222': 9 };
  pb.best.average!.eventCounts = eventCounts;
  pb.best.single!.eventCounts = eventCounts;
  await show('average');
  const never = () => host.querySelector('.sor-pb-anat-dim')?.textContent;
  expect(never()).toContain('555bf');
  expect(never()).not.toMatch(/333mb[fo]/);
  await show('single');
  expect(never()).toContain('333mbf');
  expect(never()!.includes('333mbo')).toBe(includeCancelled);
  for (const event of ALL_EVENT_IDS) {
    if (event !== '333mbf' && event !== '333mbo') eventCounts[event] = 18;
  }
  await show('average');
  expect(host.querySelector('.sor-pb-anatomy')).toBeNull();
});
