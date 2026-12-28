// @vitest-environment jsdom
import { act, createElement, Profiler, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, expect, it, vi } from 'vitest';
import type { PlatformEntity, PlatformRouteDefinition } from '@/lib/platform-types';
const { access, load, loadManaged, uploadCover, learningRequest, lessonData, draftPreview, uploadSession } = vi.hoisted(() => ({
  draftPreview: vi.fn(), uploadSession: vi.fn(),
  access: { admin: false, user: null as null | { id: number; uid?: number } },
  learningRequest: vi.fn(),
  lessonData: vi.fn(),
  load: vi.fn(),
  loadManaged: vi.fn(),
  uploadCover: vi.fn(),
}));
vi.mock('@/lib/drive-api', async original => ({ ...await original<object>(), createDriveUpload: uploadSession }));
vi.mock('@/lib/platform-gateway', () => ({
  loadLessonUploadPreview: draftPreview,
  loadPlatformLessonMedia: load,
  loadPlatformResource: async (resource: string, options: {params: Record<string,string>}) => ({items:[{id:options.params.lessonId,title:'Lesson',data:resource==='courses'?{lessons:[{id:'first',titleZh:'公开课时一'},{id:'second',titleZh:'公开课时二'}]}:lessonData(options.params.lessonId)}]}),
  loadPlatformManagedLessonMedia: loadManaged,
  uploadPlatformLessonCover: uploadCover,
  platformMediaBrowserUrl: (value: string) => {
    const url = new URL(value, window.location.origin);
    return url.pathname.startsWith('/v1/') ? `${url.pathname}${url.search}` : value;
  },
  PlatformPermissionError: class PlatformPermissionError extends Error {
    constructor(public readonly status: 401 | 403) {
      super(status === 401 ? 'Authentication required.' : 'Permission denied.');
      this.name = 'PlatformPermissionError';
    }
  },
}));
vi.mock('@/lib/auth-store', () => ({
  nextQuery: (next: string) => `?next=${encodeURIComponent(next)}`,
  useIsAdmin: () => access.admin,
  useAuthUser: () => access.user,
  useOwnerKey: () => access.user ? `u${access.user.id}` : '',
  getOwnerKey: () => access.user ? `u${access.user.id}` : '',
}));
vi.mock('@/lib/platform-learning', async importOriginal => ({...await importOriginal<typeof import('@/lib/platform-learning')>(), platformLearningRequest: learningRequest}));
const locale = vi.hoisted(() => ({ english: false }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string, en: string) => locale.english ? en : zh }));
vi.mock('@/components/AppLink', () => ({ default: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => createElement('a', { href, className }, children) }));
vi.mock('@/components/platform/PlatformQrLanding', () => ({ PlatformQrLanding: () => null }));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ replace: vi.fn() }) }));
import { notifyHomework } from '@/lib/platform-timer-task';
import { PlatformDomainContent } from '@/components/platform/PlatformDomainContent';
import { PlatformInstructorLessonCreate, PlatformLessonVideoUpload } from '@/components/platform/PlatformInstructorLessonCreate';
import { LessonVideoPlayer } from '@/components/video/LessonVideoPlayer';
import { PlatformPermissionError } from '@/lib/platform-gateway';

async function renderRoute(render: () => Promise<void>) {
  await act(render);
  await act(async () => { await vi.dynamicImportSettled(); });
}

beforeEach(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  access.admin = false;access.user=null;
  localStorage.removeItem('platform.lesson.playback');
  localStorage.removeItem('platform.lesson.autoplay');
  learningRequest.mockReset().mockResolvedValue({progress:{positionSeconds:45,progressBps:5000,status:'in_progress'},notes:[],attempts:[],lessons:[]});
  lessonData.mockReset().mockReturnValue({mediaId:'media',bodyZh:{text:'课时正文'},bodyEn:{markdown:''}});
  load.mockReset().mockResolvedValue({ mimeType: 'video/mp4', accessUrl: '/signed-video', expiresAt: '2099-01-01T00:00:00Z' });
  loadManaged.mockReset().mockResolvedValue({
    mediaId: 'media', mimeType: 'video/mp4', sizeBytes: 100, accessUrl: 'https://api.cuberoot.me/v1/platform/lessons/first/media?token=signed', expiresAt: '2099-01-01T00:00:00Z',
    posterUrl: '/signed-cover', posterMediaId: 'cover', posterMimeType: 'image/jpeg', posterSizeBytes: 50,
  });
  uploadCover.mockReset().mockResolvedValue({ ok: true });
  draftPreview.mockReset().mockResolvedValue({ accessUrl: '/v1/draft/preview', mimeType: 'video/mp4', expiresAt: new Date(Date.now() + 300_000).toISOString() });
  uploadSession.mockReset();
});

it('uses the saved lesson cover as the native video poster', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(LessonVideoPlayer, {
      src: '/signed-video', poster: '/signed-cover', onError: vi.fn(), onLoadedMetadata: vi.fn(),
    })));
    const video = host.querySelector('video');
    expect(video?.getAttribute('poster')).toBe('/signed-cover');
  } finally {
    await act(async () => root.unmount());
  }
});

it('shares paused playback bar dismissal and the tooltip-free play button', async () => {
  vi.useFakeTimers();
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(LessonVideoPlayer, {
      src: '/signed-video', onError: vi.fn(), onLoadedMetadata: vi.fn(),
    })));
    const player = host.querySelector('.lesson-video-player')!;
    const controls = player.querySelector<HTMLElement>('.lesson-video-controls')!;
    const play = controls.querySelector<HTMLButtonElement>('button[aria-label="播放"]')!;
    expect(controls.dataset.visible).toBe('true');
    act(() => vi.advanceTimersByTime(2700));
    expect(controls.dataset.visible).toBe('false');
    act(() => {
      player.dispatchEvent(new Event('pointermove', { bubbles: true }));
      player.dispatchEvent(new MouseEvent('pointerout', { bubbles: true, relatedTarget: play }));
      play.focus();
    });
    act(() => vi.advanceTimersByTime(2700));
    expect(controls.dataset.visible).toBe('true');
    expect(play.hasAttribute('aria-describedby')).toBe(false);
    act(() => {
      play.blur();
      play.dispatchEvent(new MouseEvent('pointerout', { bubbles: true, relatedTarget: player }));
    });
    act(() => vi.advanceTimersByTime(2700));
    expect(controls.dataset.visible).toBe('false');
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.useRealTimers();
  }
});

it('places playable neighbors between play and volume in the lesson toolbar', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  const onNext = vi.fn();
  try {
    await act(async () => root.render(createElement(LessonVideoPlayer, {
      src: '/signed-video', lessonTitle: '课程导览', onNext, onError: vi.fn(), onLoadedMetadata: vi.fn(),
    })));
    const buttons = [...host.querySelectorAll<HTMLButtonElement>('.lesson-video-left button')];
    expect(buttons.map(button => button.getAttribute('aria-label'))).toEqual(['播放', '上一个视频', '下一个视频', '静音']);
    expect(buttons[1].disabled).toBe(true);
    expect(buttons[2].disabled).toBe(false);
    expect(host.querySelector('.lesson-video-lesson-title')?.textContent).toBe('课程导览');
    await act(async () => buttons[2].click());
    expect(onNext).toHaveBeenCalledOnce();
  } finally {
    await act(async () => root.unmount());
  }
});

it('keeps the poster visible instead of seeking to the first video frame on open', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(LessonVideoPlayer, {
      src: '/signed-video', poster: '/signed-cover', startTime: 0, onError: vi.fn(), onLoadedMetadata: vi.fn(),
    })));
    const video = host.querySelector('video')!;
    let currentTime = 0;
    const setCurrentTime = vi.fn((value: number) => { currentTime = value; });
    Object.defineProperties(video, {
      duration: { configurable: true, value: 120 },
      currentTime: { configurable: true, get: () => currentTime, set: setCurrentTime },
    });
    await act(async () => video.dispatchEvent(new Event('loadedmetadata')));
    expect(setCurrentTime).not.toHaveBeenCalled();
    expect(video.getAttribute('poster')).toBe('/signed-cover');
  } finally {
    await act(async () => root.unmount());
  }
});

it('shows and saves the current-frame cover editor only for the signed-in course publisher', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  const createObjectUrl = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:lesson-cover') });
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({ drawImage: vi.fn() }) as never);
  const toBlob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => callback(new Blob(['cover'], { type: 'image/jpeg' })));
  const render = () => renderRoute(async () => root.render(createElement(PlatformDomainContent, {
    definition: { id: 'course-lesson' } as PlatformRouteDefinition,
    entity: { id: 'course', title: 'Course', data: { lessonCoverEditorKey: 'u3', lessons: [{ id: 'first', titleZh: '正式课 01' }] } },
    params: { id: 'course', lessonId: 'first' },
  })));
  try {
    access.user = { id: 5, uid: 5 };
    access.admin = true;
    await render();
    expect(host.querySelector('.platform-classroom-cover-editor')).toBeNull();
    expect(host.querySelector('.platform-classroom-share')).not.toBeNull();

    access.user = { id: 3, uid: 3 };
    access.admin = false;
    await render();
    const details = host.querySelector<HTMLDetailsElement>('.platform-classroom-cover-editor');
    expect(details?.querySelector('summary')?.textContent).toBe('编辑封面');
    await act(async () => {
      if (details) details.open = true;
      details?.dispatchEvent(new Event('toggle', { bubbles: true }));
    });
    expect(loadManaged).not.toHaveBeenCalled();
    expect([...host.querySelectorAll('button')].map(button => button.textContent)).toEqual(expect.arrayContaining(['上传图片', '使用当前画面']));
    expect(host.querySelectorAll('.platform-classroom-player video')).toHaveLength(1);
    expect(host.querySelector('.platform-classroom-player video')?.getAttribute('src')).toBe('/signed-video');
    expect(host.querySelectorAll('.platform-lesson-frame-picker video')).toHaveLength(0);
    expect(host.textContent).not.toContain('Not Found');
    const video = host.querySelector<HTMLVideoElement>('.platform-classroom-player video')!;
    Object.defineProperties(video, {
      readyState: { configurable: true, value: HTMLMediaElement.HAVE_CURRENT_DATA },
      videoWidth: { configurable: true, value: 1280 },
      videoHeight: { configurable: true, value: 720 },
    });
    const useFrame = [...host.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === '使用当前画面')!;
    expect(useFrame.disabled).toBe(false);
    await act(async () => useFrame.click());
    expect(uploadCover).toHaveBeenCalledWith('classroom', 'course', 'first', expect.objectContaining({ type: 'image/jpeg' }));
    expect(video.getAttribute('poster')).toBe('blob:lesson-cover');

    access.user = null;
    await render();
    expect(host.querySelector('.platform-classroom-cover-editor')).toBeNull();
  } finally {
    getContext.mockRestore();
    toBlob.mockRestore();
    if (createObjectUrl) Object.defineProperty(URL, 'createObjectURL', createObjectUrl);
    else Reflect.deleteProperty(URL, 'createObjectURL');
    await act(async () => root.unmount());
  }
});

