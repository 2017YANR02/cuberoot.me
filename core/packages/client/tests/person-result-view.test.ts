import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import ByCompList from '@/components/persons/sections/results/ByCompList';
import ByEventView from '@/components/persons/sections/results/ByEventView';
import type { WcaPersonProfile, WcaResultRow } from '@/lib/wca-person-api';

const data = vi.hoisted(() => ({
  viewer: null as null | { isAdmin: boolean; wcaId: string | null },
  attempt: vi.fn(),
}));
vi.mock('@/lib/auth-store', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/auth-store')>(),
  useAuthUser: () => data.viewer,
}));
vi.mock('@/components/persons/sections/results/AttemptPopover', () => ({
  AttemptPopover: (props: unknown) => { data.attempt(props); return null; },
}));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({}) }));
vi.mock('next/navigation', () => ({
  useParams: () => ({ lang: 'en' }), usePathname: () => '/wca/persons/2020TEST01', useSearchParams: () => null, useRouter: () => ({}),
}));

const person = { wca_id: '2020TEST01', name: 'Tester', country_iso2: 'CN' };
function render(mode: 'event' | 'competition', results: WcaResultRow[]) {
  const comps = results.map((row, i) => ({
    id: row.competition_id, name: row.competition_id, city: '', country_iso2: 'CN',
    start_date: '2026-01-0' + (i + 1), end_date: '2026-01-0' + (i + 1),
  }));
  const common = { comps, results, showAttemptRanks: true, isZh: false, reconLookup: null, femaleRecordLookup: new Map() };
  return renderToStaticMarkup(mode === 'event'
    ? createElement(ByEventView, { ...common, profile: { person } as WcaPersonProfile, eventId: results[0].event_id })
    : createElement(ByCompList, { ...common, wcaId: person.wca_id }));
}
function row(id: string, attempts: number[], event = '333'): WcaResultRow {
  return { competition_id: id, round_type_id: 'f', event_id: event, format_id: '3', attempts,
    best: Math.min(...attempts), average: 0, pos: 1 } as WcaResultRow;
}
describe.each(['event', 'competition'] as const)('person results by %s', mode => {
  it.each([null, false, true])('allows signed-in people without WCA IDs to propose corrections and add videos (admin %s)', admin => {
    data.viewer = admin == null ? null : { isAdmin: admin, wcaId: null };
    data.attempt.mockClear();
    render(mode, [row('First2026', [534])]);
    expect(data.attempt).toHaveBeenCalledWith(expect.objectContaining({
      canEdit: admin != null, isOwner: false, isAdmin: !!admin,
      onEdit: expect.any(Function), video: expect.objectContaining({ onAdd: expect.any(Function) }),
    }));
  });
});
