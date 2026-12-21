// @vitest-environment jsdom
import { act, createElement as h, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import Training from '@/app/[lang]/org/[orgSlug]/training/page';
import Assignment from '@/app/[lang]/org/[orgSlug]/training/assignments/[assignmentId]/page';
import TrainingWindow, { trainingAvailability } from '@/components/teaching/TrainingWindow';

const mocks = vi.hoisted(() => ({
  role: 'teacher', user: 1, revision: 'target', deadline: null as string | null, assign: vi.fn(), students: vi.fn(), groups: vi.fn(), publish: vi.fn(), revise: vi.fn(), copy: vi.fn(), template: vi.fn(), version: vi.fn(), t: (zh: string) => zh,
}));
vi.mock('@/lib/auth-store', () => ({
  getSessionToken: () => 'session-' + mocks.user, getAuthUser: () => ({ uid: mocks.user }),
}));
vi.mock('next/navigation', () => ({ useParams: () => ({ orgSlug: 'demo', assignmentId: 'practice' }) }));
vi.mock('@/hooks/useT', () => ({ useT: () => mocks.t }));
vi.mock('@/hooks/useCopy', () => ({ useCopy: () => ({ copy: mocks.copy, reset: vi.fn() }) }));
vi.mock('@/i18n/tr', () => ({ tr: ({ zh }: { zh: string }) => zh, useLang: () => 'zh' }));
vi.mock('@/components/teaching/TrainingDailyBoard', () => ({ default: () => null }));
vi.mock('@/components/LiquidGlassChips', () => ({
  default: ({ items, onChange }: { items: { label: string; value: string }[]; onChange: (key: string) => void }) =>
    items.map(item => h('button', { key: item.value, type: 'button', onClick: () => onChange(item.value) }, item.label)),
}));
vi.mock('@/components/AppLink', () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock('@/app/[lang]/org/_components/OrgWorkspace', () => ({
  default: ({ children }: { children: (org: object) => ReactNode }) => children({ role: mocks.role, status: 'active' }),
  OrgSectionTitle: ({ children }: { children: ReactNode }) => h('h1', {}, children),
}));
vi.mock('@/lib/teaching-saas-api', () => {
  const empty = async () => ({ items: [], page: 1, pageSize: 25, total: 0 });
  return {
    TeachingApiError: class extends Error {},
    listTeachingTrainingAssignments: empty, listTeachingTrainingTemplates: empty,
    createTeachingTrainingAssignment: mocks.assign, listTeachingStudents: mocks.students, listTeachingGroups: mocks.groups,
    getTeachingTrainingAssignment: async () => ({
      draftRevision: mocks.revision,
      assignment: { id: 'practice', title: 'Original', status: 'draft', startsAt: '2026-12-20T00:00:00Z', endsAt: mocks.deadline,
        expectedCount: 5, scheduleKind: 'daily', templateVersionId: 'v', instructions: 'Use the timer' },
      templateVersion: { id: 'v', title: 'Practice', versionNumber: 1, source: 'timer', toolConfig: { schemaVersion: 1 } },
      goals: [],
    }),
    listTeachingTrainingAssignmentTargets: async () => ({
      items: [{ id: 'target', targetKind: 'student', studentId: 's', sourceGroupId: null, studentDisplayNameSnapshot: 'Student' }],
      page: 1, total: 1, pageSize: 25,
    }),
    publishTeachingTrainingAssignment: mocks.publish,
    reviseTeachingTrainingAssignment: mocks.revise,
    createTeachingTrainingTemplate: mocks.template, createTeachingTrainingTemplateVersion: mocks.version,
  };
});

const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
const click = async (label: string) => act(async () => {
  [...document.querySelectorAll('button')].find(button => button.textContent === label)!.click();
});
async function start(role: string) {
  mocks.role = role;
  await act(async () => root.render(h(NuqsTestingAdapter, {
    children: h(PlatformNavigationContext, { value: true }, h(Training)),
  })));
  await click('布置作业');
}
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  mocks.user = 1; mocks.revision = 'target'; mocks.deadline = null;
  mocks.groups.mockResolvedValue({ items: [], total: 0 });
  mocks.students.mockResolvedValue({items: [{id: 's', status: 'active', displayName: 'Learner'}], total: 1});
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it('lets a teacher without templates copy instructions without creating anything', async () => {
  await start('teacher');
  await click('线下练习');
  await click('复制练习要求');
  expect(mocks.copy).toHaveBeenCalledWith(expect.stringContaining('计时器'));
  expect(mocks.template).not.toHaveBeenCalled();
  expect(mocks.version).not.toHaveBeenCalled();
  expect(mocks.assign).not.toHaveBeenCalled();
  expect(mocks.publish).not.toHaveBeenCalled();
});

it('allows a teacher to publish smart cube work without a template or template permissions', async () => {
  mocks.assign.mockResolvedValueOnce({ draftRevision: 'target', assignment: { id: 'work', status: 'draft' } });
  mocks.publish.mockResolvedValueOnce({ assignment: { id: 'work', status: 'published' } });
  await start('teacher');
  await chooseLearner();
  await click('发布作业');
  expect(mocks.assign).toHaveBeenCalledWith('demo', expect.objectContaining({
    studentIds: ['s'], groupIds: [], presetSource: 'timer', expectedCount: 5, scheduleKind: 'once',
    smartCubeTask: { eventId: '333', targetCount: 5, maxMs: null },
  }), expect.any(String));
  expect(mocks.publish).toHaveBeenCalledWith('demo', 'work', expect.any(String), 'target');
  expect(mocks.template).not.toHaveBeenCalled();
  expect(mocks.version).not.toHaveBeenCalled();
});

it('does not write when choosing recipients, switching modes or copying as an administrator', async () => {
  await start('owner');
  await chooseLearner();
  await click('线下练习');
  await click('复制练习要求');
  expect(mocks.copy).toHaveBeenCalledOnce();
  expect(mocks.copy.mock.calls[0][0]).not.toContain('Learner');
  await click('在线布置作业');
  expect(document.querySelector('[role=dialog]')?.textContent).toContain('Learner');
  expect(mocks.template).not.toHaveBeenCalled();
  expect(mocks.version).not.toHaveBeenCalled();
  expect(mocks.assign).not.toHaveBeenCalled();
  expect(mocks.publish).not.toHaveBeenCalled();
});

it('validates TPS inline and retries only the unconfirmed item of a multi-task assignment', async () => {
  mocks.assign.mockResolvedValueOnce({ draftRevision: 'r1', assignment: { id: 'a' } })
    .mockResolvedValueOnce({ draftRevision: 'r2', assignment: { id: 'b' } });
  mocks.publish.mockResolvedValueOnce({ assignment: { id: 'a', status: 'published' } })
    .mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce({ assignment: { id: 'b', status: 'published' } });
  await start('owner');
  await chooseLearner();
  const set = async (name: string, value: string) => act(async () => {
    const field = document.querySelector<HTMLInputElement>(`[data-field=${name}]`)!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await set('minTps', '4');
  await set('maxTps', '3');
  expect(document.querySelector('[role=alert]')?.textContent).toContain('平均转速下限不能高于上限');
  await set('maxTps', '6');
  await set('maxSeconds', '20');
  await set('maxGapSeconds', '1');
  await click('添加作业');
  await set('targetCount', '10');
  await click('发布 2 项作业');
  expect(mocks.assign).toHaveBeenCalledTimes(2);
  expect(mocks.assign.mock.calls[0][1].smartCubeTask).toMatchObject({ minTps: 4, maxTps: 6, maxMs: 20000, maxGapMs: 1000, targetCount: 10 });
  expect(mocks.assign.mock.calls[1][1].smartCubeTask.targetCount).toBe(5);
  expect(mocks.assign.mock.calls[0][1].title).toContain('4 TPS');
  expect(mocks.assign.mock.calls[0][1].title).toContain('10 把');
  await click('重试发布');
  expect(mocks.assign).toHaveBeenCalledTimes(2);
  expect(mocks.publish.mock.calls.map(call => call[1])).toEqual(['a', 'b', 'b']);
  expect(mocks.publish.mock.calls[1]).toEqual(mocks.publish.mock.calls[2]);
  expect(mocks.template).not.toHaveBeenCalled();
});

it('opens at the inclusive start and disables the training link at the exclusive end', async () => {
  vi.useFakeTimers();
  const assignment = { status: 'published' as const, startsAt: '2026-12-20T09:00:00Z', endsAt: '2026-12-20T09:01:00Z' };
  const start = Date.parse(assignment.startsAt);
  vi.setSystemTime(start - 1000);
  await act(async () => root.render(h(TrainingWindow, { assignment, children: h('a', {}, 'start') })));
  expect(host.querySelector('a')).toBeNull();
  await act(async () => { vi.advanceTimersByTime(1000); });
  expect(host.querySelector('a')).not.toBeNull();
  await act(async () => { vi.advanceTimersByTime(60000); });
  expect(host.querySelector('a')).toBeNull();
  expect(trainingAvailability({ ...assignment, status: 'closed' }, start)).toBe('closed');
});

it('prevents publishing a stale draft after an edit and after a failed save', async () => {
  mocks.role = 'teacher';
  mocks.revise.mockRejectedValue(new Error('offline'));
  await act(async () => root.render(h(NuqsTestingAdapter, { children: h(Assignment) })));
  const publish = [...host.querySelectorAll('button')].find(button => button.textContent === '发布任务')!;
  expect(publish.disabled).toBe(false);
  const title = host.querySelector<HTMLInputElement>('[name="title"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(title, 'New title');
    title.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(publish.disabled).toBe(true);
  await click('保存草稿');
  expect(mocks.revise).toHaveBeenCalledWith('demo', 'practice', expect.objectContaining({ title: 'New title', studentIds: ['s'] }), expect.any(String), 'target');
  expect(publish.disabled).toBe(true);
  expect(mocks.publish).not.toHaveBeenCalled();
});

async function chooseLearner() {
  await act(async () => {
    const input = document.querySelector<HTMLSelectElement>('[name="studentIds"]')!;
    input.value = 's';
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

it('resumes at publication after a timeout without recreating the task or template', async () => {
  mocks.template.mockResolvedValue({ id: 'saved' });
  mocks.version.mockResolvedValue({ id: 'v' });
  mocks.assign.mockResolvedValue({ draftRevision: 'target', assignment: { id: 'd', title: 'Test', status: 'draft' } });
  mocks.publish.mockRejectedValueOnce(new Error('timeout')).mockResolvedValue({ assignment: { id: 'd', status: 'published' } });
  await start('owner');
  await chooseLearner();
  await click('发布作业');
  await click('重试发布');
  expect(mocks.assign).toHaveBeenCalledTimes(1);
  expect(mocks.template).not.toHaveBeenCalled();
  expect(mocks.version).not.toHaveBeenCalled();
  expect(mocks.publish).toHaveBeenCalledTimes(2);
  expect(mocks.publish).toHaveBeenCalledWith('demo', 'd', expect.any(String), 'target');
  expect(mocks.publish.mock.calls[1]).toEqual(mocks.publish.mock.calls[0]);
  expect(document.querySelector('[role=dialog]')).toBeNull();
});

it('stops publication after switching accounts during assignment creation', async () => {
  mocks.template.mockResolvedValue({ id: 'saved' });
  mocks.version.mockResolvedValue({ id: 'v' });
  mocks.assign.mockResolvedValue({ draftRevision: 'target', assignment: { id: 'd' } });
  let resolve!: (value: unknown) => void;
  mocks.assign.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  await start('owner');
  await chooseLearner();
  await click('发布作业');
  mocks.user++;
  await act(async () => resolve({ draftRevision: 'target', assignment: { id: 'd' } }));
  expect(mocks.publish).not.toHaveBeenCalled();
});

it('does not combine a draft with recipients fetched after a concurrent save', async () => {
  mocks.revision = 'other';
  await act(async () => root.render(h(NuqsTestingAdapter, { children: h(Assignment) })));
  expect(host.textContent).toContain('草稿或名单已变化');
  expect(host.textContent).not.toContain('发布任务');
});

it('rejects an expired draft and requires the teacher to edit it before first publication', async () => {
  mocks.deadline = '2020-01-02T00:00:00Z';
  await act(async () => root.render(h(NuqsTestingAdapter, { children: h(Assignment) })));
  await click('发布任务');
  expect(host.textContent).toContain('截止时间已过');
  expect(mocks.publish).not.toHaveBeenCalled();
});

it('disambiguates students with matching names before publishing', async () => {
  mocks.students.mockResolvedValue({ items: [
    { id: 'a123456', status: 'active', displayName: 'Liu', externalRef: 'A42' },
    { id: 'b654321', status: 'active', displayName: 'Liu', externalRef: null },
  ], total: 2 });
  await start('owner');
  const roster = document.querySelector('[name=studentIds]')!;
  expect(roster.textContent).toContain('Liu (A42)');
  expect(roster.textContent).toContain('Liu (654321)');
});

it('disambiguates same-name groups on different campuses with the group code or ID', async () => {
  mocks.groups.mockResolvedValue({ items: [
    { id: 'g123456', status: 'active', name: 'Weekend', code: 'East', campusId: 'east' },
    { id: 'g654321', status: 'active', name: 'Weekend', code: null, campusId: 'west' },
  ], total: 2 });
  await start('owner');
  const roster = document.querySelector('[name=groupIds]')!;
  expect(roster.textContent).toContain('Weekend (East)');
  expect(roster.textContent).toContain('Weekend (654321)');
});