it('turns unauthenticated media access into a sign-in action', async () => {
  window.history.replaceState({}, '', '/zh/platform/courses/course/sections/core?lesson=first');
  load.mockRejectedValueOnce(new PlatformPermissionError(401));
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-section-core' } as PlatformRouteDefinition,
      entity: { id: 'course', title: 'Course', data: { lessons: [{ id: 'first', titleZh: '正式课 01' }] } } as PlatformEntity,
      params: {},
    })));
    expect(host.textContent).toContain('请先登录，再继续观看这个课时。');
    expect(host.textContent).toContain('前往登录');
    expect(host.textContent).not.toContain('Authentication required.');
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/account?next=%2Fzh%2Fplatform%2Fcourses%2Fcourse%2Fsections%2Fcore%3Flesson%3Dfirst');
  } finally {
    await act(async () => root.unmount());
    window.history.replaceState({}, '', '/');
  }
});

it('shows a blurred course visual with only the redemption action when a lesson is locked', async () => {
  load.mockRejectedValueOnce(new PlatformPermissionError(403));
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-section-core' } as PlatformRouteDefinition,
      entity: { id: 'course', title: 'Course', data: {
        slug: 'yan-ruimin-3x3-beginner', enrollmentMode: 'invite',
        presentation: { coverUrl: '/images/ruimin/gallery/photo-03.webp' },
        lessons: [{ id: 'first', titleZh: '正式课 01' }],
      } } as PlatformEntity,
      params: {},
    })));
    const locked = host.querySelector('.platform-locked-media');
    expect(locked?.textContent).toBe('兑换课程');
    expect(locked?.querySelector('p')).toBeNull();
    expect(locked?.querySelector('img')?.getAttribute('src')).toBe('/images/ruimin/gallery/photo-03.webp');
    expect(locked?.querySelector('a')?.getAttribute('href')).toBe('/platform/account/invites');
    expect(host.textContent).not.toContain('Permission denied.');
    expect(host.textContent).not.toContain('这个课时尚未解锁');
  } finally {
    await act(async () => root.unmount());
  }
});

it('opens the video menu, prioritizes looping, and copies safe lesson links and diagnostics', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  const host = document.createElement('div'), root = createRoot(host);
  document.body.append(host);
  const next = vi.fn();
  try {
    await act(async () => root.render(createElement(LessonVideoPlayer, {
      src: '/private-video?token=secret', lessonId: 'lesson-2', mediaId: 'media-2', mimeType: 'video/mp4',
      onError: vi.fn(), onLoadedMetadata: vi.fn(), autoContinue: true, onNext: next,
    })));
    const video = host.querySelector('video')!;
    const open = () => act(async () => { host.querySelector('.lesson-video-surface')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 100, clientY: 80 })); });
    const item = (name: string) => [...host.querySelectorAll<HTMLButtonElement>('[role="menu"] button')].find(button => button.textContent === name)!;
    await open();
    expect(host.querySelectorAll('[role="menu"] button')).toHaveLength(7);
    expect(item('复制嵌入代码')).toBeUndefined();
    expect(document.activeElement?.textContent).toBe('循环播放');
    await act(async () => item('循环播放').click());
    expect(video.loop).toBe(true);
    await act(async () => video.dispatchEvent(new Event('ended')));
    expect(next).not.toHaveBeenCalled();
    await open();
    expect(item('循环播放').getAttribute('aria-checked')).toBe('true');
    await act(async () => item('循环播放').click());
    await act(async () => video.dispatchEvent(new Event('ended')));
    expect(next).toHaveBeenCalledOnce();
    video.currentTime = 42.8;
    await open();
    await act(async () => item('复制当前时间的视频网址').click());
    const timed = new URL(writeText.mock.calls.at(-1)![0]);
    expect(timed.searchParams.get('lesson')).toBe('lesson-2');
    expect(timed.searchParams.get('t')).toBe('42');
    expect(timed.href).not.toContain('secret');
    expect(host.textContent).toContain('已复制');
    await open();
    await act(async () => item('复制视频网址').click());
    expect(new URL(writeText.mock.calls.at(-1)![0]).searchParams.has('t')).toBe(false);
    window.history.replaceState({}, '', '/zh/platform/courses/course-1/learn/lesson-1?lesson=lesson-2&t=5');
    try {
      await open();
      await act(async () => item('复制当前时间的视频网址').click());
      const shared = new URL(writeText.mock.calls.at(-1)![0]);
      expect(shared.pathname + shared.search).toBe('/zh/platform/courses/course-1/learn/lesson-2?t=42');
    } finally { window.history.replaceState({}, '', '/'); }

    await open();
    expect(item('复制嵌入代码')).toBeUndefined();
    expect(writeText.mock.calls.at(-1)![0]).not.toContain('<iframe src=');
    expect(writeText.mock.calls.at(-1)![0]).not.toContain('private-video');
    await open();
    await act(async () => item('复制调试信息').click());
    const debug = JSON.parse(writeText.mock.calls.at(-1)![0]);
    expect(debug.mediaId).toBe('media-2');
    expect(debug.currentTime).toBe(42.8);
    expect(JSON.stringify(debug)).not.toContain('secret');
    writeText.mockRejectedValueOnce(new Error('denied'));
    await open();
    await act(async () => item('复制视频网址').click());
    expect(host.textContent).toContain('复制失败');
    await open();
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(host.querySelector('[role="menu"]')).toBeNull();
    await open();
    await act(async () => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })));
    expect(host.querySelector('[role="menu"]')).toBeNull();
  } finally { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); }
});

it('updates real frame and contiguous-buffer statistics and stops sampling when closed', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(LessonVideoPlayer, { src: '/test', onError: vi.fn(), onLoadedMetadata: vi.fn() })));
    const video = host.querySelector('video')!;
    const frames = vi.fn(() => ({ totalVideoFrames: 403, droppedVideoFrames: 5 }));
    Object.defineProperties(video, {
      getVideoPlaybackQuality: { value: frames, configurable: true },
      buffered: { value: { length: 2, start: (index: number) => [0, 80][index], end: (index: number) => [30, 100][index] }, configurable: true },
      videoWidth: { value: 1280 }, videoHeight: { value: 720 },
    });
    video.currentTime = 20;
    const open = () => act(async () => { host.querySelector('.lesson-video-surface')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })); });
    await open();
    await act(async () => [...host.querySelectorAll<HTMLButtonElement>('[role="menu"] button')].find(button => button.textContent === '详细统计信息')!.click());
    expect(host.querySelector('[role="dialog"]')?.textContent).toContain('丢失 5 / 共 403 帧');
    expect(host.querySelector('[role="dialog"]')?.textContent).toContain('1280×720');
    expect(host.querySelector('meter')?.value).toBe(10);
    video.currentTime = 50;
    await act(async () => vi.advanceTimersByTime(1000));
    expect(host.querySelector('meter')?.value).toBe(0);
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="关闭统计与诊断"]')!.click());
    const samples = frames.mock.calls.length;
    await act(async () => vi.advanceTimersByTime(5000));
    expect(frames).toHaveBeenCalledTimes(samples);
    await open();
    video.muted = true;
    await act(async () => [...host.querySelectorAll<HTMLButtonElement>('[role="menu"] button')].find(button => button.textContent === '排查播放问题')!.click());
    expect(host.querySelector('[role="dialog"]')?.textContent).toContain('当前播放器已静音');
  } finally { await act(async () => root.unmount()); vi.useRealTimers(); vi.unstubAllGlobals(); }
});

it('keeps the long-press menu open when touch release clicks the newly covered menu item', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(LessonVideoPlayer, { src: '/test', onError: vi.fn(), onLoadedMetadata: vi.fn() })));
    const down = new MouseEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 60 });
    Object.defineProperty(down, 'pointerType', { value: 'touch' });
    await act(async () => host.querySelector('.lesson-video-surface')!.dispatchEvent(down));
    await act(async () => vi.advanceTimersByTime(550));
    const loopButton = host.querySelector<HTMLButtonElement>('[role="menuitemcheckbox"]')!;
    expect(loopButton).not.toBeNull();
    await act(async () => loopButton.click());
    expect(host.querySelector('[role="menu"]')).not.toBeNull();
    expect(host.querySelector('video')!.loop).toBe(false);
    await act(async () => loopButton.click());
    expect(host.querySelector('video')!.loop).toBe(true);
  } finally { await act(async () => root.unmount()); vi.useRealTimers(); vi.unstubAllGlobals(); }
});

it.each([[42, 42], [999, 120], [-1, 0], [NaN, 0], [Infinity, 0]])('seeks shared timestamp %s within video bounds', async (startTime, expected) => {
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(LessonVideoPlayer, { src: '/test', startTime, onError: vi.fn(), onLoadedMetadata: vi.fn() })));
    const video = host.querySelector('video')!;
    Object.defineProperty(video, 'duration', { value: 120, configurable: true });
    await act(async () => video.dispatchEvent(new Event('loadedmetadata')));
    expect(video.currentTime).toBe(expected);
  } finally { await act(async () => root.unmount()); }
});

