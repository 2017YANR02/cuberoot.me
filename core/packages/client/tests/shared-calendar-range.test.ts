// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import type { GridRange } from '@/components/calendar/CalendarGrid';
import { fetchPublicCalendar, type PublicCalendar } from '@/lib/calendar-api';
import SharedCalendarClient from '../app/[lang]/calendar/s/[token]/SharedCalendarClient';

let navigate: (range: GridRange) => void;
vi.mock('@/components/calendar/CalendarGrid', () => ({
  default: ({ onRangeChange }: { onRangeChange: typeof navigate }) => {
    navigate = onRangeChange;
    return null;
  },
}));
vi.mock('@/lib/calendar-api', () => ({ fetchPublicCalendar: vi.fn() }));
vi.mock('@/lib/calendar-store', () => ({ expandRange: () => [] }));
vi.mock('@/components/UserIdLabel', () => ({ UserContactLink: ({ children }: { children: string }) => children }));
vi.mock('@/components/ListSelect', () => ({ ListSelect: () => null }));
vi.mock('@/components/PageBackLink', () => ({ default: () => null }));
vi.mock('../app/[lang]/calendar/_components/CalendarNavigation', () => ({ default: () => null }));
vi.mock('@/hooks/useDocumentTitle', () => ({ useDocumentTitle: () => {} }));
vi.mock('@/lib/theme', () => ({ useEffectiveTheme: () => 'light' }));
vi.mock('@/i18n/tr', () => ({ tr: (copy: { en: string }) => copy.en, useLang: () => 'en' }));

const day = 86_400_000;
const calendar = (title: string): PublicCalendar => ({
  title, detail: 'busy', tz: 'UTC', ownerName: '', ownerUserId: null, calendars: [], events: [],
});

it('refetches distant views, ignores obsolete loads and retries the visible year', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const original = location.href;
  history.replaceState(null, '', '/zh/calendar/s/share123');
  const node = document.createElement('div');
  const root = createRoot(node);
  const load = vi.mocked(fetchPublicCalendar);
  const show = (start: number, days = 7) => act(async () => navigate({ start, end: start + days * day, anchor: start }));
  const now = Date.now();
  let resolveOld!: (result: PublicCalendar) => void;
  load.mockResolvedValueOnce(calendar('Today'))
    .mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; }))
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(calendar('Later'));
  try {
    await act(async () => root.render(createElement(SharedCalendarClient)));
    await show(now);
    await show(now + 7 * day);
    expect(load).toHaveBeenCalledTimes(1);
    expect(node.textContent).toContain('Today');
    await show(now - 800 * day);
    const future = now + 800 * day;
    await show(future, 366);
    expect(load.mock.calls[1][3]?.aborted).toBe(true);
    expect(node.querySelector('[role=alert]')).toBeTruthy();
    await act(async () => node.querySelector('button')!.click());
    const [token, from, to] = load.mock.calls[3];
    expect(token).toBe('share123');
    expect(from).toBeLessThan(future);
    expect(to).toBeGreaterThan(future + 366 * day);
    expect(to - from).toBeLessThanOrEqual(750 * day);
    await act(async () => resolveOld(calendar('Earlier')));
    expect(node.textContent).toContain('Later');
    expect(node.querySelector('[role=alert]')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    history.replaceState(null, '', original);
    vi.unstubAllGlobals();
  }
});
