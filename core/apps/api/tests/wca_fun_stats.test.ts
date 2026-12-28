import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('../src/db/connection.js', () => ({ query: mocks.query }));

import { wcaFunStatsRoutes } from '../src/routes/wca_fun_stats.js';

beforeEach(() => {
  mocks.query.mockReset();
});

describe('wca_fun_stats routes', () => {
  it.each(['uncrowned-kings', 'podium-missers', 'record-missers', 'top100-appearances'])(
    '%s queries 4BLD and 5BLD averages but rejects MBLD',
    async endpoint => {
      const request = (event: string) => wcaFunStatsRoutes.request(`/wca/fun/${endpoint}?type=average&event=${event}`);
      expect((await request('333mbf')).status).toBe(400);
      expect(mocks.query).not.toHaveBeenCalled();
      for (const event of ['444bf', '555bf']) {
        mocks.query.mockResolvedValueOnce([{ rank: 1, wca_id: 'A', value: 10000, appearances: 1, best_value: 10000 }])
          .mockResolvedValueOnce([{ n: 1 }]);
        const response = await request(event);
        expect(response.status).toBe(200);
        expect(await response.json()).toMatchObject({ event, type: 'average', rows: [{ wcaId: 'A' }] });
        expect(mocks.query).toHaveBeenLastCalledWith(expect.any(String), expect.arrayContaining([event, true]));
      }
    },
  );

  it('returns competition host country compIso2 separately from person iso2 on most-solves-person-comp', async () => {
    mocks.query
      .mockResolvedValueOnce([
        {
          wca_id: '2016TEST01',
          country_id: 'USA',
          comp_id: 'WC2025',
          solve: 150,
          attempt: 155,
          name: 'Alex Smith',
          iso2: 'US',
          comp_name: 'WCA World Championship 2025',
          comp_iso2: 'JP',
          start_date: '2025-07-03',
          end_date: '2025-07-06',
        },
      ])
      .mockResolvedValueOnce([{ n: '1' }]);

    const res = await wcaFunStatsRoutes.request('/wca/fun/most-solves-person-comp?page=1&size=20');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.rows).toEqual([
      expect.objectContaining({
        wcaId: '2016TEST01',
        iso2: 'US',
        compId: 'WC2025',
        compIso2: 'JP',
        solve: 150,
        attempt: 155,
      }),
    ]);
    expect(mocks.query.mock.calls[0][0]).toContain('cco.iso2 AS comp_iso2');
    expect(mocks.query.mock.calls[0][0]).toContain('LEFT JOIN wca_countries cco ON cco.id = c.country_id');
  });

  it('returns raw MBLD podium finisher values and compIso2 on best-podiums for 333mbf', async () => {
    mocks.query
      .mockResolvedValueOnce([
        {
          comp_id: 'MbldOpen2025',
          event_id: '333mbf',
          sum_value: '1320000000',
          tie: false,
          pos1_wca_id: '2017A01',
          pos1_value: '400350000',
          pos2_wca_id: '2017B01',
          pos2_value: '450340001',
          pos3_wca_id: '2017C01',
          pos3_value: '470330002',
          comp_name: 'MBLD Open 2025',
          start_date: '2025-05-01',
          comp_country_id: 'Poland',
          comp_iso2: 'PL',
          pos1_name: 'Person A',
          pos2_name: 'Person B',
          pos3_name: 'Person C',
        },
      ])
      .mockResolvedValueOnce([{ n: '1' }]);

    const res = await wcaFunStatsRoutes.request('/wca/fun/best-podiums?event=333mbf');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.event).toBe('333mbf');
    expect(body.rows[0]).toMatchObject({
      compId: 'MbldOpen2025',
      compIso2: 'PL',
      sumValue: 1320000000,
      podium: [
        { pos: 1, wcaId: '2017A01', name: 'Person A', value: 400350000 },
        { pos: 2, wcaId: '2017B01', name: 'Person B', value: 450340001 },
        { pos: 3, wcaId: '2017C01', name: 'Person C', value: 470330002 },
      ],
    });
  });

  it('returns compIso2, continentId, and CR marker on oldest-records for continent scope', async () => {
    mocks.query
      .mockResolvedValueOnce([
        {
          rank: 1,
          event_id: '333bf',
          is_avg: false,
          wca_id: '2015TEST01',
          country_id: 'China',
          value: 1467,
          set_comp_id: 'TokyoOpen2022',
          set_date: '2022-03-10',
          world_rank: 3,
          continent_rank: 1,
          country_rank: 1,
          person_name: 'Demo BLD',
          iso2: 'CN',
          continent_id: '_Asia',
          comp_name: 'Tokyo Open 2022',
          comp_iso2: 'JP',
          standing_days: 1000,
        },
      ])
      .mockResolvedValueOnce([{ n: '2' }]);

    const res = await wcaFunStatsRoutes.request('/wca/fun/oldest-records?scope=_Asia&page=2&size=1');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.rows[0]).toMatchObject({
      rank: 1,
      eventId: '333bf',
      type: 'single',
      iso2: 'CN',
      continentId: '_Asia',
      compId: 'TokyoOpen2022',
      compIso2: 'JP',
      record: 'CR',
    });
    expect(mocks.query.mock.calls[0][0]).toContain('co.continent_id');
    expect(mocks.query.mock.calls[0][0]).toContain('cco.iso2 AS comp_iso2');
  });
});