it('shows one ordered directory with public and locked rows and keeps legacy classroom routes usable', async () => {
  const lessons = ['先导课', '试听课', '正式课'].flatMap((prefix, group) =>
    Array.from({ length: [2, 2, 19][group] }, (_, index) => ({
      id: `${group}-${index}`, titleZh: `${prefix} ${index + 1}：课时 ${index + 1}`, titleEn: `Lesson ${group}-${index}`,
      status: 'published', accessScope: group === 2 ? 'entitled' : 'public',
    })));
  const host = document.createElement('div'), root = createRoot(host);
  const render = (items: unknown[], id = 'course-detail', lessonAccess: { id: string; status: string }[] = [], selectedLessonId?: string) =>
    renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id } as PlatformRouteDefinition,
      entity: { id: 'course', title: 'Course', data: { lessons: items, lessonAccess, enrollmentMode: 'invite' } } as PlatformEntity,
      params: {}, selectedLessonId,
    })));
  try {
    await render(lessons);
    expect(host.querySelectorAll('.platform-course-directory ol')).toHaveLength(1);
    expect(host.querySelector('.platform-course-directory details')).toBeNull();
    expect(host.querySelector('video')).toBeNull();
    expect(load).not.toHaveBeenCalled();
    expect(host.querySelectorAll('.platform-course-lesson-rows li')).toHaveLength(23);
    expect(host.querySelector('.platform-directory-section')).toBeNull();
    expect([...host.querySelectorAll('.platform-course-lesson-copy strong')].map(el => el.textContent)).toEqual(lessons.map(lesson => lesson.titleZh));
    expect(host.querySelectorAll('.platform-course-lesson-locked')).toHaveLength(19);
    const formerTrial = host.querySelector('.platform-course-directory a[href$="/learn/1-0"]');
    expect(formerTrial?.querySelector('strong')?.textContent).toBe('试听课 1：课时 1');
    expect(host.querySelector('.platform-course-directory a[href$="/learn/2-0"]')).toBeNull();
    expect(host.querySelector('.platform-course-lesson-locked svg')).not.toBeNull();
    const primary = () => host.querySelector('.platform-course-overview-actions .platform-button-primary');
    expect(primary()?.textContent).toBe('兑换课程');
    expect(primary()?.getAttribute('href')).toBe('/platform/account/invites');

    await render(lessons, 'course-detail', [{ id: '1-0', status: 'in_progress' }]);
    expect(primary()?.textContent).toContain('继续学习');
    expect(host.querySelector('.platform-course-unlock')?.getAttribute('href')).toBe('/platform/account/invites');
    expect(host.querySelector('.platform-course-directory a[href$="/learn/1-0"]')?.textContent).toContain('继续观看');
    expect(host.querySelector('.platform-course-resume')?.getAttribute('href')).toBe('/platform/courses/course/learn/1-0');
    expect(host.querySelector('.platform-course-overview-information a')).toBeNull();

    await render(lessons, 'course-detail', [{ id: '2-0', status: 'in_progress' }]);
    expect(host.querySelectorAll('.platform-course-lesson-locked')).toHaveLength(18);
    expect(host.querySelector('.platform-course-directory a[href$="/learn/2-0"]')).not.toBeNull();
    expect(primary()?.getAttribute('href')).toBe('/platform/courses/course/learn/2-0');
    expect(host.querySelector('.platform-course-unlock')?.textContent).toBe('兑换课程');

    const fullAccess = lessons.filter(lesson => lesson.accessScope === 'entitled').map(lesson => ({ id: lesson.id, status: 'not_started' }));
    await render(lessons, 'course-detail', fullAccess);
    expect(primary()?.textContent).toBe('开始学习');
    expect(primary()?.getAttribute('href')).toBe('/platform/courses/course/learn/0-0');

    await render(lessons, 'course-detail', [{ id: '0-0', status: 'completed' }, ...fullAccess]);
    expect(primary()?.textContent).toBe('继续学习');
    expect(primary()?.getAttribute('href')).toBe('/platform/courses/course/learn/0-1');

    await render(lessons, 'course-detail', fullAccess.map(lesson => lesson.id === '2-0' ? { ...lesson, status: 'in_progress' } : lesson));
    expect(primary()?.getAttribute('href')).toBe('/platform/courses/course/learn/2-0');
    expect(primary()?.textContent).toBe('继续学习');

    await render(lessons, 'course-section-core', [], '1-0');
    expect(host.querySelector('.platform-classroom-stage video')).not.toBeNull();
    expect(host.querySelectorAll('nav button:disabled')).toHaveLength(19);
    expect(host.querySelector('.platform-directory-section')).toBeNull();
    expect([...host.querySelectorAll('.platform-learning-directory-title')].map(el => el.textContent)).toEqual(lessons.map(lesson => lesson.titleZh));
    expect(host.querySelector('[aria-current="step"]')?.textContent).toContain('课时 1');
    expect(host.querySelector('.platform-learning-classroom > :first-child')?.className).toBe('platform-learning-stage');
    const videoIcon = host.querySelector('.platform-learning-directory-scroll [aria-current="step"] .platform-learning-lesson-status svg');
    expect(videoIcon?.querySelector('circle')).toBeTruthy();
    expect(videoIcon?.querySelector('path[fill="currentColor"]')).toBeTruthy();
    expect(host.querySelectorAll('.platform-learning-directory-scroll button:disabled svg.lucide-lock-keyhole')).toHaveLength(19);
    expect(host.querySelectorAll('.platform-learning-directory-scroll > li')).toHaveLength(23);
    expect(host.querySelector('.platform-learning-directory-scroll summary')).toBeNull();
    expect(host.querySelector('.platform-learning-directory-progress')?.textContent).toContain('第 3 / 23 节');
    expect(host.querySelector('.platform-learning-directory-progress')?.textContent).toContain('已完成 0 / 23 节');
    const disclosure = host.querySelector<HTMLButtonElement>('button[aria-label="收起课程目录"]')!;
    const directory = host.querySelector('.platform-learning-directory-scroll');
    await act(async () => disclosure.click());
    expect(disclosure.getAttribute('aria-expanded')).toBe('false');
    expect(directory?.closest('[inert]')).not.toBeNull();
    await act(async () => disclosure.click());
    expect(disclosure.getAttribute('aria-expanded')).toBe('true');
    expect(host.querySelector('.platform-learning-directory-scroll')).toBe(directory);

    const mediaCalls = load.mock.calls.length;
    await render(lessons, 'course-section-core', [], '2-0');
    expect(host.querySelector('video')).toBeNull();
    expect(host.textContent).toContain('这个课时需要解锁');
    expect(load.mock.calls).toHaveLength(mediaCalls);

    for (const section of ['introduction', 'trial', 'core']) {
      const legacyLessons = lessons.map(lesson => ({ ...lesson, titleZh: lesson.titleZh.split('：')[0] }));
      await render(legacyLessons, `course-section-${section}`, lessons.map(lesson => ({ id: lesson.id, status: 'not_started' })));
      const expected = legacyLessons.map(lesson => lesson.titleZh);
      expect([...host.querySelectorAll('nav button > span:first-child')].map(node => node.textContent)).toEqual(expected);
      expect(host.querySelectorAll('nav h3')).toHaveLength(0);
      expect(host.querySelector('nav [aria-current="step"] > span')?.textContent).toBe('先导课 1');
      expect(host.querySelectorAll('video')).toHaveLength(1);
    }
    locale.english = true;
    await render(lessons);
    expect(host.querySelector('.platform-course-directory h2')?.textContent).toBe('Course lessons');
    expect(host.querySelector('.platform-course-detail-body')?.getAttribute('aria-label')).toBe('Course lessons');
    expect(host.querySelector('ol#platform-course-directory-title')?.matches('.platform-course-lesson-rows')).toBe(true);
    await render([...lessons, { id: 'extra', titleZh: '附加内容', accessScope: 'public' }]);
    expect(host.querySelector('.platform-course-directory a[href$="/learn/extra"]')).not.toBeNull();
    await render([]);
    expect(host.querySelector('.platform-course-lesson-rows')).toBeNull();
  } finally { locale.english = false; await act(async () => root.unmount()); }
});

it('lists video, article, and quiz lessons together beside the course information', async () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-detail' } as PlatformRouteDefinition,
      entity: { id: 'course', title: '课程', summary: '课程摘要提示', data: {
        descriptionZh: '## 练习路线\n\n完整课程介绍内容',
        presentation: { targetZh: '目标水平提示', format: '授课方式提示', outline: [{ label: '自动大纲提示' }], tags: ['puzzle:333'] },
        lessons: [
          { id: 'video', titleZh: '复原演示', hasVideo: true, durationSeconds: 120 },
          { id: 'reading', titleZh: '文字讲义', hasVideo: false },
          { id: 'quiz', titleZh: '课后测验', hasVideo: false, hasQuiz: true },
        ],
      } },
      params: {},
      courseReview: createElement('button', { 'aria-haspopup': 'dialog' }, '学员评价'),
    })));
    const sidebar = host.querySelector('.platform-course-overview');
    const directory = host.querySelector('.platform-course-detail-body');
    expect([...directory!.querySelectorAll('.platform-course-lesson-copy strong')].map(title => title.textContent)).toEqual([
      '复原演示', '文字讲义', '课后测验',
    ]);
    expect(directory?.textContent).not.toMatch(/完整课程介绍内容|学员评价/);
    expect(sidebar?.textContent).not.toMatch(/其他课时|文字讲义|课后测验/);
    expect(sidebar?.querySelector('h1 + .platform-course-overview-labels .platform-course-card-label-puzzle')).not.toBeNull();
    expect(sidebar?.querySelector('.platform-learning-course-intro h2')?.textContent).toBe('练习路线');
    expect(sidebar?.querySelector('.platform-learning-course-intro p')?.textContent).toBe('完整课程介绍内容');
    expect(sidebar?.textContent).not.toMatch(/课程摘要提示|目标水平提示|授课方式提示|自动大纲提示/);
    expect(sidebar?.querySelector('.platform-course-overview-actions button')?.textContent).toBe('学员评价');
    expect(sidebar?.querySelector('#platform-course-reviews')).toBeNull();
    expect([...directory!.querySelectorAll('.platform-course-lesson-row')].map(row => row.getAttribute('href'))).toEqual([
      '/platform/courses/course/learn/video', '/platform/courses/course/learn/reading', '/platform/courses/course/learn/quiz',
    ]);
  } finally { await act(async () => root.unmount()); }
});

it('keeps legacy classroom links usable without advertising entitled lessons as free previews', async () => {
  const lessons = [
    { id: 'preview', slug: 'trial-01', titleZh: '试听课 01：做小花', accessScope: 'entitled' },
    { id: 'locked', slug: 'trial-02', titleZh: '试听课 02：小花实例', accessScope: 'entitled' },
    { id: 'core', slug: 'lesson-01', titleZh: '正式课 01：十字', accessScope: 'entitled' },
  ];
  const host = document.createElement('div');
  const root = createRoot(host);
  const render = (lessonAccess?: { id: string }[], id = 'course-detail', selectedLessonId?: string) => renderRoute(async () => root.render(createElement(PlatformDomainContent, {
    definition: { id } as PlatformRouteDefinition,
    entity: { id: 'course', title: 'Course', data: { lessons, lessonAccess } },
    params: {}, selectedLessonId,
  })));
  try {
    await render();
    const signIn = Array.from(host.querySelectorAll('a')).find(link => link.textContent === '登录查看试看');
    expect(signIn).toBeUndefined();
    expect(host.querySelectorAll('.platform-course-lesson-sign-in')).toHaveLength(0);
    expect(host.querySelectorAll('.platform-course-directory .platform-course-lesson-locked')).toHaveLength(3);
    await render(undefined, 'course-section-core', 'preview');
    expect(host.querySelector('video')).toBeNull();
    expect(host.textContent).toContain('这个课时需要解锁');
    access.user = { id: 42 };
    await render([{ id: 'preview' }]);
    expect(host.querySelector('.platform-course-lesson-sign-in')).toBeNull();
    expect(host.querySelector('.platform-course-directory a[href$="learn/preview"] strong')?.textContent).toBe('试听课 01：做小花');
    expect(host.querySelectorAll('.platform-course-directory .platform-course-lesson-locked')).toHaveLength(2);
    expect(host.querySelector('video')).toBeNull();
    await render([{ id: 'preview' }], 'course-section-core', 'preview');
    expect(host.querySelector('video')).not.toBeNull();
    expect(host.querySelectorAll('nav button:disabled')).toHaveLength(2);
    await render(undefined, 'course-section-core', 'core');
    expect(host.querySelector('video')).toBeNull();
    expect(host.textContent).toContain('这个课时需要解锁');
  } finally { await act(async () => root.unmount()); }
});

