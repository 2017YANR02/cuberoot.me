// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { expect, it, vi } from 'vitest';

const fetchRecentMarks = vi.hoisted(() => vi.fn());
vi.mock('@/app/[lang]/timer/_lib/marks', () => ({ fetchRecentMarks }));
vi.mock('@/lib/auth-store', () => ({
  useAuthUser: () => ({ uid: 7, wcaId: null }),
  hasAdminAccess: () => false,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'zh' } }) }));
vi.mock('@/i18n/tr', () => ({ tr: ({ zh }: { zh: string }) => zh }));
vi.mock('@/components/AppLink', () => ({
  default: ({ href, className, children }: { href: string; className?: string; children: string }) =>
    createElement('a', { href, className }, children),
}));
vi.mock('@/components/StartupStatus', () => ({ ClientLoadStatus: () => null }));
vi.mock('@/components/LoadingIndicator', () => ({ LoadingIndicator: () => null }));
vi.mock('@/components/WcaPersonTeamBadge', () => ({ WcaPersonTeamBadge: () => null }));
vi.mock('@/components/EventIcon/EventIcon', () => ({ EventIcon: () => null }));
vi.mock('@/hooks/useFlagData', () => ({ useFlagData: () => null }));
vi.mock('@cuberoot/timer-ui', () => ({ useTimerConfirmController: () => ({ dialog: null }) }));

import ScrambleMarksPage from '@/app/[lang]/timer/marks/page';

it('filters by an unlinked account, drops late public pages and omits invalid person links', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const other = {
    createdAt: 100, ci: 'Example2026', cn: 'Example', e: '333', r: '1', g: 'A', n: 1,
    name: 'Other', wcaId: '2017TEST01',
  };
  let respond!: (rows: unknown[]) => void;
  fetchRecentMarks.mockResolvedValueOnce(Array.from({ length: 30 }, (_, i) => ({ ...other, id: 32 - i })))
    .mockReturnValueOnce(new Promise(resolve => { respond = resolve; }))
    .mockResolvedValueOnce([{ ...other, id: 2, name: 'Mine', wcaId: 'u7' }]);
  try {
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      hasMemory: true, children: createElement(ScrambleMarksPage),
    })));
    expect(host.querySelector('a.scrmarks-name')?.getAttribute('href')).toContain('2017TEST01');
    await act(async () => host.querySelector<HTMLButtonElement>('.scrmarks-more')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.scrmarks-mine')!.click());
    expect(fetchRecentMarks).toHaveBeenLastCalledWith(expect.objectContaining({ wcaId: 'u7' }));
    await act(async () => respond([{ ...other, id: 1 }]));
    expect(host.querySelectorAll('.scrmarks-row')).toHaveLength(1);
    expect(host.querySelector('.scrmarks-name')?.textContent).toBe('Mine');
    expect(host.querySelector('a.scrmarks-name')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
