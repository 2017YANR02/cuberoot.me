// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { COMPETITION_MILESTONES, defaultCompetitionNotificationPreferences } from '@cuberoot/shared/competition-notifications';
import CompetitionPreferences from '@/app/[lang]/notifications/_CompetitionPreferences';

const { save } = vi.hoisted(() => ({ save: vi.fn(async () => {}) }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh' }));
vi.mock('@/components/WcaEventMultiSelector', () => ({ default: () => null }));
vi.mock('@/components/RegionPicker', () => ({ RegionPicker: () => null }));
vi.mock('@/lib/notifications-api', () => ({
  fetchCompetitionNotifySettings: async () => ({ hasWcaId: true, countries: ['cn'], preferences: defaultCompetitionNotificationPreferences('cn') }),
  saveCompetitionNotifySettings: save,
}));

it('shows six independent switches and saves a start reminder without enabling the other milestones', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(CompetitionPreferences)));
    const button = (label: string) => host.querySelector<HTMLButtonElement>(`[role=switch][aria-label="${label}"]`)!;
    for (const { zh } of Object.values(COMPETITION_MILESTONES)) {
      expect(button(zh).getAttribute('aria-checked')).toBe(String(zh === '报名开始'));
    }
    await act(async () => button('比赛开始').click());
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ countryRegistration: true, extraMilestones: ['comp_start'] }));
    expect(button('比赛开始').getAttribute('aria-checked')).toBe('true');
    expect(button('报名暂停').getAttribute('aria-checked')).toBe('false');
    await act(async () => button('比赛开始').click());
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ extraMilestones: [] }));
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
