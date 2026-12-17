import { fileURLToPath } from 'node:url';
import { Hono } from 'hono';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiCors } from '../src/api_cors.js';
import { publicToolsRoutes } from '../src/routes/public_tools.js';
import { publicDataRoutes } from '../src/routes/public_data.js';

const app = new Hono()
  .use('*', apiCors)
  .route('/v1', publicToolsRoutes)
  .route('/v1', publicDataRoutes);

const EXTERNAL = 'https://third-party.example';

describe('public developer tool APIs', () => {
  it('generates standard scrambles across WCA and non-WCA events and validates count limits', async () => {
    const res333 = await app.request('/v1/scramble/generate?event=333&count=2', {
      headers: { origin: EXTERNAL },
    });
    expect(res333.status).toBe(200);
    expect(res333.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res333.headers.get('Cache-Control')).toBe('no-store');
    const body333 = await res333.json() as { event: string; count: number; scrambles: string[] };
    expect(body333.event).toBe('333');
    expect(body333.count).toBe(2);
    expect(body333.scrambles).toHaveLength(2);
    expect(body333.scrambles[0].split(/\s+/).length).toBeGreaterThanOrEqual(15);

    const res222 = await app.request('/v1/scramble/generate?event=222&count=1');
    expect(res222.status).toBe(200);
    const body222 = await res222.json() as { event: string; scrambles: string[] };
    expect(body222.event).toBe('222');
    expect(body222.scrambles[0].length).toBeGreaterThan(0);

    const resIvy = await app.request('/v1/scramble/generate?event=ivy&count=1');
    expect(resIvy.status).toBe(200);

    const badEvent = await app.request('/v1/scramble/generate?event=nonexistent');
    expect(badEvent.status).toBe(400);

    const tooMany = await app.request('/v1/scramble/generate?event=444&count=10');
    expect(tooMany.status).toBe(400);
  });

  it('analyzes algorithms via GET and POST with accurate transforms and metrics', async () => {
    const tPerm = "R U R' U' R' F R2 U' R' U' R U R' F'";
    const getRes = await app.request(`/v1/alg/analyze?alg=${encodeURIComponent(tPerm)}`, {
      headers: { origin: EXTERNAL },
    });
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const data = await getRes.json() as {
      metrics: { htm: number; qtm: number; stm: number; etm: number };
      gen: string;
      inverse: string;
      mirrors: { lr: string; fb: string; y2: string };
    };
    expect(data.metrics).toMatchObject({ htm: 14, qtm: 15, stm: 14, etm: 14 });
    expect(data.gen).toBe('FRU');
    expect(data.inverse).toContain('F');
    expect(data.mirrors.lr).toContain("L'");

    const postRes = await app.request('/v1/alg/analyze', {
      method: 'POST',
      headers: { origin: EXTERNAL, 'Content-Type': 'application/json' },
      body: JSON.stringify({ alg: "(R U R' U')2" }),
    });
    expect(postRes.status).toBe(200);
    expect(postRes.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const postData = await postRes.json() as { metrics: { htm: number } };
    expect(postData.metrics.htm).toBe(8);

    const badRes = await app.request('/v1/alg/analyze?alg=INVALID_TOKEN');
    expect(badRes.status).toBe(400);
  });

  it('validates and splits 3x3 reconstructions via POST /v1/recon/analyze', async () => {
    const res = await app.request('/v1/recon/analyze', {
      method: 'POST',
      headers: { origin: EXTERNAL, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scramble: "R U R' U'",
        solution: "U R U' R' // sexy inverse",
        method: 'cfop',
        timeMs: 1000,
      }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const body = await res.json() as {
      solved: boolean;
      method: string;
      metrics: { htm: number; tps: number };
      stages: { key: string; reached: boolean }[];
    };
    expect(body.solved).toBe(true);
    expect(body.method).toBe('cfop');
    expect(body.metrics.htm).toBe(4);
    expect(body.metrics.tps).toBe(4);
    expect(body.stages.length).toBeGreaterThan(0);

    const unsolved = await app.request('/v1/recon/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scramble: "R U R' U'", solution: 'R' }),
    });
    expect(unsolved.status).toBe(200);
    expect((await unsolved.json() as { solved: boolean }).solved).toBe(false);
  });

  it('solves lightweight puzzles and 3x3 substeps via GET /v1/solve/substep', async () => {
    const crossRes = await app.request(`/v1/solve/substep?puzzle=333-cross&scramble=${encodeURIComponent("R U F2 D' L2")}`, {
      headers: { origin: EXTERNAL },
    });
    expect(crossRes.status).toBe(200);
    expect(crossRes.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const cross = await crossRes.json() as { puzzle: string; totalMoves: number; stages: { name: string }[] };
    expect(cross.puzzle).toBe('333-cross');
    expect(cross.totalMoves).toBeGreaterThan(0);
    expect(cross.stages[0].name).toBe('Cross');

    const res222 = await app.request(`/v1/solve/substep?puzzle=222&scramble=${encodeURIComponent("R U' F2 R2 U'")}`);
    expect(res222.status).toBe(200);
    const body222 = await res222.json() as { length: number; faces: unknown[] };
    expect(body222.length).toBeGreaterThan(0);
    expect(body222.faces.length).toBe(6);

    const resIvy = await app.request(`/v1/solve/substep?puzzle=ivy&scramble=${encodeURIComponent("R L' D B'")}`);
    expect(resIvy.status).toBe(200);
    expect((await resIvy.json() as { length: number }).length).toBeGreaterThan(0);

    const bad = await app.request('/v1/solve/substep?puzzle=222&scramble=NOT_A_MOVE');
    expect(bad.status).toBe(400);
  });
});

describe('public developer data APIs', () => {
  // CI hydrates stats before testing. Exercise the same local snapshots even
  // when the public site is reachable, including the upcoming directory fallback.
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Offline data API test')));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('queries Unofficial World Records (UWR) with filters', async () => {
    const res = await app.request('/v1/wca/world-bests?tab=standard&event=3x3x3-stackmat&format=single', {
      headers: { origin: EXTERNAL },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const body = await res.json() as { totalEvents: number; tabs: { id: string }[] };
    expect(body.totalEvents).toBeGreaterThanOrEqual(1);
    expect(body.tabs[0].id).toBe('standard');
  });

  it('searches bilingual WCA Regulation clauses by clause ID and keyword', async () => {
    vi.stubEnv('WCA_REGULATIONS_FILE', fileURLToPath(new URL(
      '../../../packages/client/public/regulation/wca-regulations-bilingual.md', import.meta.url,
    )));
    const byId = await app.request('/v1/wca/regulations?clause=1c', {
      headers: { origin: EXTERNAL },
    });
    expect(byId.status).toBe(200);
    expect(byId.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const data = await byId.json() as { totalClauses: number; clauses: { id: string; en: string; zh: string }[] };
    expect(data.totalClauses).toBeGreaterThan(700);
    expect(data.clauses[0].id).toBe('1c');
    expect(data.clauses[0].en).toContain('WCA Delegate');
    expect(data.clauses[0].zh).toContain('WCA代表');

    const byText = await app.request(`/v1/wca/regulations?q=${encodeURIComponent('scrambler')}&limit=5`);
    expect(byText.status).toBe(200);
    const textData = await byText.json() as { clauses: unknown[] };
    expect(textData.clauses.length).toBeGreaterThan(0);
    expect(textData.clauses.length).toBeLessThanOrEqual(5);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('paginates upcoming WCA competitions with country filtering and localized names', async () => {
    const res = await app.request('/v1/wca/upcoming-competitions?country=CN&page=1&size=5', {
      headers: { origin: EXTERNAL },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const body = await res.json() as { total: number; items: { country: string; id: string }[] };
    expect(body.total).toBeGreaterThan(0);
    expect(body.items.length).toBeLessThanOrEqual(5);
    expect(body.items.every(i => i.country === 'CN')).toBe(true);

    const badCountry = await app.request('/v1/wca/upcoming-competitions?country=CHINA');
    expect(badCountry.status).toBe(400);
  });

  it('returns 3x3 scramble difficulty distributions sliced by set, method, stage and colors', async () => {
    const res = await app.request('/v1/scramble/stats?set=wca&method=std&stage=cross&colors=BGORWY', {
      headers: { origin: EXTERNAL },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const body = await res.json() as {
      set: string;
      method: string;
      sampleCount: number;
      data: { cross: { BGORWY: { min: number; max: number; counts: Record<string, number> } } };
    };
    expect(body.set).toBe('wca');
    expect(body.method).toBe('std');
    expect(body.sampleCount).toBeGreaterThan(100_000);
    expect(body.data.cross.BGORWY.max).toBeGreaterThanOrEqual(7);

    const badMethod = await app.request('/v1/scramble/stats?method=nope');
    expect(badMethod.status).toBe(400);
  });
});
