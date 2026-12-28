import { expect, it, vi } from 'vitest';
import { nemesizerRoutes } from '../src/routes/nemesizer.js';

vi.mock('../src/nemesizer/loader.js', async importOriginal => {
  const original = await importOriginal<typeof import('../src/nemesizer/loader.js')>();
  // A reference, 501 opponents and one person with no active-event ranks.
  const persons = Array.from({ length: 503 }, (_, i) => ({
    wcaId: '2026TEST' + String(i).padStart(3, '0'),
    name: 'Person' + String(502 - i).padStart(3, '0'),
    countryIso2: 'CN', continentIdx: 0,
  }));
  const dataset = {
    persons, continents: ['_Asia'], wcaIdIndex: new Map(persons.map((p, i) => [p.wcaId, i])),
    rbpOff: Uint32Array.from({ length: 504 }, (_, i) => Math.min(i, 502)),
    rbpEv: new Uint8Array(502), rbpKind: new Uint8Array(502), rbpBest: new Uint32Array(502).fill(100),
    rbpRank: Uint32Array.from({ length: 502 }, (_, i) => i + 1),
    counts: {
      nemesisCount: Uint32Array.from(persons, (_, i) => i),
      nemesizedCount: Uint32Array.from(persons, (_, i) => 502 - i),
    },
  };
  return { ...original, getDataset: () => dataset };
});

it.each([
  ['id', 'down'], ['name', 'up'], ['nemeses', 'down'], ['nemesized', 'up'],
])('sorts ranked opponents by %s %s before taking the first 500', async (order, direction) => {
  const response = await nemesizerRoutes.request(
    `/nemesizer/nemeses?wcaId=2026TEST000&view=iNem&order=${order}&direction=${direction}`,
  );
  expect(response.status).toBe(200);
  const data = await response.json();
  expect(data).toMatchObject({ totalCount: 501, truncated: true, countryTally: { CN: 501 } });
  expect(data.persons).toHaveLength(500);
  expect(data.persons[0].wcaId).toBe('2026TEST501');
  expect(data.persons[499].wcaId).toBe('2026TEST002');
});
