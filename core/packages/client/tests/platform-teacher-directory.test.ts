// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { expect, it, vi } from 'vitest';
import type { TeacherDirectoryEntry } from '@/lib/teacher-directory-api';

const mocks = vi.hoisted(() => ({ publicEntries: vi.fn(), ownedEntries: vi.fn() }));
vi.mock('next/navigation', () => ({ notFound: () => { throw new Error('Not found'); } }));
vi.mock('@/components/platform/PlatformRouteView', () => ({ PlatformRouteView: () => { throw new Error('Unexpected generic route'); } }));
vi.mock('@/lib/platform-metadata', () => ({ platformPageMetadata: () => ({}) }));
vi.mock('@/lib/teacher-directory-api', async original => ({ ...await original<object>(), fetchTeacherDirectory: mocks.publicEntries, fetchMyTeacherDirectory: mocks.ownedEntries }));
vi.mock('@/lib/teacher-live-scripts-api', () => ({ fetchTeacherLiveScripts: async () => [] }));
vi.mock('@/lib/auth-store', () => ({ useOwnerKey: () => 'user-1', useIsAdmin: () => true }));
vi.mock('@/i18n/tr', () => ({ tr: ({ zh }: { zh: unknown }) => zh, useLang: () => 'zh' }));
vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/components/AppLink', () => ({ default: ({ href, className, children }: React.ComponentProps<'a'>) => createElement('a', { href, className }, children) }));
vi.mock('@/components/BackHome', () => ({ default: () => null }));
vi.mock('@/components/PersonLink', () => ({ default: () => null }));
vi.mock('@/components/platform/PlatformTeacherCourses', () => ({ PlatformTeacherCourses: () => null }));

import TeachersPage from '@/app/[lang]/teachers/page';
import PlatformSubpage from '@/app/[lang]/platform/[...segments]/page';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function entry(id: number, nameZh: string, overrides: Partial<TeacherDirectoryEntry> = {}): TeacherDirectoryEntry {
  return { id, nameZh, nameEn: '', kind: 'teacher', instructorStatus: 'active', isVisible: true, isCurated: false,
    locationZh: '', locationEn: '', specialtiesZh: [], specialtiesEn: [], teachingMode: 'both', descriptionZh: '', descriptionEn: '',
    contacts: {}, website: '', wcaId: '', images: [], createdAt: '', updatedAt: '', ...overrides };
}

it('keeps the Platform instructor catalog public and read-only even for a signed-in administrator', async () => {
  mocks.publicEntries.mockResolvedValue([
    entry(1, '公开讲师'), entry(2, '隐藏讲师', { isVisible: false }),
    entry(3, '未认证讲师', { instructorStatus: 'unverified' }), entry(4, '公开机构', { kind: 'organization' }),
  ]);
  mocks.ownedEntries.mockResolvedValue([entry(5, '本人隐藏资料', { isVisible: false })]);
  const host = document.createElement('div'), root = createRoot(host);
  try {
    const page = await PlatformSubpage({params:Promise.resolve({segments:['teachers']})});
    const tree = createElement(NuqsTestingAdapter, null, page);
    const firstPaint=renderToString(tree);
    expect(firstPaint).toContain('teachers-page--platform');
    expect(firstPaint).not.toContain('teachers-hero');
    expect(firstPaint).not.toContain('魔方老师与机构');
    expect(firstPaint).toContain('platform-toolbar');
    await act(async () => root.render(tree));
    expect(host.querySelector('.platform-route-header h1:not(.sr-only)')?.textContent).toBe('全部讲师');
    expect([...host.querySelectorAll('.platform-course-grid .platform-course-card h2')].map(node => node.textContent)).toEqual(['公开讲师']);
    expect(host.querySelector('.platform-course-catalog-grid')).toBeNull();
    expect(host.querySelector('.platform-course-card-link')?.getAttribute('href')).toBe('/platform/teachers/1');
    expect(host.querySelector('.directory-entry')).toBeNull();
    expect(mocks.ownedEntries).not.toHaveBeenCalled();
    expect(host.querySelector('.teachers-hero-actions')).toBeNull();
    expect(host.querySelector('.platform-catalog-result-count')?.textContent).toBe('共 1 位讲师');
    expect(host.querySelector('.directory-owner-actions')).toBeNull();
  } finally { await act(async () => root.unmount()); }
});

