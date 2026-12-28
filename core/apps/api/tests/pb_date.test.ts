import { afterEach, describe, expect, it, vi } from 'vitest';
import { parsePbRecordBody } from '../src/routes/pb.js';

vi.mock('../src/db/connection.js', () => ({ query: vi.fn(), sql: vi.fn() }));
vi.mock('../src/utils/analytics_helpers.js', () => ({ getIp: vi.fn() }));
vi.mock('../src/utils/recon_helpers.js', () => ({ checkRateLimit: vi.fn(), requireAuth: vi.fn() }));

describe('PB calendar date validation', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it.each([
    ['2026-12-31T16:01:00Z', '2027-01-01', true], // Shanghai, 00:01
    ['2026-12-31T10:00:00Z', '2027-01-01', true], // UTC+14, midnight
    ['2026-12-31T09:59:59Z', '2027-01-01', false],
    ['2026-12-31T23:59:59Z', '2027-01-02', false],
    ['2026-12-31T23:59:59Z', '2026-02-29', false],
  ] as const)('at %s accepts %s = %s', (now, happenedOn, accepted) => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse(now));
    const record = parsePbRecordBody({
      eventId: '333', recordType: 'single', setSize: 1, resultValue: 1234, happenedOn,
    });
    expect(record?.happenedOn ?? null).toBe(accepted ? happenedOn : null);
  });
});