it('keeps a partial grant playable without offering checkout for a delisted course', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  const render = (selectedLessonId: string) => renderRoute(async () => root.render(createElement(PlatformDomainContent, {
    definition: { id: 'course-lesson' } as PlatformRouteDefinition,
    entity: { id: 'delisted', title: '课程', data: {
      isPublic: false, enrollmentMode: 'purchase', lessonAccess: [{ id: 'first' }],
      lessons: [{ id: 'first', titleZh: '第一课', accessScope: 'entitled' }, { id: 'second', titleZh: '第二课', accessScope: 'public' }],
    } },
    params: { id: 'delisted' }, selectedLessonId,
  })));
  try {
    await render('first');
    expect(host.querySelector('video')).not.toBeNull();
    expect(host.querySelector('.platform-classroom-unlock-next')).toBeNull();
    await render('second');
    expect(host.querySelector('video')).toBeNull();
    expect(host.querySelector('.platform-locked-media-action')?.getAttribute('href')).toBe('/platform/courses/delisted');
    expect(host.textContent).not.toContain('购买课程');
  } finally { await act(async () => root.unmount()); }
});

it('opens instructor-selected trial lessons in the same public classroom and keeps the rest locked', async () => {
  const lessons = [
    { id: 'new-preview', slug: 'lesson-random-1', titleZh: '第一节立方体', accessScope: 'public' },
    { id: 'paid', slug: 'lesson-random-2', titleZh: '下一节', accessScope: 'entitled', posterUrl: '/v1/platform/lessons/paid/cover' },
  ];
  const host = document.createElement('div'), root = createRoot(host);
  const render = (id: string, selectedLessonId?: string) => renderRoute(async () => root.render(createElement(PlatformDomainContent, {
    definition: { id } as PlatformRouteDefinition,
    entity: { id: 'published-course', title: '讲师课程', data: { presentation: { trialLessonIds: ['new-preview'] }, lessons, enrollmentMode: 'purchase' } },
    params: {}, selectedLessonId, courseActions: createElement('form', {}, '优惠码'),
  })));
  try {
    await render('course-detail');
    expect(host.querySelector('form')).toBeNull();
    expect(host.querySelector('.platform-course-overview .platform-button-primary')?.textContent).toBe('购买课程');
    expect(host.querySelector('.platform-course-overview .platform-button-primary')?.getAttribute('href')).toBe('/platform/courses/published-course?checkout=1');
    expect(host.querySelector('.platform-course-directory a.platform-course-lesson-locked')?.getAttribute('href')).toBe('/platform/courses/published-course?checkout=1');
    expect(host.querySelector('.platform-course-directory a[href$="/learn/new-preview"]')).not.toBeNull();
    expect(host.querySelectorAll('.platform-course-directory .platform-course-lesson-locked')).toHaveLength(1);
    await render('course-section-core', 'new-preview');
    expect(host.querySelector('video')).not.toBeNull();
    await render('course-section-core', 'paid');
    expect(host.querySelector('video')).toBeNull();
    expect(host.querySelector('.platform-locked-media-visual img')?.getAttribute('src')).toBe('/v1/platform/lessons/paid/cover');
    expect(host.querySelector('.platform-locked-media-action')?.getAttribute('href')).toBe('/platform/courses/published-course?checkout=1');
    expect(host.textContent).toContain('这个课时需要解锁');
  } finally { await act(async () => root.unmount()); }
});

it.each([
  ['introduction', '先导课 01：课程介绍', undefined, false],
  ['introduction', '引言 02：讲师介绍', 'Introduction 02: Instructor', true],
  ['trial', '试听课 01：做小花', 'Trial lessons 01: Daisy', true],
  ['trial', '试听课 01：做小花', 'Trial 01: Daisy', true],
  ['core', '正式课 01：还原十字', 'Core lesson 01: Cross', true],
  ['core', '正式课 01：还原十字', 'Core lessons 01: Cross', true],
  ['core', '正式课 01：还原十字', '', true],
  ['core', '正式课 01：还原十字', 'Cross fundamentals', true],
  ['core', '正式课的学习方法', undefined, false],
] as const)('keeps instructor titles intact on legacy lesson routes: %s %s %s', async (section, titleZh, titleEn, english) => {
  const expected = english && titleEn ? titleEn : titleZh;
  const host = document.createElement('div'), root = createRoot(host);
  const lesson = { id: 'lesson', titleZh, titleEn };
  locale.english = english;
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-detail' } as PlatformRouteDefinition,
      entity: { id: 'course', title: 'Course', data: { lessons: [lesson] } } as PlatformEntity, params: {},
    })));
    expect(host.querySelector('.platform-course-lesson-copy strong')?.textContent).toBe(expected);
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: `course-section-${section}` } as PlatformRouteDefinition,
      entity: { id: 'course', title: 'Course', data: { lessons: [lesson] } } as PlatformEntity, params: {},
    })));
    expect(host.querySelector('nav button > span')?.textContent).toBe(expected);
    expect(host.querySelector('.platform-classroom-stage h2')?.textContent).toBe(expected);
    expect(lesson).toEqual({ id: 'lesson', titleZh, titleEn });
  } finally { locale.english = false; await act(async () => root.unmount()); }
});

it.each([
  ['### **试听 · 右桥衔接**', ['练习步骤']],
  ['右桥衔接\n--------', ['练习步骤']],
  ['### 握法说明', ['握法说明', '练习步骤']],
  ['先观察握法。\n\n### 右桥衔接', ['右桥衔接', '练习步骤']],
] as const)('shows one lesson title while preserving the handout structure for %s', async (opening, headings) => {
  const host = document.createElement('div'), root = createRoot(host);
  lessonData.mockReturnValue({ mediaId: 'media', bodyZh: { markdown: `${opening}\n\n### 练习步骤\n\n观察棱块方向。` } });
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-lesson' } as PlatformRouteDefinition,
      params: { id: 'course', lessonId: 'first' },
      entity: { id: 'course', title: 'Course', data: { lessons: [{ id: 'first', titleZh: '试听 · 右桥衔接' }] } } as PlatformEntity,
    })));
    expect(host.querySelector('.platform-classroom-stage-heading h2')?.textContent).toBe('试听 右桥衔接');
    const materials = host.querySelector('.platform-learning-materials > .platform-prose');
    expect([...materials!.querySelectorAll('h2, h3')].map(heading => heading.textContent)).toEqual(headings);
    expect(materials?.textContent).toContain('观察棱块方向。');
  } finally { await act(async () => root.unmount()); }
});

it('switches videos in place, resets position, rejects stale IDs and ignores aborted media requests', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  let resolveOld!: (value: unknown) => void;
  load.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; }));
  const props = {
    definition: { id: 'course-section-core' } as PlatformRouteDefinition,
    entity: { id: 'course', title: 'Course', data: { lessons: [
      { id: 'first', titleZh: '正式课 01' }, { id: 'second', titleZh: '正式课 02' },
      { id: 'other', titleZh: '试听课 01' }, { titleZh: '正式课 无效' },
    ] } } as PlatformEntity, params: {},
  };
  function Classroom() {
    const [selectedLessonId, onSelectLesson] = useState('invalid');
    return createElement(PlatformDomainContent, { ...props, selectedLessonId, onSelectLesson });
  }
  try {
    await renderRoute(async () => root.render(createElement(Classroom)));
    expect(load.mock.calls[0][0]).toBe('first');
    const directory = host.querySelector<HTMLElement>('.platform-learning-directory-scroll')!;
    const lessonButtons = directory.querySelectorAll<HTMLButtonElement>('button');
    expect(lessonButtons).toHaveLength(3);
    const firstButton = directory.querySelector('button');
    directory.scrollTop = 26;
    await act(async () => lessonButtons[1].click());
    expect(load.mock.calls[0][1].aborted).toBe(true);
    expect(host.querySelector('.platform-learning-directory-scroll')).toBe(directory);
    expect(directory.querySelector('button')).toBe(firstButton);
    expect(directory.scrollTop).toBe(26);
    expect(host.querySelector('[aria-current] .platform-learning-directory-title')?.textContent).toBe('正式课 02');
    expect(host.querySelector('video')?.getAttribute('src')).toBe('/signed-video');
    expect(host.querySelector('video')?.autoplay).toBe(true);
    await act(async () => resolveOld({ mimeType: 'video/mp4', accessUrl: '/stale' }));
    expect(host.querySelector('video')?.getAttribute('src')).toBe('/signed-video');
    host.querySelector('video')!.currentTime = 40;
    await act(async () => lessonButtons[0].click());
    expect(host.querySelector('video')!.currentTime).toBe(0);
    expect(host.querySelectorAll('video')).toHaveLength(1);
    load.mockRejectedValueOnce(new Error('Access denied'));
    await act(async () => lessonButtons[2].click());
    expect(host.querySelector('video')).toBeNull();
    expect(host.textContent).toContain('You do not have permission to perform');
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, { ...props, entity: { id: 'empty', data: { lessons: [] } } as unknown as PlatformEntity })));
    expect(host.querySelector('video')).toBeNull();
    expect(host.textContent).toContain('暂无课时');
  } finally { await act(async () => root.unmount()); }
});

it('offers the course directory for a retired direct lesson without requesting the wrong video', async () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-lesson' } as PlatformRouteDefinition, params: { id: 'course', lessonId: 'retired' },
      entity: { id: 'course', title: 'Course', data: { lessons: [{ id: 'current', titleZh: '现有课时' }] } },
    })));
    expect(host.textContent).toContain('这节课已不可用');
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/platform/courses/course');
    expect(load).not.toHaveBeenCalled();
  } finally { await act(async () => root.unmount()); }
});

it('shows instructor display names and only links an actual teacher directory entry', async () => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-detail' } as PlatformRouteDefinition,
      entity: { id: 'course', title: 'Course', data: { instructors: [
        { id: 'internal-instructor-id', displayName: '颜瑞民', teacherEntryId: 'public-teacher' },
        { id: 'another-internal-id', displayName: '另一位讲师' },
      ] } } as PlatformEntity, params: {},
    })));
    expect(host.textContent).toContain('颜瑞民');
    expect(host.textContent).not.toContain('internal-id');
    expect(host.textContent).not.toContain('internal-instructor-id');
    const instructors = host.querySelector('.platform-course-instructors')!;
    expect(instructors.querySelector('details')).toBeNull();
    expect(instructors.textContent).toContain('另一位讲师');
    expect(instructors.querySelectorAll('a')).toHaveLength(1);
    expect(instructors.querySelector('a')?.getAttribute('href')).toBe('/platform/teachers/public-teacher');
  } finally { await act(async () => root.unmount()); }
});

