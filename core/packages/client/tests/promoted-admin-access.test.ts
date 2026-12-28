// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useAuthStore, type WcaUser } from '@/lib/auth-store';
import SearchPage from '@/app/[lang]/search/page';
import MiniProgramSearch from '@/components/MiniProgramSearch';
import FeedbackAdminPage from '@/app/[lang]/feedback/admin/page';
import { useWcaTeams } from '@/hooks/useWcaTeams';
import { fetchFeedbackList } from '@/lib/feedback-api';

vi.mock('@/components/BackHome', () => ({ default: () => null }));
vi.mock('@/components/PageBackLink', () => ({ default: () => null }));
vi.mock('@/components/StartupStatus', () => ({ ClientLoadStatus: () => null }));
vi.mock('@/components/FeedbackConversation', () => ({ default: () => null }));
vi.mock('@/components/LandingSearch', () => ({
  default: ({ cards }: { cards: { href: string }[] }) => cards.some(card => card.href === '/org') ? 'admin-results' : 'public-results',
}));
vi.mock('@/lib/wca-team-directory', () => ({ fetchWcaTeamDirectory: async () => ({ teams: [], assignments: [] }) }));
vi.mock('@/lib/feedback-api', () => ({ fetchFeedbackList: vi.fn(async () => []) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en', tr: (pair: { en: string }) => pair.en }));

const member: WcaUser = {
  uid: 21, wcaId: '', name: 'Member', country: '', avatar: '',
  avatarSource: 'auto', avatarPreset: null, isAdmin: false,
};
const original = useAuthStore.getState();
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  useAuthStore.setState({ user: member });
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  useAuthStore.setState(original, true);
  vi.clearAllMocks();
});

async function setAdmin(isAdmin: boolean) {
  await act(async () => { useAuthStore.setState({ user: { ...member, isAdmin } }); });
}

it.each([false, true])('updates protected search results on role changes (mini program: %s)', async mini => {
  await act(async () => root.render(createElement(NuqsTestingAdapter, { children: createElement(mini ? MiniProgramSearch : SearchPage) })));
  if (mini) await act(async () => host.querySelector('button')!.click());
  expect(host.textContent).toContain('public-results');
  await setAdmin(true);
  expect(host.textContent).toContain('admin-results');
  await setAdmin(false);
  expect(host.textContent).toContain('public-results');
});

it('loads feedback only after promotion and hides it on demotion without a WCA ID', async () => {
  await act(async () => root.render(createElement(FeedbackAdminPage)));
  expect(host.textContent).toContain('Admin access required');
  expect(fetchFeedbackList).not.toHaveBeenCalled();
  await setAdmin(true);
  expect(fetchFeedbackList).toHaveBeenCalledTimes(1);
  expect(host.textContent).toContain('No feedback yet');
  await setAdmin(false);
  expect(host.textContent).toContain('Admin access required');
});

it('exposes team editing based on the same account role', async () => {
  function TeamControl() { return useWcaTeams([]).isAdmin ? 'edit' : 'read'; }
  await act(async () => root.render(createElement(TeamControl)));
  expect(host.textContent).toBe('read');
  await setAdmin(true);
  expect(host.textContent).toBe('edit');
});

it('shows the actual feedback destination and discards unsafe legacy links', async () => {
  const item = {
    body: 'Issue', kind: 'bug' as const, wcaId: 'u7', wcaName: 'Owner', userId: null, contact: null,
    lang: 'en', theme: null, viewport: null, userAgent: null, status: 'new' as const,
    createdAt: '2026-01-01', updatedAt: '2026-01-01', lastReplyAt: null, lastReplyRole: null, media: [],
  };
  vi.mocked(fetchFeedbackList).mockResolvedValueOnce(
    ['javascript:alert(1)', '//other.example', 'https://Other.example/help', '/zh/timer'].map((pageUrl, id) => ({ ...item, id, pageUrl })),
  );
  await setAdmin(true);
  await act(async () => root.render(createElement(FeedbackAdminPage)));
  const links = [...host.querySelectorAll('a.fba-pageurl')];
  expect(links.map(a => a.textContent?.trim())).toEqual(['https://other.example/help', '/zh/timer']);
  for (const a of links) {
    expect(a.getAttribute('href')).toBe(a.textContent?.trim());
    expect(a.getAttribute('rel')).toContain('noreferrer');
  }
});
