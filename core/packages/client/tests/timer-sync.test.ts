// @vitest-environment jsdom
import { IDBFactory } from 'fake-indexeddb';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createTimerDatabase, type Solve } from '@cuberoot/shared/timer';
import type { TimerSyncEntry, TimerSyncPage } from '@cuberoot/shared/timer/backup-client';
import { mergeTimerEntries, useTimerSync } from '@cuberoot/timer-ui';
import { indexedTimerRows } from '@cuberoot/timer-ui/timer-storage';

const sample: Solve = { event: '333', id: 'new', scramble: 'R', penalty: 'ok', ts: 10, timeMs: 1500 };
const session = { id: 's', name: 'Training', createdTs: 0 };

it('merges only new solves, preserving old records and untouched buckets in a large database', () => {
  const db = createTimerDatabase(0, session.id);
  const old = Array.from({ length: 5000 }, (_, i) => ({
    ...sample, id: String(i), ts: i,
    get reconstruction(): string[] { throw new Error('Read historical replay payload'); },
  }));
  db.dataBySession.s['333'] = old;
  db.dataBySession.s['222'] = [];
  db.sessions.push({ ...session, id: 'other' });
  db.dataBySession.other = { '333': [] };
  const remote = { ...sample, extra: 'discard', tags: ['new'] };
  const page = [
    { session, solve: remote },
    { session, solve: { ...sample, ts: 9000 } },
    { session, solve: { ...sample, id: '0' } },
  ];
  const next = mergeTimerEntries(db, page);
  expect(next.sessions).toBe(db.sessions);
  expect(next.dataBySession.other).toBe(db.dataBySession.other);
  expect(next.dataBySession.s['222']).toBe(db.dataBySession.s['222']);
  const merged = next.dataBySession.s['333']!;
  expect(merged).toHaveLength(5001);
  expect(merged[10]).toBe(old[10]);
  expect(merged[11]).toEqual({ ...sample, tags: ['new'] });
  expect(merged[11].tags).not.toBe(remote.tags);
  expect(merged[12]).toBe(old[11]);
  expect(old).toHaveLength(5000);
  expect(mergeTimerEntries(next, page)).toBe(next);
});

it('validates new session metadata and solves before accepting a page', () => {
  const db = createTimerDatabase(0, session.id);
  const remote = { ...session, id: 'other', extra: 'discard' };
  expect(mergeTimerEntries(db, [{ session: remote, solve: sample }]).sessions[1])
    .toEqual({ ...session, id: 'other' });
  for (const entry of [
    { session: { ...remote, name: '' }, solve: sample },
    { session: { ...remote, id: '__proto__' }, solve: sample },
    { session, solve: { ...sample, timeMs: -1 } },
    { session, solve: { ...sample, event: 'invalid' } },
  ]) {
    expect(() => mergeTimerEntries(db, [{ session, solve: { ...sample, id: 'valid' } }, entry as TimerSyncEntry])).toThrow();
    expect(db.dataBySession.s).toEqual({});
    expect(db.sessions).toHaveLength(1);
  }
});

let root: Root;
let host: Parameters<typeof useTimerSync>[0];
function Consumer() {
  useTimerSync(host);
  return null;
}
async function renderAndSync() {
  await act(async () => root.render(createElement(Consumer)));
  await vi.advanceTimersByTimeAsync(1800);
}

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  root = createRoot(document.createElement('div'));
  localStorage.setItem('timer.sync.account', '7');
  host = { uid: 7, merge: vi.fn(async () => {}), exchange: vi.fn(), read: async () => createTimerDatabase(0, session.id) };
});
afterEach(async () => {
  await act(async () => root.unmount());
  localStorage.removeItem('timer.sync.account');
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('resumes after network failure at the last committed cursor and filters repeat pages', async () => {
  const one = { session, solve: sample };
  const two = { session, solve: { ...sample, id: 'next' } };
  const exchange = vi.fn<typeof host.exchange>()
    .mockResolvedValueOnce({ cursor: '1', entries: [one], more: true })
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ cursor: '2', entries: [one, two], more: false });
  host.exchange = exchange;
  await renderAndSync();
  await vi.waitFor(() => expect(exchange).toHaveBeenCalledTimes(2));
  window.dispatchEvent(new Event('online'));
  await vi.advanceTimersByTimeAsync(1800);
  await vi.waitFor(async () => {
    const rows = new Map(await indexedTimerRows('cuberoot-sync-7').read());
    expect(rows.get('cursor')).toBe('2');
  });
  expect(exchange.mock.calls.map(call => call[1])).toEqual(['0', '1', '1']);
  expect(vi.mocked(host.merge).mock.calls.map(call => call[0])).toEqual([[one], [two]]);
});

it('aborts on logout and discards a late response even if the transport ignores cancellation', async () => {
  let resolve!: (page: TimerSyncPage) => void;
  const exchange = vi.fn<typeof host.exchange>(() => new Promise<TimerSyncPage>(done => { resolve = done; }));
  host.exchange = exchange;
  await renderAndSync();
  await vi.waitFor(() => expect(exchange).toHaveBeenCalledOnce());
  const signal = exchange.mock.calls[0][3];
  host = { ...host, uid: undefined };
  await renderAndSync();
  expect(signal.aborted).toBe(true);
  resolve({ cursor: '1', entries: [{ session, solve: sample }], more: true });
  await vi.advanceTimersByTimeAsync(2000);
  expect(host.merge).not.toHaveBeenCalled();
  expect(exchange).toHaveBeenCalledOnce();
  expect(await indexedTimerRows('cuberoot-sync-7').read()).toEqual([]);
});