it('renews expired playback access, keeps position, and does not loop on codec errors', async () => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const media = { mediaId: 'media', mimeType: 'video/mp4', sizeBytes: 100, accessUrl: '/signed-old', expiresAt: '2000-01-01T00:00:00Z' };
  load.mockResolvedValueOnce(media).mockResolvedValue({ ...media, accessUrl: '/signed-new', expiresAt: '2099-01-01T00:00:00Z' });
  const host = document.createElement('div'), root = createRoot(host);
  const props = (id: string) => ({ definition: { id: 'course-lesson' } as PlatformRouteDefinition,
    entity: { id, title: 'Lesson', data: { mediaId: 'media' } } as PlatformEntity, params: {} });
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, props('lesson-1'))));
    const first = host.querySelector('video')!;
    expect(first.controls).toBe(false); expect(first.playsInline).toBe(true);
    expect(host.querySelector('button[aria-label="播放"]')).not.toBeNull();
    first.currentTime = 123;
    await act(async () => first.dispatchEvent(new Event('error')));
    expect(load).toHaveBeenCalledTimes(2);
    const renewed = host.querySelector('video')!;
    expect(renewed.getAttribute('src')).toBe('/signed-new');
    await act(async () => renewed.dispatchEvent(new Event('loadedmetadata')));
    expect(renewed.currentTime).toBe(123);
    await act(async () => renewed.dispatchEvent(new Event('error')));
    expect(load).toHaveBeenCalledTimes(2);
    expect(host.querySelector('button')?.textContent).toBe('重新加载播放器');
    await act(async () => host.querySelector('button')!.click());
    expect(load).toHaveBeenCalledTimes(3);
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, props('lesson-2'))));
    const next = host.querySelector('video')!;
    await act(async () => next.dispatchEvent(new Event('loadedmetadata')));
    expect(next.currentTime).toBe(0);
  } finally { await act(async () => root.unmount()); }
});

it('connects playback, seeking, mute and speed controls to the media element', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  document.body.append(host);
  try {
    await act(async () => root.render(createElement(LessonVideoPlayer, { src: '/test', onError: vi.fn(), onLoadedMetadata: vi.fn() })));
    const video = host.querySelector('video')!;
    const play = vi.spyOn(video, 'play').mockImplementation(async () => { video.dispatchEvent(new Event('play')); });
    Object.defineProperty(video, 'duration', { value: 120, configurable: true });
    await act(async () => video.dispatchEvent(new Event('loadedmetadata')));
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="播放"]')!.click());
    expect(play).toHaveBeenCalledOnce();
    expect(host.querySelector('button[aria-label="暂停"]')).not.toBeNull();
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="静音"]')!.click());
    expect(video.muted).toBe(true);
    const player = host.querySelector('.lesson-video-player')!;
    video.currentTime = 118;
    await act(async () => video.dispatchEvent(new Event('timeupdate')));
    await act(async () => player.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })));
    expect(video.currentTime).toBe(120);
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="设置"]')!.click());
    const button = (text: string) => [...host.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(element => element.textContent?.includes(text))!;
    await act(async () => button('播放速度').click());
    await act(async () => button('1.5×').click());
    expect(video.playbackRate).toBe(1.5);
    await act(async () => button('水平镜像').click());
    expect(video.style.transform).toBe('scaleX(-1)');
    expect(button('水平镜像').getAttribute('aria-pressed')).toBe('true');
    expect(JSON.parse(localStorage.getItem('platform.lesson.playback')!)).toMatchObject({ rate: 1.5, muted: true });
    await act(async () => root.render(createElement(LessonVideoPlayer, {
      key: 'next-player', src: '/second-test', onError: vi.fn(), onLoadedMetadata: vi.fn(),
    })));
    expect(host.querySelector('video')?.playbackRate).toBe(1.5);
    expect(host.querySelector('video')?.muted).toBe(true);
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(host.querySelector('[role="dialog"]')).toBeNull();
  } finally { await act(async () => root.unmount()); host.remove(); }
});

it('pauses when the sleep timer expires and cancels a timer when disabled', async () => {
  vi.useFakeTimers();
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(LessonVideoPlayer, { src: '/test', onError: vi.fn(), onLoadedMetadata: vi.fn() })));
    const pause = vi.spyOn(host.querySelector('video')!, 'pause').mockImplementation(() => {});
    await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="设置"]')!.click());
    const button = (text: string) => [...host.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(element => element.textContent?.includes(text))!;
    await act(async () => button('休眠定时器').click());
    await act(async () => button('10 分钟').click());
    await act(async () => vi.advanceTimersByTime(599_999));
    expect(pause).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTime(1));
    expect(pause).toHaveBeenCalledOnce();
    await act(async () => button('休眠定时器').click());
    await act(async () => button('10 分钟').click());
    await act(async () => button('休眠定时器').click());
    await act(async () => button('关闭').click());
    await act(async () => vi.advanceTimersByTime(600_000));
    expect(pause).toHaveBeenCalledOnce();
  } finally { await act(async () => root.unmount()); vi.useRealTimers(); }
});

