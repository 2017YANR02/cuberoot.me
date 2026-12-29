import { expect, it, vi } from 'vitest';
import { announcedCompsRoutes } from '../src/routes/announced_comps.js';
import { observeCompetitionAnnouncements } from '../src/utils/competition_notifications.js';
import { wcaFetch } from '../src/utils/wca_source.js';

vi.mock('../src/utils/wca_source.js', () => ({ wcaFetch: vi.fn() }));
vi.mock('../src/utils/competition_notifications.js', () => ({ observeCompetitionAnnouncements: vi.fn() }));

it('uses the explicit Nuxt WCA id for the announcement snapshot and inbox, even with a conflicting slug', async () => {
  const payload = [{ competitions: 1, total: 2 }, [3], 1,
    { type: 4, alias: 5, nameZh: 6, startDate: 7, wcaCompetitionId: 8 },
    'WCA', 'Other-Open-2026', '广州公开赛', '2026-09-16', 'GuangzhouOpen2026'];
  const comps = ['GuangzhouOpen2026', 'OtherOpen2026'].map(id => ({
    id, name: id, start_date: '2026-09-16', country_iso2: 'CN', announced_at: new Date().toISOString(),
  }));
  vi.mocked(wcaFetch).mockResolvedValueOnce(Response.json(comps));
  vi.stubGlobal('fetch', vi.fn(async () => new Response(`<script id="__NUXT_DATA__">${JSON.stringify(payload)}</script>`)));
  try {
    await announcedCompsRoutes.request('/comp/announced');
    await vi.waitFor(() => expect(observeCompetitionAnnouncements).toHaveBeenCalledTimes(1));
    const result = await announcedCompsRoutes.request('/comp/announced');
    const expected = expect.arrayContaining([
      expect.objectContaining({ id: 'GuangzhouOpen2026', name_zh: '广州公开赛' }),
      expect.objectContaining({ id: 'OtherOpen2026', name_zh: null }),
    ]);
    const { comps: snapshot } = await result.json();
    expect(snapshot).toHaveLength(2);
    expect(snapshot).toEqual(expected);
    expect(observeCompetitionAnnouncements).toHaveBeenCalledWith(expected);
  } finally {
    vi.unstubAllGlobals();
  }
});
