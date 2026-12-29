import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import postgres from 'postgres';
import { historicalRanksRoutes } from '../src/routes/historical_ranks';
import { wcaStatsExtraRoutes } from '../src/routes/wca_stats_extra';

// Point WCA_RANKS_PG_SOCKET at a disposable local PostgreSQL socket. Only pg_temp is used.
const path = process.env.WCA_RANKS_PG_SOCKET;
let pg: ReturnType<typeof postgres>;
vi.mock('../src/db/connection', async original => ({
  ...await original<typeof import('../src/db/connection')>(),
  query(sql: string, params: string[]) {
    let n = 0;
    return pg.unsafe(sql.replace(/\?/g, () => '$' + (++n)), params);
  },
}));

describe.skipIf(!path)('WCA rankings across page boundaries', () => {
  beforeAll(async () => {
    if (!path?.startsWith('/')) throw Error('Use an absolute socket path');
    pg = postgres({ path, user: 'postgres', database: 'postgres', max: 1 });
    await pg.unsafe(`
      SET search_path = pg_temp;
      CREATE TEMP TABLE wca_persons(wca_id text, name text, country_id text, gender text);
      INSERT INTO wca_persons VALUES ('a','A','Italy','f'),('b','B','China','m'),('c','C','China','f'),('d','D','China','m');
      CREATE TEMP TABLE wca_kinch(wca_id text, country_id text, continent_id text,
        world_score_x100 int, continent_score_x100 int, country_score_x100 int);
      INSERT INTO wca_kinch VALUES ('a','Italy','_Europe',8000,8500,9000),
        ('b','China','_Asia',7000,7800,8012),('c','China','_Asia',6500,7800,8000);
      CREATE TEMP TABLE wca_grand_slam(wca_id text, event_id text, best_value int, avg_value int, country_id text,
        has_wr boolean, is_only_first boolean, world_champ_comp_id text, world_champ_pos int,
        continental_champ_comp_id text, continental_champ_pos int, national_champ_comp_id text, national_champ_pos int);
      INSERT INTO wca_grand_slam VALUES ('a','333',480,560,'Italy',true,true,'cup',1),
        ('b','333',500,590,'China',true,false,'cup',2),('c','222',155,220,'China',true,true,'cup',1);
      CREATE TEMP TABLE wca_countries(id text, iso2 text, continent_id text);
      INSERT INTO wca_countries VALUES ('China','CN','_Asia'),('Italy','IT','_Europe');
      CREATE TEMP TABLE wca_competitions(id text, name text, city text, country_iso2 text);
      INSERT INTO wca_competitions(id,name) VALUES ('cup','World Cup');
      CREATE TEMP TABLE wca_success_rate(wca_id text, country_id text, solved int, attempted int, pct_x10000 int, event_id text default '333bf');
      INSERT INTO wca_success_rate(wca_id,country_id,solved,attempted,pct_x10000)
        VALUES ('a','Italy',9,9,10000),('b','China',4,5,8000),('c','China',8,10,8000),('d','China',3,5,6000);
      CREATE TEMP TABLE wca_all_events_done(wca_id text, country_id text, done_count int, is_done boolean, first_comp_id text,
        first_comp_date date, achievement_comp_id text, achievement_comp_date date, days_to_complete int, total_comp_count int);
      INSERT INTO wca_all_events_done(wca_id,country_id,done_count,is_done,days_to_complete)
        VALUES ('a','Italy',17,true,200),('b','China',17,true,300),('c','China',17,true,300),('d','China',16,false,null);
      CREATE TEMP TABLE historical_ranks_year_storage(wca_id text, country_id text, single int, single_world_rank int,
        event_id text default '333', year int default 2025, pb_detail_year int,
        best_single_comp_id text, best_single_date date, best_single_attempts int[]);
      INSERT INTO historical_ranks_year_storage(wca_id,country_id,single,single_world_rank)
        VALUES ('a','Italy',400,1),('b','China',500,2),('c','China',500,2),('d','China',600,4);

      CREATE TEMP TABLE wca_results_flat(id bigint, wca_id text, value int, event_id text default '333',
        is_avg boolean default false, person_country_id text, comp_id text default 'same', comp_date date,
        comp_year int, attempts int[], record_tag text);
      INSERT INTO wca_results_flat(id,wca_id,value,comp_date,comp_year)
        VALUES (11,'a',500,'2024-06-15',2024),(10,'a',500,'2024-03-09',2024),(12,'b',600,'2025-03-22',2025);

      CREATE TEMP TABLE sor_historical_best(wca_id text, is_avg boolean, scope text, best_rank int, best_year int, best_total int);
      CREATE TEMP TABLE wca_person_ranks(wca_id text, total_world_rank int, ranks_world int[], country_id text,
        is_avg boolean default false, events_done int, total_country_rank int, total_continent_rank int,
        ranks_country int[], ranks_continent int[]);
      INSERT INTO wca_person_ranks(wca_id,total_world_rank,ranks_world)
        VALUES ('a',10,'{1,2}'),('b',10,'{2,1}'),('c',20,'{3,3}');
      INSERT INTO wca_person_ranks(wca_id,total_world_rank,ranks_world,is_avg) VALUES ('a',3,'{1,2}',true);
    `);
  });
  afterAll(async () => { await pg?.end(); });

  it.each([
    ['basis=period&month=3', ['10', '12']],
    ['basis=period&year=0&month=3', ['10', '12']],
    ['basis=period&year=2024&month=3', ['10']],
    ['basis=cumulative&year=2024&month=3', ['10', '11']],
    ['basis=cumulative&month=3', ['10', '11', '12']],
  ] as const)('filters results and count consistently for %s', async (filters, ids) => {
    const response = await wcaStatsExtraRoutes.request('/wca/all-results?event=333&' + filters);
    expect(response.status).toBe(200);
    const { rows, total } = await response.json();
    expect(rows.map((row: { resultId: string }) => row.resultId)).toEqual(ids);
    expect(total).toBe(ids.length);
  });

  it('excludes both unofficial multi-blind means from subset penalties', async () => {
    const get = async (events: string) => (await wcaStatsExtraRoutes.request('/wca/sum-of-ranks?type=average&events=' + events)).json();
    expect(await get('333,333mbf,333mbo')).toMatchObject({ selectedEvents: ['333'], rows: [{ subsetTotal: 1 }] });
    expect(await get('333mbf,333mbo')).toMatchObject({ selectedEvents: [], total: 0, rows: [] });
    const person = await wcaStatsExtraRoutes.request('/wca/sum-of-ranks/person-subset?wcaId=2017YANR02&isAvg=1&events=333mbf,333mbo');
    expect(await person.json()).toMatchObject({ events: [], total: null, rank: null });
  });

  it.each([
    '/wca/success-rate?country=CN',
    '/wca/all-events-done?order=desc',
    '/wca/all-events-done?country=CN&onlyDone=0',
    '/wca/historical-ranks?year=2025&country=_Asia',
    '/wca/all-results?event=333',
    '/wca/sum-of-ranks?type=single',
    '/wca/sum-of-ranks?events=333,222',
  ])('ranks the filtered set before slicing %s', async url => {
    const routes = url.includes('historical') ? historicalRanksRoutes : wcaStatsExtraRoutes;
    const rows = [];
    for (const page of [1, 2, 3]) {
      const response = await routes.request(url + '&size=1&page=' + page);
      expect(response.status).toBe(200);
      rows.push((await response.json()).rows[0]);
    }
    expect(rows.map(r => r.rank)).toEqual([1, 1, 3]);
    if (url.includes('all-results')) expect(rows.map(r => r.resultId)).toEqual(['10', '11', '12']);
  });

  it('keeps the earliest competition and then the first result id for tied personal bests', async () => {
    await pg.unsafe('BEGIN');
    try {
      await pg.unsafe(`
        INSERT INTO wca_results_flat(id,wca_id,value,comp_date,comp_id,attempts)
        VALUES (3,'c',400,'2024-05-15','later','{400,900}'),
               (5,'c',400,'2024-04-12','first','{400,700}'),
               (4,'c',400,'2024-04-12','first','{400,800}');
      `);
      const response = await wcaStatsExtraRoutes.request('/wca/all-results?event=333&group=person');
      expect((await response.json()).rows[0]).toMatchObject({ wcaId: 'c', compId: 'first', attempts: [400, 800] });
    } finally {
      await pg.unsafe('ROLLBACK');
    }
  });

  it('keeps the fastest result beyond 1000 matching people or 200 competitions before ranking and paging', async () => {
    await pg.unsafe('BEGIN');
    try {
      await pg.unsafe(`
        INSERT INTO wca_persons SELECT 'p'||i, 'Name'||i||' Lee' FROM generate_series(1,1001) i;
        INSERT INTO wca_competitions(id,name) SELECT 'c'||i, 'Common Cup '||i FROM generate_series(1,201) i;
        INSERT INTO wca_results_flat(id,wca_id,value,comp_id)
          VALUES (30,'p1',800,'c1'),(31,'p1001',400,'c201');
      `);
      for (const filters of ['q=Lee&nameMode=last', 'q=Common%20Cup', 'q=Lee&group=person']) {
        const res = await wcaStatsExtraRoutes.request('/wca/all-results?size=1&' + filters);
        expect(await res.json(), filters).toMatchObject({ total: 2, rows: [{ rank: 1, value: 400, wcaId: 'p1001' }] });
      }
      const wildcard = await wcaStatsExtraRoutes.request('/wca/all-results?q=%25');
      expect(await wildcard.json()).toMatchObject({ total: 0, rows: [] });
    } finally {
      await pg.unsafe('ROLLBACK');
    }
  });

  it('includes 1982 in raw and per-person cumulative results, and rejects earlier years', async () => {
    await pg.unsafe('BEGIN');
    try {
      await pg.unsafe("INSERT INTO wca_results_flat(id,wca_id,value,comp_year,comp_date) VALUES(32,'a',2295,1982,'1982-06-05')");
      for (const filters of ['basis=period', 'basis=cumulative&group=person']) {
        const res = await wcaStatsExtraRoutes.request('/wca/all-results?year=1982&' + filters);
        expect(res.status).toBe(200);
        expect(await res.json()).toMatchObject({ year: 1982, total: 1, rows: [{ value: 2295 }] });
      }
      expect((await wcaStatsExtraRoutes.request('/wca/all-results?year=1981')).status).toBe(400);
    } finally {
      await pg.unsafe('ROLLBACK');
    }
  });

  it.each([
    ['kinch?country=CN&size=1', { total: 2, scope: 'country', rows: [{ wcaId: 'b', rank: 1, score: 80.12 }] }],
    ['kinch?country=_Asia&size=1&page=2', { total: 2, scope: 'continent', rows: [{ wcaId: 'c', rank: 1, score: 78 }] }],
    ['grand-slam?event=333&onlyFirst=1', { rows: [{ wcaId: 'a', worldChamp: { name: 'World Cup', pos: 1 } }] }],
    ['success-rate?country=_Asia&minAttempted=6', { total: 1, rows: [{ wcaId: 'c', solved: 8, attempted: 10, percentage: 80 }] }],
    ['sum-of-ranks?type=average', { total: 1, rows: [{ wcaId: 'a', ranks: [1, 2], totalWorldRank: 3 }] }],
    ['persons-directory?gender=m&country=CN&dir=desc&size=1', { total: 2, rows: [{ wcaId: 'd', iso2: 'CN' }] }],
  ] as const)('honors scope and field semantics for %s', async (route, expected) => {
    const response = await wcaStatsExtraRoutes.request('/wca/' + route);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject(expected);
  });
});