it.each(['narrow', 'theater'])('opens lessons outside the reading flow in %s mode and restores the sidebar', async mode => {
  const host = document.createElement('div'), root = createRoot(host);
  document.body.append(host);
  const native = window.matchMedia.bind(window);
  const narrow = Object.assign(new EventTarget(), {
    matches: false, media: '(max-width: 760px)', onchange: null, addListener() {}, removeListener() {},
  });
  const media = vi.spyOn(window, 'matchMedia').mockImplementation(query => query === narrow.media ? narrow : native(query));
  const toggleLayout = () => act(async () => {
    if (mode === 'theater') host.querySelector<HTMLButtonElement>('.lesson-video-theater')!.click();
    else {
      narrow.matches = !narrow.matches;
      narrow.dispatchEvent(new Event('change'));
    }
  });
  const trigger = () => host.querySelector<HTMLButtonElement>('.platform-learning-directory [aria-haspopup="dialog"]')!;
  const dialog = () => document.querySelector('[role="dialog"][aria-label="课程目录"]');
  let commits = 0;
  try {
    await renderRoute(async () => root.render(createElement(Profiler, {
      id: 'classroom',
      onRender: () => { if (++commits > 80) throw new Error('Classroom update loop'); },
    }, createElement(PlatformDomainContent, {
      definition: { id: 'course-section-core' } as PlatformRouteDefinition, params: {},
      entity: { id: 'course', title: 'Course', data: { lessons: [
        { id: 'one', titleZh: '第一课' }, { id: 'two', titleZh: '第二课' },
        { id: 'locked', titleZh: '第三课', accessScope: 'entitled' },
      ] } },
    }))));
    const player = host.querySelector('video');
    const materials = host.querySelector('.platform-learning-materials');
    expect(host.querySelector('.platform-learning-directory-divider')).not.toBeNull();
    await toggleLayout();
    expect(host.querySelector('.platform-learning-directory-divider, .platform-learning-directory-panel')).toBeNull();
    trigger().focus();
    await act(async () => trigger().click());
    expect(dialog()?.querySelectorAll('ol li')).toHaveLength(3);
    expect(dialog()?.querySelector('[aria-current="step"]')).toBe(document.activeElement);
    expect(dialog()?.querySelector('ol button:disabled')?.textContent).toContain('第三课');
    expect(host.querySelector('.platform-learning-directory-scroll')).toBeNull();
    await act(async () => { document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(host.querySelector('.platform-learning-materials')).toBe(materials);
    await act(async () => trigger().click());
    await toggleLayout();
    expect(dialog()).toBeNull();
    expect(host.querySelector('.platform-learning-directory-scroll')).not.toBeNull();
    expect(host.querySelector('.platform-learning-directory-divider')).not.toBeNull();
    expect(host.querySelector('video')).toBe(player);
    await toggleLayout();
    expect(dialog()).toBeNull();
    await act(async () => trigger().click());
    await act(async () => dialog()!.querySelector<HTMLButtonElement>('li:nth-child(2) button')!.click());
    expect(dialog()).toBeNull();
    expect(host.querySelector('.platform-classroom-stage-heading h2')?.textContent).toBe('第二课');
    expect(host.querySelector('video')?.autoplay).toBe(true);
    expect(load.mock.calls.map(call => call[0])).toEqual(['one', 'two']);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    media.mockRestore();
  }
});

it('plays directory selections independently of automatic next-lesson playback', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  function Classroom() {
    const [selectedLessonId, onSelectLesson] = useState<string | null>(null);
    return createElement(PlatformDomainContent, {
      definition: { id: 'course-section-core' } as PlatformRouteDefinition,
      entity: { id: 'course', title: 'Course', data: { lessons: [{ id: 'first', titleZh: '正式课 01' }, { id: 'last', titleZh: '正式课 02' }] } } as PlatformEntity,
      params: {}, selectedLessonId, onSelectLesson,
    });
  }
  try {
    await renderRoute(async () => root.render(createElement(Classroom)));
    expect(host.querySelector('video')!.autoplay).toBe(false);
    await act(async () => host.querySelector('video')!.dispatchEvent(new Event('ended')));
    expect(host.querySelector('[aria-current] .platform-learning-directory-title')?.textContent).toBe('正式课 01');
    await act(async () => host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="自动播放下一课"]')!.click());
    await act(async () => host.querySelector('video')!.dispatchEvent(new Event('ended')));
    expect(host.querySelector('[aria-current] .platform-learning-directory-title')?.textContent).toBe('正式课 02');
    expect(host.querySelector('video')!.autoplay).toBe(true);
    await act(async () => host.querySelector('video')!.dispatchEvent(new Event('ended')));
    expect(load).toHaveBeenCalledTimes(2);
    await act(async () => host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="自动播放下一课"]')!.click());
    await act(async () => host.querySelector<HTMLButtonElement>('.platform-learning-directory-scroll button')!.click());
    expect(host.querySelector('video')!.autoplay).toBe(true);
    await act(async () => host.querySelector('video')!.dispatchEvent(new Event('ended')));
    expect(host.querySelector('[aria-current] .platform-learning-directory-title')?.textContent).toBe('正式课 01');
  } finally { await act(async () => root.unmount()); }
});

it('resumes each guest lesson independently and keeps a shared time ahead of the saved position', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  const previousUrl = location.href;
  const keys = ['flower', 'flower-example'].map(id => `platform.lesson.guest-progress.v1.${id}`);
  for (const key of keys) localStorage.removeItem(key);
  const render = (id: string, lessonStartTime?: number) => renderRoute(async () => root.render(createElement(PlatformDomainContent, {
    definition: { id: 'course-lesson' } as PlatformRouteDefinition,
    params: { id: 'course', lessonId: 'flower' },
    selectedLessonId: id, lessonStartTime,
    entity: { id: 'course', title: 'Course', data: { lessons: [
      { id: 'flower', titleZh: '试听课 01：做小花', accessScope: 'public' },
      { id: 'flower-example', titleZh: '试听课 02：小花实例', accessScope: 'public' },
    ] } },
  })));
  const readyVideo = async () => {
    const video = host.querySelector('video')!;
    Object.defineProperty(video, 'duration', { value: 120, configurable: true });
    await act(async () => video.dispatchEvent(new Event('loadedmetadata')));
    return video;
  };
  try {
    history.replaceState(null, '', '/zh/platform/courses/course/learn/flower?lesson=flower-example&stay=1#notes');
    await render('flower');
    const first = await readyVideo();
    first.currentTime = 45;
    await act(async () => first.dispatchEvent(new Event('pause')));
    await render('flower-example');
    const second = await readyVideo();
    expect(second.currentTime).toBe(0);
    second.currentTime = 35.9;
    const share = [...host.querySelectorAll('button')].find(button => button.textContent === '分享当前时间')!;
    await act(async () => share.click());
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/zh/platform/courses/course/learn/flower-example?t=35`);
    await act(async () => second.dispatchEvent(new Event('ended')));
    expect(host.querySelector('.platform-learning-directory-progress')?.textContent).toContain('已完成 1 / 2 节');
    await render('flower');
    expect((await readyVideo()).currentTime).toBe(45);
    expect(host.querySelector('.platform-learning-directory-progress')?.textContent).toContain('已完成 1 / 2 节');
    await render('flower-example', 12);
    expect((await readyVideo()).currentTime).toBe(12);
    expect(learningRequest).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    history.replaceState(null, '', previousUrl);
    for (const key of keys) localStorage.removeItem(key);
  }
});

it('offers chapter jumps only on the lessons that published them', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  lessonData.mockImplementation(id => ({ mediaId: 'media', videoChapters: id === 'chaptered' ? [
    { startSeconds: 0, titleZh: '目标', titleEn: 'Goal' },
    { startSeconds: 35, titleZh: '动作示范', titleEn: 'Demonstration' },
  ] : null }));
  const render = (id: string) => renderRoute(async () => root.render(createElement(PlatformDomainContent, {
    definition: { id: 'course-lesson' } as PlatformRouteDefinition,
    entity: { id: 'course', title: 'Course', data: { lessons: [
      { id: 'chaptered', titleZh: '新的课时' }, { id: 'unsplit', titleZh: '原有课时' },
    ] } }, params: { id: 'course', lessonId: id },
  })));
  try {
    await render('chaptered');
    const video = host.querySelector('video')!;
    Object.defineProperty(video, 'duration', { value: 120, configurable: true });
    const play = vi.spyOn(video, 'play').mockResolvedValue(undefined);
    const chapters = host.querySelector('.platform-lesson-video-chapters')!;
    expect(chapters.textContent).toContain('0:35动作示范');
    await act(async () => chapters.querySelectorAll('button')[1].click());
    expect(video.currentTime).toBe(35);
    expect(play).toHaveBeenCalledOnce();
    await render('unsplit');
    expect(host.querySelector('.platform-lesson-video-chapters')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    localStorage.removeItem('platform.lesson.guest-progress.v1.chaptered');
  }
});

it('lets an instructor add optional video chapters when submitting an uploaded lesson', async () => {
  access.user = { id: 42, uid: 42 };
  const key = 'cuberoot:platform:lesson-create:v1:42:course';
  localStorage.setItem(key, JSON.stringify({
    slug: 'new-video', mode: 'video', titleZh: '新课时', titleEn: '', bodyZh: '', bodyEn: '', durationSeconds: 90,
    video: { nodeId: 'uploaded-video', name: 'lesson.mp4', storedName: 'lesson.mp4', size: 10, offset: 10, lastModified: 1 },
  }));
  const host = document.createElement('div'), root = createRoot(host);
  document.body.append(host);
  const runAction = vi.fn().mockResolvedValue({ lesson: { id: 'new-lesson', status: 'published' } });
  try {
    await act(async () => root.render(createElement(PlatformInstructorLessonCreate, {
      definition: { id: 'instructor-lesson-new' } as PlatformRouteDefinition,
      entity: { id: 'course', title: 'Course' }, params: { id: 'course' }, busy: null, runAction,
    })));
    const accessOptions = [...host.querySelectorAll('button')].filter(button => ['试看课', '权益课'].includes(button.textContent ?? ''));
    expect(accessOptions.map(button => button.textContent)).toEqual(['试看课', '权益课']);
    expect(accessOptions[1].hasAttribute('data-selected')).toBe(true);
    await act(async () => accessOptions[0].click());
    const editor = host.querySelector<HTMLDetailsElement>('.platform-lesson-chapter-editor')!;
    expect(editor.open).toBe(false);
    await act(async () => editor.querySelector('summary')!.click());
    const add = [...editor.querySelectorAll('button')].find(button => button.textContent === '添加章节')!;
    await act(async () => add.click());
    const title = editor.querySelector('fieldset input[maxlength]')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(title, '动作演示');
      title.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const submit = [...host.querySelectorAll('button')].find(button => button.textContent === '发布课时')!;
    await act(async () => submit.click());
    expect(runAction).toHaveBeenCalledWith('save-course-lesson', 'course', expect.objectContaining({
      driveVideo: 'uploaded-video', status: 'published', accessScope: 'public',
      videoChapters: [{ startSeconds: 0, titleZh: '动作演示', titleEn: '动作演示' }],
    }));
    expect(host.textContent).toContain('课时已发布。');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    localStorage.removeItem(key);
  }
});

it('retries the cover on the existing lesson draft before publishing it', async () => {
  access.user = { id: 42, uid: 42 };
  const key = 'cuberoot:platform:lesson-create:v1:42:course';
  localStorage.setItem(key, JSON.stringify({
    slug: 'new-video', mode: 'video', titleZh: '新课时', titleEn: '', bodyZh: '', bodyEn: '',
    video: { nodeId: 'uploaded-video', name: 'lesson.mp4', storedName: 'lesson.mp4', size: 10, offset: 10, lastModified: 1 },
  }));
  const host = document.createElement('div'), root = createRoot(host);
  document.body.append(host);
  const runAction = vi.fn()
    .mockResolvedValueOnce({ lesson: { id: 'new-lesson' } })
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce({ lesson: { id: 'new-lesson', status: 'published' } });
  uploadCover.mockRejectedValueOnce(new TypeError('Connection interrupted'));
  try {
    await act(async () => root.render(createElement(PlatformInstructorLessonCreate, {
      definition: { id: 'instructor-lesson-new' } as PlatformRouteDefinition,
      entity: { id: 'course', title: 'Course', status: 'draft', data: { reviewStatus: 'pending' } },
      params: { id: 'course' }, busy: null, runAction,
    })));
    expect(host.textContent).toContain('发布本节课时将同时发布课程。');
    const editor = host.querySelector<HTMLDetailsElement>('.platform-video-cover-editor')!;
    await act(async () => {
      editor.open = true;
      editor.dispatchEvent(new Event('toggle'));
    });
    const coverInput = editor.querySelector('input')!;
    const cover = new File(['cover'], 'cover.png', { type: 'image/png' });
    await act(async () => {
      Object.defineProperty(coverInput, 'files', { value: [cover] });
      coverInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const submit = [...host.querySelectorAll('button')].find(button => button.textContent === '发布课时')!;
    await act(async () => submit.click());
    expect(host.textContent).toContain('课时已保存为草稿，封面上传未完成。');
    expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ lessonId: 'new-lesson', pendingCoverName: 'cover.png' });
    expect(runAction).toHaveBeenCalledTimes(1);
    await act(async () => submit.click());
    expect(uploadCover).toHaveBeenCalledTimes(2);
    expect(uploadCover.mock.calls[1][4]).toBe(uploadCover.mock.calls[0][4]);
    expect(runAction).toHaveBeenNthCalledWith(2, 'save-course-lesson', 'course', expect.objectContaining({
      lessonId: 'new-lesson', status: 'published',
    }));
    expect(host.textContent).toContain('未能确认发布结果。');
    await act(async () => submit.click());
    expect(runAction.mock.calls[2][2].requestKey).toBe(runAction.mock.calls[1][2].requestKey);
    expect(uploadCover).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem(key)).toBeNull();
    expect(host.textContent).toContain('课程和课时已发布。');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    localStorage.removeItem(key);
  }
});

it('keeps the restored video when the resume picker receives a different file', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  const onVideoChange = vi.fn();
  try {
    await act(async () => root.render(createElement(PlatformLessonVideoUpload, {
      video: { name: 'lesson.mp4', storedName: 'draft-lesson.mp4', mime: 'video/mp4', size: 10, offset: 5, lastModified: 1 },
      onVideoChange, onDuration: vi.fn(),
    })));
    const resume = [...host.querySelectorAll('button')].find(button => button.textContent === '重新选择原视频')!;
    const picker = host.querySelector('input')!;
    await act(async () => {
      resume.click();
      Object.defineProperty(picker, 'files', { value: [new File(['different'], 'other.mp4', { type: 'video/mp4' })] });
      picker.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('请选择同一个视频文件以继续上传。');
    expect(onVideoChange).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
  }
});


it('keeps an unfinished note and its timestamp when switching lessons, but never carries it to another account', async () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const course = { id: 'course', title: 'Course', data: { lessons: [
    { id: 'first', titleZh: '第一节' }, { id: 'second', titleZh: '第二节' },
  ] } };
  const render = (lessonId: string) => renderRoute(async () => root.render(createElement(PlatformDomainContent, {
    definition: { id: 'course-lesson' } as PlatformRouteDefinition, params: { id: course.id, lessonId }, entity: course,
  })));
  const note = () => host.querySelector<HTMLButtonElement>('.platform-note-start')!;
  access.user = { id: 1, uid: 1 };
  try {
    await render('first');
    host.querySelector('video')!.currentTime = 71.4;
    await act(async () => note().click());
    await act(async () => {
      const input = host.querySelector('textarea')!;
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(input, '回看此处');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await render('second');
    expect(note().getAttribute('aria-label')).toBe('在当前时间记一笔');
    await render('first');
    expect(note().textContent).toBe('继续写笔记');
    await act(async () => note().click());
    expect(host.querySelector('textarea')?.value).toBe('回看此处');
    expect(host.querySelector('form label')?.textContent).toContain('1:11');
    access.user = { id: 2, uid: 2 };
    await render('first');
    expect(note().getAttribute('aria-label')).toBe('在当前时间记一笔');
    await act(async () => note().click());
    expect(host.querySelector('textarea')?.value).toBe('');
    expect(learningRequest.mock.calls.some(([path]) => String(path).includes('/me/notes'))).toBe(false);
  } finally { await act(async () => root.unmount()); }
});

it('refreshes saved notes through GET and renders structured lesson text with language fallback', async () => {
  access.user={id:1};locale.english=true;
  const host=document.createElement('div'),root=createRoot(host);
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent,{definition:{id:'course-lesson'} as PlatformRouteDefinition,entity:{id:'first',title:'Lesson',data:{}} as PlatformEntity,params:{id:'course'},lessonStartTime:0})));
    expect(host.textContent).toContain('课时正文');
    const add = host.querySelector<HTMLButtonElement>('button[aria-label="Take a note at this moment"]')!;
    const activeVideo = host.querySelector('video')!;
    Object.defineProperty(activeVideo, 'paused', { value: false, configurable: true });
    const pause = vi.spyOn(activeVideo, 'pause').mockImplementation(() => {});
    await act(async()=>add.click());
    expect(pause).toHaveBeenCalledOnce();
    const textarea=host.querySelector('textarea')!;
    await act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(textarea,'My note');textarea.dispatchEvent(new Event('input',{bubbles:true}));});
    await act(async()=>host.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
    const reads=learningRequest.mock.calls.filter(([path])=>path==='/learning/lessons/first/state');
    expect(reads).toHaveLength(2);expect(reads.every(call=>call[2]==='GET')).toBe(true);
    const video=host.querySelector('video')!;Object.defineProperty(video,'duration',{value:120,configurable:true});
    await act(async()=>video.dispatchEvent(new Event('loadedmetadata')));expect(video.currentTime).toBe(0);
    await act(async () => window.dispatchEvent(new Event('pagehide')));
    expect(learningRequest.mock.calls).toContainEqual([
      '/me/progress/first', { positionSeconds: 0, progressBps: 5000, status: 'in_progress' },
      'PUT', undefined, undefined, true,
    ]);
  } finally {locale.english=false;await act(async()=>root.unmount());}
});


it('loads the public course directory for an anonymous direct lesson without private requests',async()=>{
 const host=document.createElement('div'),root=createRoot(host);
 try{
  await renderRoute(async () => root.render(createElement(PlatformDomainContent,{definition:{id:'course-lesson'} as PlatformRouteDefinition,entity:{id:'first',title:'Lesson',data:{}} as PlatformEntity,params:{id:'course'}})));
  const directory=host.querySelector('nav')!;expect(directory.textContent).toContain('公开课时一');expect(directory.textContent).toContain('公开课时二');expect(directory.querySelector('a[href="/platform/courses/course/learn/second"]')).not.toBeNull();expect(learningRequest).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());}
});

it('drops queued progress writes when the authenticated owner changes',async()=>{
 access.user={id:1};const host=document.createElement('div'),root=createRoot(host);let release:()=>void=()=>{};
 const pending=new Promise<void>(resolve=>{release=resolve;});
 learningRequest.mockImplementation((_path:string,_body:unknown,method:string)=>method==='PUT'?pending:Promise.resolve({progress:{positionSeconds:0,progressBps:0,status:'not_started'},notes:[],attempts:[],lessons:[]}));
 try{
  await renderRoute(async () => root.render(createElement(PlatformDomainContent,{definition:{id:'course-lesson'} as PlatformRouteDefinition,entity:{id:'first',title:'Lesson',data:{}} as PlatformEntity,params:{id:'course'}})));
  const video=host.querySelector('video')!;Object.defineProperty(video,'duration',{value:120,configurable:true});
  await act(async()=>video.dispatchEvent(new Event('pause')));
  expect(learningRequest.mock.calls.filter(call=>call[2]==='PUT')).toHaveLength(0);
  video.currentTime = 12;
  await act(async()=>video.dispatchEvent(new Event('pause')));
  video.currentTime = 25;
  await act(async()=>video.dispatchEvent(new Event('pause')));
  access.user={id:2};await act(async()=>{release();await pending;});
  const writes = learningRequest.mock.calls.filter(call=>call[2]==='PUT');
  expect(writes).toHaveLength(1);
  expect(writes[0][1]).toMatchObject({ positionSeconds: 12 });
 }finally{release();await act(async()=>root.unmount());}
});

it('keeps a cleared quiz answer empty while accepting the first option and false', async () => {
  access.user = { id: 1 };
  lessonData.mockReturnValue({ mediaId: null, quizId: 'quiz', questions: [
    { id: 'one', type: 'single_choice', promptZh: '单选', choices: ['甲', '乙'] },
    { id: 'two', type: 'boolean', promptZh: '判断' },
    { id: 'three', type: 'multiple_choice', promptZh: '多选', choices: ['正面', '顶面', '右面'] },
  ] });
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-lesson' } as PlatformRouteDefinition,
      params: { id: 'course', lessonId: 'quiz' },
      entity: { id: 'course', title: 'Course', data: { lessons: [{ id: 'quiz', titleZh: '测验' }] } },
    })));
    expect(host.querySelector('fieldset select')).toBeNull();
    const [choice, judgment, multiple] = host.querySelectorAll('fieldset');
    const single = choice.querySelector<HTMLInputElement>('input[value="0"]')!;
    const negative = judgment.querySelector<HTMLInputElement>('input[value="false"]')!;
    const checks = multiple.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
    const submit = host.querySelector<HTMLButtonElement>('form .platform-button-primary')!;
    const choose = (control: HTMLElement) => act(async () => control.click());
    await choose(single);
    await choose(negative);
    expect(submit.disabled).toBe(true);
    await choose(checks[0]);
    await choose(checks[2]);
    await choose(checks[0]);
    expect([...checks].map(input => input.checked)).toEqual([false, false, true]);
    expect(submit.disabled).toBe(false);
    for (const input of [single, negative]) {
      expect(input.checked).toBe(true);
      await choose(input.closest('fieldset')!.querySelector('button')!);
      expect(input.checked).toBe(false);
      expect(submit.disabled).toBe(true);
      await choose(input);
      expect(submit.disabled).toBe(false);
    }
  } finally { await act(async () => root.unmount()); }
});

it('lets a learner review an earlier quiz attempt without submitting a new answer', async () => {
  access.user = { id: 1 };
  locale.english = true;
  lessonData.mockReturnValue({ mediaId: null, quizId: 'quiz', questions: [{ id: 'q', type: 'boolean', promptEn: 'Question' }] });
  learningRequest.mockResolvedValue({ progress: null, notes: [], lessons: [], attempts: [
    { id: 'second', quizId: 'quiz', attemptNumber: 2, scoreBps: 10000, passed: true },
    { id: 'first', quizId: 'quiz', attemptNumber: 1, scoreBps: 0, passed: false,
      feedback: [{ questionId: 'q', selected: false, expected: true, correct: false }] },
  ] });
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-lesson' } as PlatformRouteDefinition, params: { id: 'course', lessonId: 'quiz' },
      entity: { id: 'course', title: 'Course', data: { lessons: [{ id: 'quiz', titleEn: 'Quiz' }] } },
    })));
    const answer = host.querySelector<HTMLInputElement>('fieldset input[value="true"]')!;
    await act(async () => answer.click());
    const button = host.querySelector<HTMLButtonElement>('.platform-quiz-heading [aria-haspopup="dialog"]')!;
    await act(async () => button.click());
    const dialog = document.querySelector('[role="dialog"][aria-label="Attempt history"]')!;
    const attempts = dialog.querySelectorAll<HTMLButtonElement>('ol button');
    expect(attempts).toHaveLength(2);
    expect(attempts[1].textContent).toContain('Attempt 1');
    await act(async () => attempts[1].click());
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    const status = host.querySelector('.platform-learning-panel [role="status"]')!;
    expect(status.textContent).toContain('Attempt 1');
    expect(status.querySelector('strong')?.textContent).toBe('0%');
    expect(status.textContent).toContain('Not passed');
    expect(answer.matches(':disabled')).toBe(true);
    expect(answer.checked).toBe(false);
    expect(host.querySelector<HTMLInputElement>('fieldset input[value="false"]')!.checked).toBe(true);
    expect(host.querySelector('fieldset')?.textContent).toContain('Correct answer: True');
    await act(async () => host.querySelector<HTMLButtonElement>('.platform-learning-panel .platform-form-actions button')!.click());
    expect(answer.matches(':disabled')).toBe(false);
    expect(answer.checked).toBe(true);
    expect(learningRequest.mock.calls.every(([, , method]) => method === 'GET')).toBe(true);
  } finally { locale.english = false; await act(async () => root.unmount()); }
});

it('completes a text-only lesson without requesting media and updates its directory status', async () => {
  access.user = { id: 1 };
  lessonData.mockReturnValue({ mediaId: null, bodyZh: { markdown: '## 图文讲义' } });
  let completed = false;
  learningRequest.mockImplementation(async (_path, _body, method) => {
    if (method === 'PUT') completed = true;
    return { progress: completed ? { status: 'completed', progressBps: 10000, positionSeconds: 0 } : null, lessons: [], notes: [], attempts: [] };
  });
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-lesson' } as PlatformRouteDefinition,
      params: { id: 'course', lessonId: 'reading' },
      entity: { id: 'course', title: 'Course', data: { lessons: [{ id: 'reading', titleZh: '图文' }] } },
    })));
    expect(host.querySelector('.platform-prose h2')?.textContent).toBe('图文讲义');
    const add = Array.from(host.querySelectorAll('button')).find(button => button.textContent === '添加笔记')!;
    await act(async () => add.click());
    expect(host.querySelector('form label')?.textContent).not.toContain('0:00');
    expect(host.querySelector<HTMLButtonElement>('form button[type=submit]')?.disabled).toBe(true);
    await act(async () => host.querySelector<HTMLButtonElement>('form button[type=button]')!.click());
    expect(load).not.toHaveBeenCalled();
    const complete = Array.from(host.querySelectorAll('button')).find(button => button.textContent === '完成本节学习')!;
    await act(async () => complete.click());
    expect(learningRequest).toHaveBeenCalledWith('/me/progress/reading', {
      positionSeconds: 0, progressBps: 10000, status: 'completed',
    }, 'PUT');
    expect(host.querySelector('nav [aria-current="step"] small')?.textContent).toBe('已完成');
    expect(complete.disabled).toBe(true);
  } finally { await act(async () => root.unmount()); }
});

it('keeps the same player when time-based renewal changes the signed URL', async () => {
  vi.useFakeTimers();
  const host = document.createElement('div'), root = createRoot(host);
  const first = { mediaId: 'id', mimeType: 'video/mp4', accessUrl: '/original', expiresAt: new Date(Date.now() + 90_000).toISOString() };
  load.mockResolvedValueOnce(first).mockResolvedValue({ ...first, accessUrl: '/renewed', expiresAt: new Date(Date.now() + 3_000_000).toISOString() });
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-lesson' } as PlatformRouteDefinition,
      params: { id: 'course', lessonId: 'first' },
      entity: { id: 'course', title: 'Course', data: { lessons: [{ id: 'first', titleZh: 'Lesson' }] } },
    })));
    const video = host.querySelector('video')!;
    await act(async () => {
      video.currentTime = 31;
      video.playbackRate = 1.5;
      video.volume = 0.4;
      video.muted = true;
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(load).toHaveBeenCalledTimes(2);
    expect(host.querySelector('video')).toBe(video);
    expect(video.getAttribute('src')).toBe('/renewed');
    await act(async () => video.dispatchEvent(new Event('loadedmetadata')));
    expect([video.currentTime, video.playbackRate, video.volume, video.muted]).toEqual([31, 1.5, 0.4, true]);
  } finally { await act(async () => root.unmount()); vi.useRealTimers(); }
});

it.each(['paid', 'fulfilled'])('links a %s course order straight to the classroom', async status => {
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'order-detail' } as PlatformRouteDefinition,
      params: { id: 'order' },
      entity: { id: 'order', title: 'Order', data: { status, items: [
        { id: 'course-line', sellableType: 'course', courseId: 'course-1', learningLessonId: 'lesson-1', quantity: 1 },
        { id: 'membership-line', sellableType: 'platform_membership', quantity: 1 },
      ] } },
    })));
    expect([...host.querySelectorAll('a.platform-button-primary')].map(link => link.getAttribute('href')))
      .toEqual(['/platform/courses/course-1/learn/lesson-1', '/platform/account/courses']);
  } finally { await act(async () => root.unmount()); }
});

it('opens the selected classroom note for editing only if it belongs to the loaded lesson', async () => {
  access.user = { id: 1, uid: 1 };
  const host = document.createElement('div');
  const root = createRoot(host);
  const previous = window.location.href;
  learningRequest.mockResolvedValue({
    progress: null, lessons: [], attempts: [],
    notes: [{ id: 'a', body: '第一条', positionSeconds: 7 }, { id: 'b', body: '第二条', positionSeconds: 85 }],
  });
  const render = async (id: string) => {
    window.history.replaceState(null, '', `/zh/platform/courses/course/learn/first#edit-note-${id}`);
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      key: id, definition: { id: 'course-lesson' } as PlatformRouteDefinition,
      entity: { id: 'first', title: 'Lesson', data: {} } as PlatformEntity, params: { id: 'course' },
    })));
  };
  try {
    await render('missing');
    expect(host.querySelector('textarea')).toBeNull();
    await render('b');
    expect(host.querySelector('textarea')?.value).toBe('第二条');
    expect(host.querySelector('.platform-classroom-notepad')?.textContent).toContain('1:25');
    expect(learningRequest.mock.calls.some(([path]) => String(path).includes('/me/notes'))).toBe(false);
  } finally {
    await act(async () => root.unmount());
    window.history.replaceState(null, '', previous);
  }
});

