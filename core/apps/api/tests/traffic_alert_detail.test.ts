import { expect, it } from 'vitest';
import { trafficDetail } from '../src/utils/traffic_alert_detail.js';

it('matches the Beijing interval across midnight and discloses only complete counters', () => {
  const end = Date.parse('2026-12-24T16:00Z');
  const history = [
    { slot: end, www: { total: 32, denied: 0, secret: 'hidden' }, api: { partial: true, total: 4 },
      vercel: { error: 'hidden' } },
    { slot: end + 300000, www: { total: 12 } },
  ];
  const excerpt = '12-24 23:55 至 00:00 北京时间。阿里云主站';
  const created = '2026-12-24T16:06:00Z';
  const result = trafficDetail(history, excerpt, created, end + 400000);
  expect(result?.incident.sources).toHaveLength(1);
  expect(result?.incident.sources[0]).toMatchObject({ source: 'www', requests: 32, denied: 0, limited: null });
  expect(result?.latest?.sources[0].requests).toBe(12);
  expect(JSON.stringify(result)).not.toContain('hidden');
  expect(trafficDetail(history, excerpt, created, end + 3600000)?.latest).toBeNull();
  expect(trafficDetail(history.slice(1), excerpt, created, end + 400000)).toBeUndefined();
  expect(trafficDetail(history, excerpt, '2025-12-24T16:06Z', end + 400000)).toBeUndefined();
});