it('combines catalog search with teaching mode, location and specialty from the URL and clears them together', async () => {
  const roux = { locationZh: '上海', locationEn: 'Shanghai', specialtiesZh: ['桥式'], specialtiesEn: ['Roux'] };
  mocks.publicEntries.mockResolvedValue([
    entry(1, '刘教练', { ...roux, teachingMode: 'online' }),
    entry(2, '刘老师', { ...roux, teachingMode: 'both' }),
    entry(3, '刘讲师', { ...roux, locationZh: '北京', locationEn: 'Beijing', teachingMode: 'online' }),
    entry(4, '刘导师', { ...roux, specialtiesZh: ['层先法'], specialtiesEn: ['Layer by layer'], teachingMode: 'online' }),
    entry(5, '张老师', { ...roux, teachingMode: 'online' }),
  ]);
  const host = document.createElement('div'), root = createRoot(host);
  const onUrlUpdate = vi.fn();
  try {
    const page = await PlatformSubpage({ params: Promise.resolve({ segments: ['teachers'] }) });
    await act(async () => root.render(createElement(NuqsTestingAdapter, {
      searchParams: { q: '刘', teachingMode: 'online', location: 'shanghai', specialty: 'roux' },
      hasMemory: true, onUrlUpdate, children: page,
    })));
    const toolbar = host.querySelector('.platform-catalog-toolbar');
    expect(toolbar?.querySelector<HTMLInputElement>('.search-input--icon input[type="search"]')?.value).toBe('刘');
    expect(toolbar?.querySelector('[aria-label="授课方式"]')?.textContent).toBe('线上教学');
    expect(toolbar?.querySelector('[aria-label="地点"]')?.textContent).toBe('上海');
    expect([...host.querySelectorAll('.platform-course-card h2')].map(node => node.textContent)).toEqual(['刘教练']);
    expect(host.querySelector('.platform-catalog-result-count')?.textContent).toBe('找到 1 位讲师');

    await act(async () => toolbar?.querySelector<HTMLButtonElement>('.platform-button')?.click());
    expect(host.querySelectorAll('.platform-course-card h2')).toHaveLength(5);
    expect(host.querySelector('.platform-catalog-result-count')?.textContent).toBe('共 5 位讲师');
    expect(onUrlUpdate.mock.lastCall?.[0].searchParams.toString()).toBe('');
  } finally { await act(async () => root.unmount()); }
});

it('opens a full public instructor profile without exposing management actions', async () => {
  mocks.publicEntries.mockResolvedValue([entry(1, '公开讲师', { descriptionZh: '真实教学经历' }), entry(2, '其他讲师')]);
  const host = document.createElement('div'), root = createRoot(host);
  try {
    const page=await PlatformSubpage({params:Promise.resolve({segments:['teachers','1']})});
    const tree=createElement(NuqsTestingAdapter, null,page);
    const firstPaint=renderToString(tree);
    expect(firstPaint).toContain('teachers-page--platform');
    expect(firstPaint).not.toContain('teachers-hero');
    await act(async () => root.render(tree));
    expect([...host.querySelectorAll('.directory-entry h2')].map(node => node.textContent)).toEqual(['公开讲师']);
    expect(host.querySelector('.directory-description')?.textContent).toBe('真实教学经历');
    expect(host.querySelector('.directory-owner-actions')).toBeNull();
    expect(host.querySelector('.platform-instructor-card')).toBeNull();
  } finally { await act(async () => root.unmount()); }
});

it('offers one next step when there are no public instructors to search', async () => {
  mocks.publicEntries.mockResolvedValue([entry(1, '隐藏讲师', { isVisible: false })]);
  const host = document.createElement('div'), root = createRoot(host);
  try {
    const page = await PlatformSubpage({ params: Promise.resolve({ segments: ['teachers'] }) });
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, page)));
    expect(host.querySelector('.platform-toolbar')).toBeNull();
    expect([...host.querySelectorAll('.platform-teacher-empty a')].map(link => link.getAttribute('href'))).toEqual(['/platform/courses']);
  } finally { await act(async () => root.unmount()); }
});

it('keeps the standalone directory interface on its original route', async () => {
  mocks.publicEntries.mockResolvedValue([entry(4,'机构',{kind:'organization'})]);
  mocks.ownedEntries.mockResolvedValue([entry(5,'本人资料',{isVisible:false})]);
  const host=document.createElement('div'),root=createRoot(host);
  const tree=createElement(NuqsTestingAdapter,null,createElement(TeachersPage));
  try {
    expect(renderToString(tree)).toContain('魔方老师与机构');
    await act(async()=>root.render(tree));
    expect(host.querySelector('.teachers-hero')).not.toBeNull();
    expect(host.querySelector('.directory-toolbar')).not.toBeNull();
    expect(host.textContent).toContain('本人资料');
  } finally {await act(async()=>root.unmount());}
});
