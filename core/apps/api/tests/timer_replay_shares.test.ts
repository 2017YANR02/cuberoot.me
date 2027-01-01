import { expect, it, vi } from 'vitest';
import { timerReplaySharesRoutes } from '../src/routes/timer_replay_shares.js';

const query = vi.hoisted(() => vi.fn());
vi.mock('../src/db/connection.js', () => ({ query, sql: {} }));
vi.mock('../src/utils/recon_helpers.js', () => ({ requireAuth: async () => ({ uid: 42 }), checkRateLimit: vi.fn() }));
vi.mock('../src/utils/analytics_helpers.js', () => ({ getIp: () => '127.0.0.1' }));

const valid = { id: 'a', event: '333', scramble: 'R', penalty: 'ok', ts: 10, timeMs: 1234 };
const send = (body: unknown) => timerReplaySharesRoutes.request('/timer/replay-shares', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});

it('rejects malformed replay data before inserting and stores only decodable fields', async () => {
  for (const body of [null, {}, { solve: [] }, ...[
    {}, { ...valid, event: 'unknown' }, { ...valid, timeMs: -1 }, { ...valid, moves: [{ ts: 1 }] },
    { ...valid, mbld: { solved: 5, attempted: 3 } },
  ].map(solve => ({ solve }))]) {
    expect((await send(body)).status).toBe(400);
  }
  expect(query).not.toHaveBeenCalled();
  expect((await send({ solve: { ...valid, extra: 'ignored', comment: 'local note' } })).status).toBe(200);
  expect(JSON.parse(query.mock.calls[0][1][2])).toEqual(valid);
});

it('omits local notes from older replay links', async () => {
  query.mockResolvedValueOnce([{ solve: JSON.stringify({ ...valid, comment: 'local note' }) }]);
  const response = await timerReplaySharesRoutes.request('/timer/replay-shares/abcdefgh');
  expect(await response.json()).toEqual({ solve: valid });
});