it('shows all assignments in the current lesson with the progress and link for each version', async () => {
  access.user = { id: 5, uid: 5 };
  const host = document.createElement('div'), root = createRoot(host);
  const task = { eventId: '333', targetCount: 5, maxMs: 20000 };
  const row = { courseId: 'course', lessonId: 'first', titleZh: '十字', timerTask: task, attemptCount: 1, qualifiedCount: 1, completed: false };
  lessonData.mockReturnValue({ mediaId: 'media', timerTasks: [task, task], timerTask: task });
  learningRequest.mockImplementation(async path => path.endsWith('/timer-task?all=1') ? {
    items: [{ ...row, taskVersion: 'a' }, { ...row, taskVersion: 'b', qualifiedCount: 3, attemptCount: 4 }],
  } : { progress: { positionSeconds: 0, progressBps: 0, status: 'in_progress' }, notes: [], attempts: [], lessons: [] });
  try {
    await renderRoute(async () => root.render(createElement(PlatformDomainContent, {
      definition: { id: 'course-lesson' } as PlatformRouteDefinition,
      entity: { id: 'course', title: 'Course', data: { lessons: [{ id: 'first', titleZh: '十字' }] } },
      params: { id: 'course', lessonId: 'first' },
    })));
    const list = host.querySelector('.platform-classroom-task')!;
    expect([...list.querySelectorAll('progress')].map(item => item.value)).toEqual([1, 3]);
    expect([...list.querySelectorAll('a')].map(item => item.getAttribute('href'))).toEqual([
      '/timer?event=333&lessonTask=first&taskVersion=a', '/timer?event=333&lessonTask=first&taskVersion=b',
    ]);
  } finally {
    await act(async () => root.unmount());
    localStorage.removeItem('cuberoot:platform:last-task-lesson:u5');
  }
});


