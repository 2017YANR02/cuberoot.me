// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';
import { entrySignals } from '@/components/platform/home/entry-signals';
import { guestLessonCandidate, saveGuestLessonProgress } from '@/lib/platform-learning';

const mocks = vi.hoisted(() => ({ uid: 1, request: vi.fn() }));
vi.mock('@/lib/auth-store', () => ({
  getAuthUser: () => mocks.uid ? { uid: mocks.uid } : null,
  getOwnerKey: () => mocks.uid ? 'u' + mocks.uid : '', getSessionToken: () => String(mocks.uid),
}));
vi.mock('@/lib/platform-learning', async original => ({
  ...await original<typeof import('@/lib/platform-learning')>(), platformLearningRequest: mocks.request,
}));

beforeEach(() => { localStorage.clear(); mocks.uid = 1; mocks.request.mockReset(); });

it('selects a puzzle from the most relevant learning record, independently of an old role or goal', async () => {
  const work = { homeworkEvent: '444', resumeEvent: '222', courseEvent: '333', skillEvent: 'pyram', hasStage: true };
  const signal = new AbortController().signal;
  for (const [key, event] of Object.entries(work)) {
    mocks.request.mockResolvedValueOnce({ ...work, preference: { space: 'instructor' } });
    expect((await entrySignals('u1', signal)).eventId).toBe(key === 'hasStage' ? '333' : event);
    Reflect.deleteProperty(work, key);
  }
  expect(mocks.request.mock.calls.every(([path, body, method]) => path === '/me/entry?v=2' && !body && method === 'GET')).toBe(true);
});

it('ignores a late response from the previous account', async () => {
  const pending = Promise.withResolvers<unknown>();
  mocks.request.mockReturnValueOnce(pending.promise);
  const result = entrySignals('u1', new AbortController().signal);
  mocks.uid = 2;
  pending.resolve({ homeworkEvent: '444' });
  expect(await result).toEqual({});
});

it('uses a bounded playback hint and never resumes an already completed guest lesson', () => {
  saveGuestLessonProgress('one', 10, false, 'course');
  expect(guestLessonCandidate()).toEqual({ courseId: 'course', lessonId: 'one' });
  saveGuestLessonProgress('one', 25, true, 'course');
  expect(guestLessonCandidate()).toBeUndefined();
});

it('skips storage enumeration for a server-confirmed course, with a local fallback for empty accounts', async () => {
  localStorage.setItem('cuberoot:platform:practice-result:v1:u1:333', '{}');
  const entries = vi.spyOn(Storage.prototype, 'key');
  try {
    mocks.request.mockResolvedValueOnce({ courseEvent: '444' });
    const signal = new AbortController().signal;
    expect(await entrySignals('u1', signal)).toMatchObject({ eventId: '444' });
    expect(entries).not.toHaveBeenCalled();
    mocks.request.mockResolvedValueOnce({});
    await entrySignals('u1', signal);
    expect(entries).toHaveBeenCalled();
  } finally {
    entries.mockRestore();
  }
});
