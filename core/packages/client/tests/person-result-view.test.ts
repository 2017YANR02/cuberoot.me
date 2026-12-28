import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ByCompList from '@/components/persons/sections/results/ByCompList';
import ByEventView from '@/components/persons/sections/results/ByEventView';
import type { ResultChange } from '@/lib/result-watch-api';
import type { WcaPersonProfile, WcaResultRow } from '@/lib/wca-person-api';

const data = vi.hoisted(() => ({
  viewer: null as null | { isAdmin: boolean; wcaId: string | null },
  changes: new Map<string, ResultChange[]>(),
  attempt: vi.fn(),
}));
vi.mock('@/lib/auth-store', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/auth-store')>(),
  useAuthUser: () => data.viewer,
}));
vi.mock('@/components/persons/sections/results/AttemptPopover', () => ({
  AttemptPopover: (props: unknown) => { data.attempt(props); return null; },
}));
vi.mock('@/components/persons/logic/use-row-change-map', () => ({
  useRowChangeMap: () => ({ map: data.changes, refresh: vi.fn() }),
}));
vi.mock('@/components/persons/logic/use-live-pr-ranks', () => ({
  useLivePrRanks: () => new Map(['333', '333mbf'].map(event => ['Live2026|' + event + '|f', { pS: 1, pA: 1 }])),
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
  beforeEach(() => { data.changes.clear(); data.viewer = null; });
  it.each([null, false, true])('allows signed-in people without WCA IDs to propose corrections and add videos (admin %s)', admin => {
    data.viewer = admin == null ? null : { isAdmin: admin, wcaId: null };
    data.attempt.mockClear();
    render(mode, [row('First2026', [534])]);
    expect(data.attempt).toHaveBeenCalledWith(expect.objectContaining({
      canEdit: admin != null, isOwner: false, isAdmin: !!admin,
      onEdit: expect.any(Function), video: expect.objectContaining({ onAdd: expect.any(Function) }),
    }));
  });
  it('ranks live attempts with approved changes and ignores pending edits', () => {
    const live = { ...row('Live2026', [400]), live: true };
    const fields = [{ field: 'best', old: 400, new: 600 }, { field: 'attempts', old: [400], new: [600] }];
    data.changes.set('Live2026|333|f', [
      { status: 'approved', changeType: 'modified', fields } as ResultChange,
      { status: 'pending', changeType: 'modified', fields: [{ field: 'best', old: 600, new: 350 }] } as ResultChange,
    ]);
    const html = render(mode, [row('First2026', [500]), live]);
    expect(html).toContain('>PR2<');
    expect(html).toContain('6.00');
  });
  it('derives live multi-blind means after correcting attempts and ranks them separately from singles', () => {
    const slow = 800300000;
    const fast = 700300000;
    const live = { ...row('Live2026', [fast, fast, fast], '333mbf'), live: true };
    data.changes.set('Live2026|333mbf|f', [
      { status: 'approved', changeType: 'modified', fields: [
        { field: 'attempts', old: live.attempts, new: [fast, slow, slow] },
      ] } as ResultChange,
    ]);
    const html = render(mode, [row('First2026', [fast, fast, fast], '333mbf'), live]);
    expect(html).toContain('>PR2<');
    expect(html).toContain('22/22');
  });
});
