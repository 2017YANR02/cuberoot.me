// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, expect, it, vi } from 'vitest';
import CalendarPage from '@/app/[lang]/wca/comp/page';
import OnThisDayModal from '@/app/[lang]/wca/comp/_components/OnThisDayModal';
import { resetCalendarDataCache } from '@/app/[lang]/wca/comp/_components/use_calendar_data';

vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({}) }));
vi.mock('@/hooks/useFlagData', () => ({ useFlagData: () => {} }));
vi.mock('@/components/CompFollow', () => ({ useCompFollows: () => ({ follows: new Set() }) }));
vi.mock('@/components/AppLink', () => ({ default: 'span' }));
vi.mock('@/components/competitions/CompetitionList', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/components/competitions/CompetitionList')>(),
  CompetitionList: ({ comps }: { comps: { id: string }[] }) => comps.map(c => c.id).join(','),
}));

const history = { id: 'RetryOpen2019', start_date: '2019-06-12', end_date: '2019-06-13',
  name: 'Retry Open 2019', country: 'Japan', city: 'Tokyo', events: ['333'] };

afterEach(() => { resetCalendarDataCache(); vi.unstubAllGlobals(); });

async function mount(node: ReactNode, verify: (host: HTMLDivElement, retry: () => Promise<void>) => Promise<void>) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      searchParams: '?view=list', children: node,
    })));
    await verify(host, async () => {
      const button = host.querySelector<HTMLButtonElement>('[role="alert"] button');
      expect(button).not.toBeNull();
      await act(async () => button!.click());
    });
  } finally {
    await act(async () => root.unmount());
  }
}

it('allows independent retries of the calendar and archive while keeping list view', async () => {
  let upcoming = 0, archive = 0;
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.includes('/upcoming_comps.json')) {
      upcoming += 1;
      if (upcoming === 1) return new Response('', { status: 503 });
      if (upcoming === 2) return Response.json([]);
      return Response.json({ competitions: [] });
    }
    if (url.includes('/all_past_comps.json')) return ++archive === 1
      ? new Response('', { status: 503 }) : Response.json([history]);
    if (url.includes('/all_upcoming_comps.json')) return Response.json([]);
    return Response.json({});
  });
  await mount(createElement(CalendarPage), async (host, retry) => {
    expect(host.querySelector('.state-error')).not.toBeNull();
    await retry();
    // An HTTP 200 containing a bare array must not crash the calendar or start archive loads.
    expect(host.querySelector('.state-error')).not.toBeNull();
    expect(archive).toBe(0);
    await retry();
    expect(host.querySelector('.mode-status.is-error')).not.toBeNull();
    await retry();
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.textContent).toContain(history.id);
    expect([upcoming, archive]).toEqual([3, 2]);
  });
});

it('recovers On This Day after a failed history request without reopening the dialog', async () => {
  let archive = 0;
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.includes('/all_past_comps.json')) return ++archive === 1
      ? new Response('', { status: 503 }) : Response.json([history]);
    return Response.json({});
  });
  await mount(createElement(OnThisDayModal, { date: new Date(2025, 5, 12), isZh: false, onClose() {} }), async (host, retry) => {
    expect(host.querySelector('.otd-empty')).toBeNull();
    await retry();
    expect(host.querySelector('.otd-year')?.textContent).toBe('2019');
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(archive).toBe(2);
  });
});
