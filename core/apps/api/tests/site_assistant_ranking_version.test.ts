import { expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({versions:[] as string[]}));
vi.mock('../src/db/connection.js', () => ({
  query: async (sql:string) => {
    if (sql.includes('meta_historical')) return [{updated_at:state.versions.shift()}];
    if (sql.includes('COUNT(')) return [{n:'0'}];
    return [];
  },
}));
import { historicalRanksRoutes } from '../src/routes/historical_ranks';

it('returns the import stamp with its rows and retries across an import boundary',async()=>{
  const path='/wca/historical-ranks?event=333&year=2024&type=average&includeVersion=1';
  state.versions=['before','after'];
  const crossed=await historicalRanksRoutes.request(path);
  expect(crossed.status).toBe(503);
  expect((await crossed.json()).rows).toBeUndefined();
  state.versions=['after','after'];
  const current=await historicalRanksRoutes.request(path);
  expect(current.status).toBe(200);
  expect(current.headers.get('cache-control')).toBe('no-store');
  expect(await current.json()).toMatchObject({lastImportedAt:'after',rows:[],year:2024,total:0});
});
