// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { backupVersion, clearBackup, readVersion, versionHistory, type StudioVersion, type VersionStore } from '@/app/[lang]/tutorial/components/course-template/studio/studio-versions';

const row: StudioVersion = {
  id: 'draft-v1', course: '3x3-cross', time: 100, manual: false,
  title: { zh: '未完稿', en: 'Unfinished' }, selection: { caseId: 'second', step: 2, language: 'zh' },
  json: '{"version":1}',
};
const prefix = 'cuberoot:tutorial-recovery:3x3-cross:';
const offline = async (): Promise<never> => { throw new Error('Storage denied'); };
const unavailable: VersionStore = { list: offline, read: offline, put: offline };

afterEach(() => {
  vi.restoreAllMocks();
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('cuberoot:tutorial-recovery:')) localStorage.removeItem(key);
  }
});

it('can open the emergency copy even with a broken neighbor and no access to IndexedDB', async () => {
  expect(backupVersion(row)).toBe(true);
  localStorage.setItem(prefix + 'damaged', '{');
  localStorage.setItem(prefix + 'invalid', JSON.stringify({ ...row, id: 'invalid', time: -1 }));
  backupVersion({ ...row, course: '4x4-84' });
  const history = await versionHistory(row.course, unavailable);
  expect(history).toHaveLength(1);
  expect(history[0].selection.caseId).toBe('second');
  expect(history[0]).not.toHaveProperty('json');
  expect(await readVersion(history[0], unavailable)).toEqual(row);
});

it('keeps the newest in-flight save when it shares an autosave slot with a committed draft', async () => {
  const old = { ...row, time: 50, json: '{"old":true}' };
  const put = vi.fn(offline);
  const store: VersionStore = { list: async () => [old], read: async () => old, put };
  backupVersion(row);
  clearBackup(old);
  const history = await versionHistory(row.course, store);
  expect(history.map(item => item.time)).toEqual([100]);
  expect(put).toHaveBeenCalledWith(row);
  expect(await readVersion(history[0], store)).toEqual(row);
});

it('keeps durable history accessible with local storage disabled', async () => {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('Disabled'); });
  expect(backupVersion(row)).toBe(false);
  const store: VersionStore = { list: async () => [row], read: async () => row, put: offline };
  expect((await versionHistory(row.course, store))[0].id).toBe(row.id);
  expect(await readVersion(row, store)).toEqual(row);
});

it('cleans up a committed emergency backup and only offers the most recent twenty versions', async () => {
  backupVersion(row);
  const list = async () => [row, ...Array.from({ length: 23 }, (_, i) => ({ ...row, id: String(i), time: i }))];
  const history = await versionHistory(row.course, { list, read: offline, put: offline });
  expect(history).toHaveLength(20);
  expect(history.at(-1)?.time).toBe(4);
  expect(localStorage.getItem(prefix + row.id)).toBeNull();
});
