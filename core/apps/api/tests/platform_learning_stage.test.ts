import { expect, it, vi } from 'vitest';
import { platformRouter } from '../src/platform/http.js';
import { registerStageRoutes } from '../src/platform/learning/stage-routes.js';

const mocks = vi.hoisted(() => ({ actor: vi.fn(), query: vi.fn() }));
vi.mock('../src/platform/auth.js', () => ({ requirePlatformActor: mocks.actor }));
vi.mock('../src/platform/db.js', () => ({ platformDb: () => ({}), platformQuery: mocks.query }));

it('scopes reads and writes to the session and imports old device data only when absent', async () => {
  const app = platformRouter();
  registerStageRoutes(app);
  mocks.actor.mockResolvedValue({ userId: 12 });
  mocks.query.mockResolvedValue([{stage: 'sub30'}]);
  const path = '/me/learning-stage';
  const read = await app.request(path);
  expect(await read.json()).toEqual({stage: 'sub30'});
  expect(read.headers.get('Cache-Control')).toBe('private, no-store');
  const put = (body: object) => app.request(path, {method:'PUT', headers:{'content-type':'application/json'}, body: JSON.stringify(body)});
  expect(await (await put({stage:'sub15', userId:99, initializeOnly:true})).json()).toEqual({stage:'sub30'});
  expect(mocks.query.mock.calls[1].slice(1)).toEqual([expect.stringContaining('DO NOTHING'), [12, 'sub15']]);
  mocks.query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ stage: 'sub20' }]);
  expect(await (await put({stage:'sub20'})).json()).toEqual({stage:'sub20'});
  expect(mocks.query.mock.calls.at(-2)!.slice(1)).toEqual([expect.stringContaining('DO UPDATE'), [12, 'sub20']]);
  expect((await put({stage:'unknown'})).status).toBe(400);
});

it('validates the WCA average and stage against the five solves before writing', async () => {
  const app = platformRouter();
  registerStageRoutes(app);
  mocks.actor.mockResolvedValue({ userId: 12 });
  const assessment = { ao5Ms: 34280, solves: Array.from({ length: 5 }, () => ({ ms: 34280, penalty: 'ok' })),
    measuredAt: '2026-12-08T09:00:00.000Z' };
  const put = (stage: string, entry: unknown = assessment) => app.request('/me/learning-stage', {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ stage, assessment: entry }),
  });
  mocks.query.mockClear().mockResolvedValue([{ stage: 'sub60', assessment }]);
  expect((await put('sub30')).status).toBe(400);
  expect((await put('sub60', { ...assessment, ao5Ms: 40000 })).status).toBe(400);
  expect(mocks.query).not.toHaveBeenCalled();
  expect(await (await put('sub60')).json()).toEqual({ stage: 'sub60', assessment });
  expect(mocks.query.mock.calls[0]?.slice(1)).toEqual([expect.stringContaining("assessment->>'measuredAt'"), [12, 'sub60', assessment]]);
});

it('rejects conflicting manual stage requests before writing any preference', async () => {
  const app = platformRouter();
  registerStageRoutes(app);
  mocks.actor.mockResolvedValue({ userId: 12 });
  mocks.query.mockClear();
  const assessment = { ao5Ms: 27500, solves: Array.from({ length: 5 }, () => ({ ms: 27500, penalty: 'ok' })),
    measuredAt: '2026-12-08T09:00:00.000Z' };
  for (const fields of [{ initializeOnly: true }, { assessment }, { manual: 'true' }, { stage: 'invalid' }]) {
    const response = await app.request('/me/learning-stage', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'sub30', manual: true, ...fields }),
    });
    expect(response.status).toBe(400);
  }
  expect(mocks.query).not.toHaveBeenCalled();
});
