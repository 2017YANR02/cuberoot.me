import { expect, it } from 'vitest';
import { buildMediaIndex, findMedia, videoTargets } from '@/lib/wca-result-media';

const score = { wcaId: '2023GENG02', compId: 'GuangzhouGrandOpen2026', eventId: '333', value: 251 };
const solve = { id: 2795, personId: score.wcaId, compWcaId: score.compId, event: '3x3', round: '2',
  solveNum: 1, value: '2.51', average: 3.87 };
const urls = ['https://youtu.be/a', 'https://youtu.be/b', 'https://v.example.org/c'];

it('finds the official solve without crossing identity, attempt or cutoff round boundaries', () => {
  const index = buildMediaIndex([solve], []);
  expect(findMedia(index, score)[0].recon).toMatch(/^\/recon\/2795-/);
  expect(findMedia(index, { ...score, round: 'e', attempt: 1 })).toHaveLength(1);
  for (const other of [{ wcaId: '2025TEST01' }, { compId: 'Other' }, { eventId: '222' },
    { round: 'd' }, { attempt: 2 }, { attempts: [301, 251] }, { kind: 'average' as const }]) {
    expect(findMedia(index, { ...score, ...other })).toHaveLength(0);
  }
});

it('links one public page for a legacy duplicate in either order and preserves both video sources', () => {
  const attempt = { personId: '2016KOLA02', compWcaId: 'SpanishChampionship2025', event: '4x4',
    round: '1', solveNum: 4, value: '15.18' };
  const rows = [{ ...attempt, id: 2914, videoUrl: urls.join('\n') }, { ...attempt, id: 3246, videoUrl: urls[0] }];
  for (const order of [rows, [...rows].reverse()]) {
    const matches = findMedia(buildMediaIndex(order, []), { wcaId: attempt.personId,
      compId: attempt.compWcaId, eventId: '444', value: 1518, attempt: 4, round: '1' });
    expect(matches).toHaveLength(1);
    expect(matches[0].recon).toMatch(/^\/recon\/2914-/);
    expect(matches[0].urls).toEqual(urls);
  }
});

it('orders average reconstructions by attempt and keeps gaps when a solve is missing', () => {
  const rows = [2, 5, 4, 3, 1].map(n => ({ ...solve, id: 100 + n, solveNum: n, value: String(n) }));
  const average = { ...score, value: 387, kind: 'average' as const };
  const hits = findMedia(buildMediaIndex(rows, []), average);
  expect(hits.map(h => [h.attempt, h.value])).toEqual([[1, 100], [2, 200], [3, 300], [4, 400], [5, 500]]);
  expect(findMedia(buildMediaIndex(rows.slice(1), []), average).map(h => h.attempt)).toEqual([1, 3, 4, 5]);
});

it('groups multiple sources but keeps whole-round links separate from singles', () => {
  const row = { ...score, round: '2', average: 387, attempts: [251, 392, 401, 369, 400] };
  const index = buildMediaIndex([{ ...solve, recordType: 'timing' }], [
    { ...row, field: 'attempt_videos', links: [urls[0]] },
    { ...row, field: 'attempt_video_additions', links: [urls.join('\n')] },
    { ...row, field: 'average_video', links: 'https://example.com/round' },
  ]);
  expect(findMedia(index, score)).toMatchObject([{ urls }]);
  expect(findMedia(index, { ...score, value: 387, kind: 'average' })).toHaveLength(2);
  expect(findMedia(index, { ...score, value: 387 })).toHaveLength(0);
});

it('asks which attempt when a score is tied and rejects a different round fingerprint', () => {
  const row = { competition_id: score.compId, event_id: '333', round_type_id: '2', format_id: 'a',
    best: 251, average: 300, pos: 1, attempts: [251, 251, 320, 329, 350] };
  expect(videoTargets(score, [row]).map(t => t.index)).toEqual([0, 1]);
  expect(videoTargets({ ...score, attempts: [251, 280] }, [row])).toEqual([]);
});