it('restores an uploaded draft without a File, enabling chapter and cover controls without re-upload', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  const onVideoElement = vi.fn(), onDuration = vi.fn();
  try {
    await act(async () => root.render(createElement(PlatformLessonVideoUpload, {
      courseId: 'course',
      video: { name: 'test.mp4', storedName: 'original-test.mp4', size: 24576, offset: 24576, mime: 'video/mp4', nodeId: 'uploaded', lastModified: 1 },
      onVideoElement, onDuration, onVideoChange: vi.fn(),
    })));
    expect(draftPreview).toHaveBeenCalledWith('course', 'uploaded', expect.any(AbortSignal));
    expect(host.textContent).toContain('24 KB');
    const video = host.querySelector('video')!;
    expect(video.getAttribute('src')).toBe('/v1/draft/preview');
    expect(onVideoElement).toHaveBeenCalledWith(video);
    Object.defineProperty(video, 'duration', { value: 8 });
    await act(async () => video.dispatchEvent(new Event('loadedmetadata')));
    expect(onDuration).toHaveBeenCalledWith(8);
    expect(uploadSession).not.toHaveBeenCalled();
  } finally { await act(async () => root.unmount()); }
});

it('can replace an unavailable completed upload with the same file without reusing its stale node', async () => {
  const host = document.createElement('div'), root = createRoot(host);
  draftPreview.mockRejectedValueOnce(new Error('missing'));
  uploadSession.mockResolvedValueOnce({ id: 'fresh-upload', nodeId: 'fresh-node', receivedBytes: 3 });
  const onVideoChange = vi.fn();
  try {
    await act(async () => root.render(createElement(PlatformLessonVideoUpload, {
      courseId: 'course', onVideoChange, onDuration: vi.fn(),
      video: { name: 'old.mp4', storedName: 'stale-name.mp4', size: 3, offset: 3, mime: 'video/mp4', nodeId: 'missing', lastModified: 1 },
    })));
    expect(host.textContent).toContain('重新加载预览');
    const input = host.querySelector('input')!;
    const file = new File(['abc'], 'old.mp4', { type: 'video/mp4', lastModified: 1 });
    Object.defineProperty(input, 'files', { value: [file] });
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
    expect(uploadSession).toHaveBeenCalledOnce();
    expect(uploadSession.mock.calls[0][0].name).not.toBe('stale-name.mp4');
    expect(onVideoChange).toHaveBeenLastCalledWith(expect.objectContaining({ nodeId: 'fresh-node' }), true);
  } finally { await act(async () => root.unmount()); }
});

it.each([true, false])('syncs assignment progress between the outline and the entitled lesson (isPublic=%s)', async isPublic => {
  access.user = { id: 5, uid: 5 };
  const host = document.createElement('div'), root = createRoot(host);
  const task = { eventId: '333', targetCount: 5, maxMs: 10000, minTps: 3 };
  const row = { isPublic, courseId: 'course', lessonId: 'first', titleZh: '练习课', timerTask: task, attemptCount: 2, qualifiedCount: 2, completed: false };
  const items = [{ ...row, taskVersion: 'a' }, { ...row, taskVersion: 'b' }];
  lessonData.mockReturnValue({ mediaId: 'media', timerTasks: [task, task] });
  learningRequest.mockImplementation(async path => path === '/me/lesson-tasks'
    ? { items: [...items, { ...row, courseId: 'other', taskVersion: 'c' }] }
    : path.endsWith('/timer-task?all=1') ? { items }
      : { progress: { positionSeconds: 0, progressBps: 0, status: 'in_progress' }, notes: [], attempts: [], lessons: [] });
  const entity = { id: 'course', title: 'Course', data: {
    isPublic, lessonAccess: [{ id: 'first' }], lessons: [{ id: 'first', titleZh: '练习课', accessScope: 'entitled' }],
  } };
  const render = (id: string) => renderRoute(async () => root.render(createElement(PlatformDomainContent, {
    definition: { id } as PlatformRouteDefinition, entity, params: { id: 'course', lessonId: 'first' },
  })));
  try {
    await render('course-detail');
    expect(host.querySelectorAll('.platform-course-lesson-rows .platform-task-row')).toHaveLength(2);
    expect(host.querySelector('.platform-course-lesson-rows .platform-task-meter')?.textContent).toContain('已达标 2 / 5 把');
    Object.assign(items[0], { completed: true, completionMethod: 'manual' });
    await act(async () => notifyHomework());
    expect(host.querySelector('.platform-task-complete')?.textContent).toContain('已手动完成');
    await render('course-lesson');
    expect(host.querySelector('.platform-classroom-task .platform-task-complete')?.textContent).toContain('已手动完成');
    Object.assign(items[1], { completed: true, qualifiedCount: 5, attemptCount: 6, completionMethod: 'automatic' });
    await act(async () => notifyHomework());
    const list = host.querySelector('.platform-classroom-task')!;
    expect([...list.querySelectorAll('progress')].map(item => item.value)).toEqual([2, 5]);
    expect(list.querySelector('.study-task-count')?.textContent).toBe('已完成 2 / 2 项');
  } finally {
    await act(async () => root.unmount());
    localStorage.removeItem('cuberoot:platform:last-task-lesson:u5');
  }
});

it('dismisses shortcuts only for a full backdrop press, including after reopening', async () => {
  HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
  HTMLDialogElement.prototype.close ??= function () { this.open = false; };
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(LessonVideoPlayer, { src: '/test', onError: vi.fn(), onLoadedMetadata: vi.fn() })));
    for (let n = 0; n < 2; n++) {
      await act(async () => { document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: '?' })); });
      const dialog = host.querySelector<HTMLDialogElement>('dialog')!;
      dialog.getBoundingClientRect = () => new DOMRect(50, 50, 200, 200);
      const press = (element: Element, x: number) => {
        element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: x, clientY: x }));
        dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 5, clientY: 5 }));
      };
      await act(async () => press(dialog.querySelector('h2')!, 100));
      await act(async () => press(dialog, 51));
      expect(dialog.isConnected).toBe(true);
      await act(async () => press(dialog, 5));
      expect(dialog.isConnected).toBe(false);
    }
  } finally { await act(async () => root.unmount()); host.remove(); }
});
