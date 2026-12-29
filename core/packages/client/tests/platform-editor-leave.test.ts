// @vitest-environment jsdom
import { act, createElement as h, StrictMode, type MouseEvent, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PlatformEditorRoute, useEditorChanges, useEditorLeave } from '@/components/platform/PlatformEditorLeave';
import { DomainForm } from '@/components/platform/PlatformForm';
import { PlatformInstructorLessonCreate } from '@/components/platform/PlatformInstructorLessonCreate';
import { InstructorCourseCreateDialog } from '@/components/platform/PlatformInstructorCourseCreate';
import { PlatformLessonCoverEditor } from '@/components/platform/PlatformLessonCoverEditor';
import { PlatformCourseContentManager } from '@/components/platform/PlatformCourseManager';
import { PlatformRouteView } from '@/components/platform/PlatformRouteView';
import { matchPlatformRoute } from '@/lib/platform-routes';
import { PlatformPermissionError } from '@/lib/platform-gateway';

const mocks = vi.hoisted(() => ({ uid: 7, replace: vi.fn(), local: true, readCover: vi.fn(), uploadCover: vi.fn(),
  readCourse: vi.fn(), readQuizzes: vi.fn(), execute: vi.fn(), session: vi.fn(), t: (zh: string) => zh }));
vi.mock('@/lib/session-fetch', async original => ({ ...await original<object>(), sessionFetch: mocks.session }));
vi.mock('@/hooks/useDocumentTitle', () => ({ useDocumentTitle: vi.fn() }));
vi.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => false }));
vi.mock('@/lib/platform-gateway', async original => ({ ...await original<object>(),
  loadPlatformManagedLessonMedia: mocks.readCover, uploadPlatformLessonCover: mocks.uploadCover,
  loadPlatformResource: mocks.readCourse, loadPlatformManagedQuizzes: mocks.readQuizzes, executePlatformAction: mocks.execute,
}));
vi.mock('nuqs', async original => ({ ...await original<object>(), useQueryState: () => [null, vi.fn()],
  useQueryStates: (parsers: Record<string, { defaultValue?: unknown }>) =>
    [Object.fromEntries(Object.entries(parsers).map(([key, parser]) => [key, parser.defaultValue ?? null])), vi.fn()],
}));
vi.mock('@/components/PageBackLink', () => ({ default: () => null }));
vi.mock('@/components/platform/PlatformLessonPreview', () => ({ PlatformLessonPreview: () => null }));
vi.mock('@/components/platform/PlatformDomainActions', async () => {
  const { PlatformInstructorLessonEditPage } = await import('@/components/platform/PlatformCourseManager');
  return { PlatformDomainActions: PlatformInstructorLessonEditPage };
});
vi.mock('@/components/SortableList', () => ({
  default: ({ items, onReorder }: { items: unknown[]; onReorder: (next: unknown[], moved: unknown) => void }) =>
    h('button', { onClick: () => onReorder([...items].reverse(), items[1]) }, '排序'),
  replaceSortableItems: (_items: unknown[], sorted: unknown[]) => sorted,
}));
vi.mock('@/hooks/useT', () => ({ useT: () => mocks.t }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh', tr: (copy: { zh: string }) => copy.zh }));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ replace: mocks.replace }) }));
vi.mock('@/lib/auth-store', () => ({ useAuthUser: () => ({ uid: mocks.uid }), useIsAdmin: () => false, nextQuery: () => '',
  useOwnerKey: () => 'u' + mocks.uid, getOwnerKey: () => 'u' + mocks.uid, getSessionToken: () => '', getWcaToken: () => '' }));
vi.mock('@/lib/safe-storage', () => ({
  persistItem: (key: string, value: string) => {
    if (!mocks.local) return false;
    localStorage.setItem(key, value);
    return true;
  },
}));
vi.mock('@/components/platform/PlatformStructuredField', () => ({
  PlatformStructuredField: ({ courseCopy }: { courseCopy?: { title: ReactNode } }) => courseCopy?.title,
}));
vi.mock('@/components/LiquidGlassChips', () => ({ default: () => null }));
vi.mock('next/dynamic', () => ({ default: () => () => null }));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
HTMLDialogElement.prototype.close ??= function () { this.open = false; };
let host: HTMLDivElement, root: Root;
const saved = vi.fn();
const navigate = vi.fn();
const lessonRoute = matchPlatformRoute(['instructor', 'courses', 'a', 'lessons', 'b', 'edit'])!.definition;
const courseRoute = matchPlatformRoute(['instructor', 'courses', 'a'])!.definition;
const newLessonRoute = matchPlatformRoute(['instructor', 'courses', 'a', 'lessons', 'new'])!.definition;
const title = { zh: '标题', en: 'Title' };
const key = 'cuberoot:platform:lesson-create:v1:7:a';
const initialLesson = JSON.stringify({ slug: 'test', titleZh: '草稿', titleEn: '', mode: 'text', bodyZh: '', bodyEn: '' });
beforeEach(() => {
  mocks.uid = 7;
  mocks.local = true;
  mocks.replace.mockReset();
  mocks.readCover.mockReset().mockResolvedValue({});
  mocks.uploadCover.mockReset().mockResolvedValue({});
  mocks.execute.mockReset().mockResolvedValue({ lesson: { id: 'b' } });
  mocks.session.mockReset();
  mocks.readCourse.mockReset();
  mocks.readQuizzes.mockReset();
  saved.mockReset().mockResolvedValue({ lesson: { id: 'b' } });
  navigate.mockReset();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function editor(action: 'save-instructor-course' | 'save-course-lesson' | 'save-course-quiz', id: string, busy: string | null = null) {
  return h(DomainForm, {
    key: id,
    definition: action === 'save-instructor-course' ? courseRoute : lessonRoute,
    resourceId: 'a', entity: { id, title: '原文', status: 'published', data: { titleZh: '原文' } }, busy, runAction: saved,
    spec: { action, title, fields: [{ key: 'titleZh', label: title, required: true }],
      payloadBase: action === 'save-course-quiz' ? { quizId: id, lessonId: 'b' } : undefined },
  });
}

function Tab() {
  const leave = useEditorLeave();
  return h('button', { type: 'button', onClick: () => leave(navigate) }, '课时目录');
}
function Upload({ busy }: { busy: boolean }) {
  useEditorChanges({ busy });
  return null;
}
const render = (...children: ReactNode[]) => act(async () => root.render(h(StrictMode, null,
  h(PlatformEditorRoute, { key: mocks.uid }, h('a', {
    href: '/platform/instructor/courses', onClick: (event: MouseEvent) => { event.preventDefault(); navigate(); },
  }, '返回'), h(Tab), ...children))));
const go = () => act(async () => host.querySelector('a')!.click());
const modal = () => document.querySelector<HTMLElement>('.platform-editor-leave');
const choose = (label: string) => act(async () => {
  [...document.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === label)!.click();
});
const type = (value: string, i = 0) => act(async () => {
  const input = host.querySelectorAll<HTMLInputElement>('input[type=text],input[name=titleZh],.platform-create-title input')[i];
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
const warn = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

it('lets clean and reverted forms leave, and preserves changes on Escape or continue', async () => {
  await render(editor('save-instructor-course', 'a'));
  await go();
  expect(navigate).toHaveBeenCalledTimes(1);
  expect(warn()).toBe(false);
  await type('新标题');
  expect(warn()).toBe(true);
  await go();
  expect(modal()?.textContent).toContain('保存并离开');
  await act(async () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
  expect(modal()).toBeNull();
  await choose('课时目录');
  await choose('继续编辑');
  expect(host.querySelector('input')?.value).toBe('新标题');
  expect(navigate).toHaveBeenCalledTimes(1);
  await type('原文');
  await go();
  expect(navigate).toHaveBeenCalledTimes(2);
  expect(saved).not.toHaveBeenCalled();
  expect(warn()).toBe(false);
});

it.each(['save-instructor-course', 'save-course-lesson', 'save-course-quiz'] as const)(
  'only writes a draft on explicit save and replays the destination once for %s', async action => {
    await render(editor(action, 'id'));
    await type('新标题');
    await go();
    expect(saved).not.toHaveBeenCalled();
    await choose('保存并离开');
    expect(saved).toHaveBeenCalledExactlyOnceWith(action, 'a', expect.objectContaining({
      titleZh: '新标题', status: action === 'save-course-lesson' ? 'working_draft' : 'draft',
    }));
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(warn()).toBe(false);
  });

it('retains both lesson and quiz changes on failure and retries only the unsaved form', async () => {
  saved.mockResolvedValueOnce({ lesson: { id: 'b' } }).mockResolvedValueOnce(undefined);
  await render(editor('save-course-lesson', 'b'), editor('save-course-quiz', 'q'));
  await type('课时一');
  await type('测验一', 1);
  await go();
  await choose('保存并离开');
  expect(navigate).not.toHaveBeenCalled();
  expect(modal()?.querySelector('[role=alert]')).not.toBeNull();
  expect(saved.mock.calls.map(([action]) => action)).toEqual(['save-course-lesson', 'save-course-quiz']);
  await choose('保存并离开');
  expect(saved.mock.calls.map(([action]) => action)).toEqual(['save-course-lesson', 'save-course-quiz', 'save-course-quiz']);
  expect(navigate).toHaveBeenCalledTimes(1);
});

it('blocks navigation while uploading or submitting and never submits on discard', async () => {
  await render(h(Upload, { busy: true }), editor('save-course-lesson', 'b'));
  await type('课时二');
  await go();
  expect(modal()?.textContent).toContain('操作尚未完成');
  expect(modal()?.textContent).not.toMatch(/放弃修改|保存并离开/);
  await choose('继续编辑');
  await render(h(Upload, { busy: false }), editor('save-course-lesson', 'b', 'save-course-lesson:a'));
  await go();
  expect(modal()?.textContent).toContain('操作尚未完成');
  await choose('继续编辑');
  await render(h(Upload, { busy: false }), editor('save-course-lesson', 'b'));
  await choose('课时目录');
  await choose('放弃修改');
  expect(saved).not.toHaveBeenCalled();
  expect(navigate).toHaveBeenCalledTimes(1);
});

it('blocks invalid fields and cancels a pending leave after an account change', async () => {
  await render(editor('save-course-lesson', 'b'));
  await type('');
  await go();
  await choose('保存并离开');
  expect(saved).not.toHaveBeenCalled();
  await choose('继续编辑');
  await type('课时二');
  const deferred = Promise.withResolvers<object>();
  saved.mockReturnValueOnce(deferred.promise);
  await go();
  await choose('保存并离开');
  mocks.uid = 8;
  await render(editor('save-course-lesson', 'b'));
  await act(async () => deferred.resolve({ lesson: { id: 'b' } }));
  expect(modal()).toBeNull();
  expect(host.querySelector('input')?.value).toBe('原文');
  expect(navigate).not.toHaveBeenCalled();
});

it('saves a newly created lesson as a draft without an extra redirect or publication', async () => {
  localStorage.setItem(key, initialLesson);
  await render(h(PlatformInstructorLessonCreate, { definition: newLessonRoute, params: { id: 'a' }, busy: null, runAction: saved }));
  await type('课时二');
  await go();
  await choose('保存并离开');
  expect(saved).toHaveBeenCalledExactlyOnceWith('save-course-lesson', 'a', expect.objectContaining({ titleZh: '课时二', status: 'draft' }));
  expect(localStorage.getItem(key)).toBeNull();
  expect(navigate).toHaveBeenCalledTimes(1);
  expect(mocks.replace).not.toHaveBeenCalled();
});

it('preserves a restored local draft on discard', async () => {
  localStorage.setItem(key, initialLesson);
  await render(h(PlatformInstructorLessonCreate, { definition: newLessonRoute, params: { id: 'a' }, busy: null, runAction: saved }));
  await type('临时修改');
  await go();
  await choose('放弃修改');
  expect(localStorage.getItem(key)).toBe(initialLesson);
  expect(navigate).toHaveBeenCalledTimes(1);
  expect(saved).not.toHaveBeenCalled();
});

it('keeps language switches and same-page links local and treats fully reverted lessons as clean', async () => {
  localStorage.setItem(key, initialLesson);
  const soft = vi.fn((event: MouseEvent) => event.preventDefault());
  await render(h(PlatformInstructorLessonCreate, { definition: newLessonRoute, params: { id: 'a' }, busy: null, runAction: saved }),
    h('a', { href: '/platform?lang=en', className: 'platform-editor-language', onClick: soft }, '切换语言'),
    h('a', { href: '#lesson', onClick: soft }, '目录'),
    h('a', { href: location.href + '#lesson', onClick: soft }, '章节'));
  await type('正在撰写');
  const before = localStorage.getItem(key);
  await act(async () => { [...host.querySelectorAll('a')].slice(1).forEach(link => link.click()); });
  expect(soft).toHaveBeenCalledTimes(3);
  expect(localStorage.getItem(key)).toBe(before);
  expect(modal()).toBeNull();
  expect(saved).not.toHaveBeenCalled();
  expect(warn()).toBe(true);
  await type('草稿');
  expect(warn()).toBe(false);
  expect(localStorage.getItem(key)).toBe(initialLesson);
  await go();
  expect(navigate).toHaveBeenCalledTimes(1);
});

it('leaves a newer draft from another tab alone on lesson save or discard', async () => {
  const request = Promise.withResolvers<object>();
  saved.mockReturnValueOnce(request.promise);
  localStorage.setItem(key, initialLesson);
  await render(h(PlatformInstructorLessonCreate, { definition: newLessonRoute, params: { id: 'a' }, busy: null, runAction: saved }));
  await type('当前标签');
  await go();
  await choose('保存并离开');
  expect(saved).toHaveBeenCalledOnce();
  localStorage.setItem(key, '其他标签');
  await act(async () => request.resolve({ lesson: { id: 'b' } }));
  expect(localStorage.getItem(key)).toBe('其他标签');
  expect(navigate).toHaveBeenCalledOnce();
});

it('does not overwrite a newer draft on a device-only save or discard', async () => {
  await render(h(PlatformInstructorLessonCreate, { definition: newLessonRoute, params: { id: 'a' }, busy: null, runAction: saved }));
  await type('未上传视频');
  await go();
  localStorage.setItem(key, '其他标签');
  await choose('保存并离开');
  expect(navigate).not.toHaveBeenCalled();
  expect(saved).not.toHaveBeenCalled();
  expect(localStorage.getItem(key)).toBe('其他标签');
  await choose('放弃修改');
  expect(localStorage.getItem(key)).toBe('其他标签');
  expect(navigate).toHaveBeenCalledOnce();
});

it('preserves the course from another tab after the server responds', async () => {
  const request = Promise.withResolvers<object>();
  saved.mockReturnValueOnce(request.promise);
  await act(async () => root.render(h(InstructorCourseCreateDialog, { definition: courseRoute, draftKey: 'new-course',
    busy: null, runAction: saved, onClose: vi.fn(), onCreated: navigate })));
  await type('新课程');
  await choose('创建课程草稿');
  expect(saved).toHaveBeenCalledOnce();
  localStorage.setItem('new-course', '其他标签');
  await act(async () => request.resolve({ course: { id: 'a' } }));
  expect(navigate).toHaveBeenCalledOnce();
  expect(localStorage.getItem('new-course')).toBe('其他标签');
});

it('keeps failed device saves inside the create dialog and never publishes from it', async () => {
  mocks.local = false;
  await act(async () => root.render(h(InstructorCourseCreateDialog, { definition: courseRoute, draftKey: 'new-course',
    busy: null, runAction: saved, onClose: navigate, onCreated: vi.fn() })));
  await type('新课程');
  await act(async () => host.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true })));
  expect(host.querySelector('dialog .platform-editor-leave')).not.toBeNull();
  await choose('保存并离开');
  expect(navigate).not.toHaveBeenCalled();
  mocks.local = true;
  await choose('保存并离开');
  expect(saved).not.toHaveBeenCalled();
  expect(JSON.parse(localStorage.getItem('new-course')!).values.titleZh).toBe('新课程');
  expect(navigate).toHaveBeenCalledTimes(1);
});

it('guards only cancelable same-document history travel and permits one asynchronous replay', async () => {
  const replay = Promise.withResolvers<void>();
  const historyApi = Object.assign(new EventTarget(), { traverseTo: vi.fn(() => ({ finished: replay.promise })) });
  vi.stubGlobal('navigation', historyApi);
  const request = (sameDocument: boolean) => historyApi.dispatchEvent(Object.assign(
    new Event('navigate', { cancelable: true }), { navigationType: 'traverse', destination: { sameDocument, key: 'course-list' } },
  ));
  await render(editor('save-instructor-course', 'a'));
  await type('修改标题');
  expect(request(false)).toBe(true);
  await act(async () => { expect(request(true)).toBe(false); });
  await choose('继续编辑');
  expect(historyApi.traverseTo).not.toHaveBeenCalled();
  await act(async () => { expect(request(true)).toBe(false); });
  await choose('放弃修改');
  expect(historyApi.traverseTo).toHaveBeenCalledExactlyOnceWith('course-list');
  await act(async () => {
    await Promise.resolve();
    expect(request(true)).toBe(true);
    expect(request(true)).toBe(false);
    replay.resolve();
  });
  expect(modal()).not.toBeNull();
  await choose('放弃修改');
  await act(async () => { expect(request(true)).toBe(false); });
  expect(saved).not.toHaveBeenCalled();
  await act(async () => root.render(null));
  expect(request(true)).toBe(true);
  expect(warn()).toBe(false);
});

it('gives the top native course dialog priority over the underlying editor on Back', async () => {
  const historyApi = Object.assign(new EventTarget(), { traverseTo: vi.fn() });
  vi.stubGlobal('navigation', historyApi);
  mocks.local = false;
  await render(editor('save-course-lesson', 'b'), h(InstructorCourseCreateDialog, { definition: courseRoute,
    draftKey: 'new-course', busy: null, runAction: saved, onClose: navigate, onCreated: vi.fn() }));
  await type('课时改动');
  await type('建课改动', 1);
  await act(async () => {
    historyApi.dispatchEvent(Object.assign(new Event('navigate', { cancelable: true }),
      { navigationType: 'traverse', destination: { sameDocument: true, key: 'courses' } }));
  });
  expect(document.querySelectorAll('.platform-editor-leave')).toHaveLength(1);
  expect(host.querySelector('dialog .platform-editor-leave')).not.toBeNull();
  await choose('继续编辑');
  expect(host.querySelector('dialog')?.open).toBe(true);
  expect(host.querySelector('dialog input')?.getAttribute('value')).toBe('建课改动');
  expect(host.querySelector('input')?.value).toBe('课时改动');
  expect(navigate).not.toHaveBeenCalled();
  expect(saved).not.toHaveBeenCalled();
});

const openCover = () => act(async () => {
  const details = host.querySelector<HTMLDetailsElement>('.platform-video-cover-editor')!;
  details.open = true;
  details.dispatchEvent(new Event('toggle'));
});

it.each(['account', 'course', 'lesson', 'unmount'])('locks during frame encoding and ignores stale callbacks after %s changes', async change => {
  const video = document.createElement('video');
  Object.defineProperties(video, { readyState: { value: 4 }, videoWidth: { value: 640 }, videoHeight: { value: 360 } });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(vi.fn().mockReturnValue({ drawImage: vi.fn() }));
  let encode!: BlobCallback;
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => { encode = callback; });
  const cover = (courseId: string, lessonId: string) => h(PlatformLessonCoverEditor,
    { scope: 'instructor', courseId, lessonId, currentVideo: true, videoElement: video, onCoverUpdated: navigate });
  await render(cover('a', 'b'));
  await openCover();
  await choose('使用当前画面');
  expect(warn()).toBe(true);
  await go();
  expect(modal()?.textContent).toContain('操作尚未完成');
  await choose('继续编辑');
  if (change === 'account') mocks.uid = 8; // The session can change before React rerenders.
  else if (change === 'unmount') await render(null);
  else await render(cover(change === 'course' ? 'new' : 'a', change === 'lesson' ? 'new' : 'b'));
  await act(async () => encode(new Blob(['frame'], { type: 'image/jpeg' })));
  expect(mocks.uploadCover).not.toHaveBeenCalled();
  expect(navigate).not.toHaveBeenCalled();
});

it('does not refresh the old lesson under another account after uploading a cover', async () => {
  const request = Promise.withResolvers<object>();
  mocks.uploadCover.mockReturnValueOnce(request.promise);
  await render(h(PlatformLessonCoverEditor, { scope: 'instructor', courseId: 'a', lessonId: 'b', onCoverUpdated: navigate }));
  await openCover();
  expect(mocks.readCover).toHaveBeenCalledOnce();
  const input = host.querySelector('input[type=file]')!;
  Object.defineProperty(input, 'files', { value: [new File(['frame'], 'image.jpg', { type: 'image/jpeg' })] });
  await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
  expect(mocks.uploadCover).toHaveBeenCalledOnce();
  expect(warn()).toBe(true);
  mocks.uid = 8;
  await act(async () => request.resolve({ lesson: { id: 'b' } }));
  expect(mocks.readCover).toHaveBeenCalledOnce();
  expect(navigate).not.toHaveBeenCalled();
});

const course = { id: 'a', title: '讲师课程', data: { lessons: [
  { id: 'b', titleZh: '第一课', status: 'draft', accessScope: 'entitled' },
  { id: 'c', titleZh: '第二课', status: 'draft', accessScope: 'entitled' },
] } };
it('guards pending reorders even when there is no active form', async () => {
  const request = Promise.withResolvers<object>();
  saved.mockReturnValueOnce(request.promise);
  await render(h(PlatformCourseContentManager, { entity: course, definition: courseRoute, params: { id: 'a' }, busy: null, runAction: saved }));
  await choose('排序');
  expect(saved).toHaveBeenCalledOnce();
  await go();
  expect(modal()?.textContent).toContain('操作尚未完成');
  await choose('继续编辑');
  await act(async () => request.resolve({ lesson: { id: 'c' } }));
  expect(warn()).toBe(false);
});

async function openLesson() {
  mocks.readCourse.mockResolvedValue({ items: [course] });
  mocks.readQuizzes.mockResolvedValue({ items: ['q', 'r'].map(id =>
    ({ id, title: id, status: 'draft', data: { titleZh: id, questions: [] } })) });
  await act(async () => root.render(h(PlatformRouteView, { definition: lessonRoute, params: { id: 'a', lessonId: 'b' } })));
}

it.each([404, 503])('keeps HTTP status %i alongside custom course and quiz error messages', async status => {
  const gateway = await vi.importActual<typeof import('@/lib/platform-gateway')>('@/lib/platform-gateway');
  mocks.session.mockImplementation(async () => Response.json({ error: { message: '读取失败' } }, { status }));
  const error = { message: '读取失败', status };
  await expect(gateway.loadPlatformResource('instructor-courses', { params: { id: 'a' } })).rejects.toMatchObject(error);
  await expect(gateway.loadPlatformManagedQuizzes({ scope: 'instructor', courseId: 'a', lessonId: 'b' })).rejects.toMatchObject(error);
});

const submit = (index: number) => act(async () => {
  host.querySelectorAll('form')[index].dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
});
it('explains a lesson slug or order conflict without discarding edits', async () => {
  await openLesson();
  await type('课时临时修改');
  const gateway = await vi.importActual<typeof import('@/lib/platform-gateway')>('@/lib/platform-gateway');
  mocks.execute.mockImplementationOnce(gateway.executePlatformAction);
  mocks.session.mockResolvedValueOnce(Response.json({
    error: { code: 'CONFLICT', message: 'Lesson slug or order conflicts with an existing lesson' },
  }, { status: 409 }));
  await submit(0);
  expect(host.textContent).toContain('课时别名或排序已被占用');
  expect(host.querySelector<HTMLInputElement>('form input')?.value).toBe('课时临时修改');
  expect(warn()).toBe(true);
});

it('preserves sibling edits during a failed course refresh and retry, but drops them on a missing resource', async () => {
  await openLesson();
  await type('课时临时修改');
  await type('测验临时修改', 1);
  const quiz = host.querySelector<HTMLInputElement>('#quiz-q input')!;
  mocks.readCourse.mockRejectedValueOnce(new TypeError('Failed to fetch'));
  await submit(0);
  expect(mocks.execute).toHaveBeenCalledOnce();
  expect(host.querySelector('#quiz-q input')).toBe(quiz);
  expect(quiz.value).toBe('测验临时修改');
  await choose('重试');
  expect(host.querySelector('#quiz-q input')).toBe(quiz);
  expect(quiz.value).toBe('测验临时修改');
  mocks.readCourse.mockRejectedValueOnce(Object.assign(new Error('Course not found'), { status: 404 }));
  await type('课时重新保存');
  await submit(0);
  expect(host.querySelector('form')).toBeNull();
  expect(warn()).toBe(false);
});

it('retains other quizzes after a 503, retries in place and removes them after permission is revoked', async () => {
  await openLesson();
  await type('第一测验', 1);
  await type('未保存的第二测验', 2);
  const other = host.querySelector<HTMLInputElement>('#quiz-r input')!;
  mocks.readQuizzes.mockRejectedValueOnce(Object.assign(new Error('Maintenance'), { status: 503 }));
  await submit(1);
  expect(mocks.execute).toHaveBeenCalledOnce();
  expect(host.querySelector('#quiz-r input')).toBe(other);
  expect(other.value).toBe('未保存的第二测验');
  await choose('重试');
  expect(host.querySelector('#quiz-r input')).toBe(other);
  expect(other.value).toBe('未保存的第二测验');
  mocks.readQuizzes.mockRejectedValueOnce(new PlatformPermissionError(403));
  await type('再次修改第一测验', 1);
  await submit(1);
  expect(host.querySelector('#quiz-r')).toBeNull();
  expect(host.textContent).not.toContain('新建测验');
});

it('serializes manual lesson and quiz submissions, keeping unsaved fields until sign-out', async () => {
  await openLesson();
  await type('课时修改');
  await type('测验修改', 1);
  const request = Promise.withResolvers<object>();
  mocks.execute.mockReturnValueOnce(request.promise);
  await submit(0);
  expect(host.querySelector<HTMLButtonElement>('#quiz-q button[type=submit]')?.disabled).toBe(true);
  await submit(1);
  expect(mocks.execute).toHaveBeenCalledOnce();
  expect(warn()).toBe(true);
  await act(async () => request.resolve({ lesson: { id: 'b' } }));
  expect(host.querySelector<HTMLInputElement>('#quiz-q input')?.value).toBe('测验修改');
  mocks.readCourse.mockRejectedValueOnce(new PlatformPermissionError(401));
  await submit(1);
  expect(host.querySelector('form')).toBeNull();
});

it('clears retained course data immediately when another account opens the same lesson', async () => {
  await openLesson();
  await type('私人内容', 1);
  mocks.readCourse.mockRejectedValue(new TypeError('Failed to fetch'));
  await type('课时修改');
  await submit(0);
  expect(host.querySelector<HTMLInputElement>('#quiz-q input')?.value).toBe('私人内容');
  mocks.uid = 8;
  await act(async () => root.render(h(PlatformRouteView, { definition: lessonRoute, params: { id: 'a', lessonId: 'b' } })));
  expect(host.querySelector('form')).toBeNull();
  expect(warn()).toBe(false);
});

it('finishes the pending lesson draft before saving the quiz and leaving the real editor', async () => {
  const historyApi = Object.assign(new EventTarget(), { traverseTo: vi.fn() });
  vi.stubGlobal('navigation', historyApi);
  await openLesson();
  await type('课时修改');
  await type('测验修改', 1);
  const request = Promise.withResolvers<object>();
  mocks.execute.mockReturnValueOnce(request.promise);
  await act(async () => {
    historyApi.dispatchEvent(Object.assign(new Event('navigate', { cancelable: true }),
      { navigationType: 'traverse', destination: { sameDocument: true, key: 'courses' } }));
  });
  await choose('保存并离开');
  expect(mocks.execute).toHaveBeenCalledOnce();
  expect(host.querySelector<HTMLButtonElement>('#quiz-q button[type=submit]')?.disabled).toBe(true);
  expect(historyApi.traverseTo).not.toHaveBeenCalled();
  await act(async () => {
    request.resolve({ lesson: { id: 'b' } });
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  expect(mocks.execute.mock.calls.map(([, { action, payload }]) => [action, payload.titleZh, payload.status]))
    .toEqual([['save-course-lesson', '课时修改', 'draft'], ['save-course-quiz', '测验修改', 'draft']]);
  expect(historyApi.traverseTo).toHaveBeenCalledExactlyOnceWith('courses');
});
