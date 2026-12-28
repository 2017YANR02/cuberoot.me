// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { MOBILE_EMBED_FRAME_NAMES } from '@cuberoot/shared/mobile-embed';
import { compHref, compResultHref, localizedCompetitionHref } from '@/lib/comp-link';
import { currentEntryHref } from '@/lib/entry-navigation';
import { competitionWorkspaceHref } from '@/lib/competition-links';

afterEach(() => history.replaceState(null, '', '/'));

it.each(['', '/en', '/zh'])('keeps the current competition locale %j through navigation and deep links', prefix => {
  history.replaceState(null, '', prefix + '/wca/comp/stats');
  const detail = compHref('Shanghai2026', { view: 'result', event: '333' });
  for (const href of [detail, '/wca/comp?year=2026&month=8', '/wca/persons/2017YANR02?tab=group-awards',
    compResultHref('Test', { eventId: '333', roundId: 'f' }, { name: 'A / B' }),
    competitionWorkspaceHref('manage', 'test'), '/platform/orders/test?tab=receipt#info']) {
    expect(currentEntryHref(localizedCompetitionHref(href))).toBe(prefix + href);
    expect(localizedCompetitionHref('/en' + href)).toBe(prefix + href);
  }
});

it('makes English explicit even when an installed tools frame starts on a bare path', () => {
  const parent = window.parent;
  const name = window.name;
  try {
    window.name = MOBILE_EMBED_FRAME_NAMES.tools;
    Object.defineProperty(window, 'parent', { configurable: true, value: {} });
    expect(localizedCompetitionHref('/wca/comp')).toBe('/en/wca/comp');
    expect(localizedCompetitionHref('/wca/comp', true)).toBe('/zh/wca/comp');
  } finally {
    window.name = name;
    Object.defineProperty(window, 'parent', { configurable: true, value: parent });
  }
});

it.each(['', '/en', '/zh'])('preserves the registration selection through the login query for %j', async prefix => {
  const { competitionLoginHref } = await import('@/components/competitions/useCompetitionPath');
  const path = '/competitions/test?project=333%2C222&session=night';
  const link = new URL(competitionLoginHref(prefix, path), location.origin);
  expect(competitionLoginHref(prefix, '/en' + path)).toBe(link.pathname + link.search);
  expect(link.pathname).toBe('/account');
  expect(link.searchParams.get('next')).toBe(prefix + path);
});
