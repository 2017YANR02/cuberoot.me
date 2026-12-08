// @vitest-environment jsdom
import { normalizeTeacherProfileLayout } from '@cuberoot/shared/platform';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { expect, it, vi } from 'vitest';
import type { TeacherDirectoryEntry } from '@/lib/teacher-directory-api';

const mocks = vi.hoisted(() => ({ publicEntries: vi.fn(), ownedEntries: vi.fn(), profile: vi.fn(), resources: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }), notFound: () => { throw new Error('Not found'); }, usePathname: () => '/zh/platform/teachers/1' }));
vi.mock('@/components/platform/PlatformRouteView', () => ({ PlatformRouteView: () => { throw new Error('Unexpected generic route'); } }));
vi.mock('@/lib/platform-metadata', () => ({ platformPageMetadata: () => ({}), teacherProfileJsonLd: () => ({ '@type': 'Person' }) }));
vi.mock('@/lib/teacher-profile-data', () => ({ getTeacherProfile: mocks.profile, getTeacherProfileResources: mocks.resources }));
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
    entry(1, '公开讲师 · 桥式', { specialtiesZh: ['初级', '桥式', '三阶', 'CMLL', '左桥'], locationZh: '上海',
      images: [
        { id: 1, url: '/teaching.png', kind: 'teaching', captionZh: '', captionEn: '' },
        { id: 2, url: '/portrait.png', kind: 'portrait', captionZh: '', captionEn: '' },
      ] }), entry(2, '隐藏讲师', { isVisible: false }),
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
    expect([...host.querySelectorAll('.platform-course-catalog-grid .platform-course-card h2')].map(node => node.textContent)).toEqual(['公开讲师']);
    expect(host.querySelector('.platform-course-card-cover img')?.getAttribute('src')).toBe('/portrait.png');
    expect([...host.querySelectorAll('.platform-course-card-label')].map(node => node.textContent)).toEqual(['三阶', '桥式', 'CMLL', '+2']);
    expect(host.querySelector('.platform-catalog-verified')?.getAttribute('aria-label')).toBe('认证讲师');
    expect(host.querySelector('.platform-catalog-instructor-facts')?.textContent).toBe('线上及线下上海');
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

it('renders a sparse public instructor profile on the server', async () => {
  mocks.profile.mockResolvedValue(entry(1, '公开讲师', { descriptionZh: '真实教学经历' }));
  mocks.resources.mockResolvedValue({ courses: [], scripts: [] });
  mocks.ownedEntries.mockResolvedValue([]);
  const host = document.createElement('div'), root = createRoot(host);
  try {
    const page=await PlatformSubpage({params:Promise.resolve({segments:['teachers','1']})});
    const tree=createElement(NuqsTestingAdapter, null,page);
    const firstPaint=renderToString(tree);
    expect(firstPaint).toContain('真实教学经历');
    expect(firstPaint).toContain('application/ld+json');
    await act(async () => root.render(tree));
    expect(host.querySelector('h1')?.textContent).toBe('公开讲师');
    expect(host.querySelector('#identity .identity-name-line h1 + .identity-byline')).not.toBeNull();
    expect(host.querySelector('#identity .identity-card-frame')?.getAttribute('data-badge')).toBe('icon');
    expect(host.querySelector('.teacher-profile-lead')?.textContent).toBe('真实教学经历');
    expect([...host.querySelectorAll('[data-profile-section]')].map(node => node.id)).toEqual(['identity', 'about']);
    expect(host.querySelector('.teacher-profile-index')).toBeNull();
    expect(host.querySelector('.teacher-profile-primary')).toBeNull();
    expect(host.querySelector('.teacher-profile-edit')).toBeNull();
  } finally { await act(async () => root.unmount()); }
});

it('shows only populated sections in the default grid and keeps contact values apart from social links', async () => {
  mocks.profile.mockResolvedValue({
    ...entry(1, '公开讲师', { descriptionZh: '公开教学介绍', website: 'https://example.com/teacher',
      contacts: { wechat: 'demo-teacher', email: 'demo@example.test', youtube: 'https://example.com/video', other: '课前预约' } }),
    experience: '私密教学经历', achievements: '私密成果', contact: '私密审核联系方式',
  });
  mocks.resources.mockResolvedValue({
    courses: [{ id: 'cube', titleZh: '三阶练习', titleEn: '3×3 practice', enrollmentMode: 'free', lessonCount: 2 }],
    scripts: [{ id: 8, teacherEntryId: 1, isVisible: true, titleZh: '直播预备', titleEn: 'Livestream prep' }],
  });
  const page = await PlatformSubpage({ params: Promise.resolve({ segments: ['teachers', '1'], lang: 'zh' }) });
  const host = document.createElement('div'), root = createRoot(host);
  try {
    await act(async () => root.render(createElement(NuqsTestingAdapter, null, page)));
    expect(host.querySelector('.teacher-profile-index')).toBeNull();
    expect([...host.querySelectorAll('[data-profile-section]')].map(node => node.id)).toEqual(['identity', 'about', 'courses', 'scripts', 'contact']);
    const contact = host.querySelector('#contact')!;
    expect(contact.querySelector('.bento-read-more')).toBeNull();
    expect(contact.querySelector('.teacher-contact-methods h3')?.textContent).toBe('咨询方式');
    expect(contact.querySelector('.teacher-contact-links h3')?.textContent).toBe('关注与主页');
    expect(contact.querySelector('.teacher-profile-contact-value')?.textContent).toBe('demo-teacher');
    expect(contact.querySelector('a[href="mailto:demo@example.test"]')?.textContent).toBe('demo@example.test');
    expect(contact.querySelector('a[href="https://example.com/teacher"]')).not.toBeNull();
    expect(contact.querySelector('a[href="https://example.com/video"]')?.textContent).toBe('YouTube');
    expect(contact.querySelector('.teacher-profile-contact-note')?.textContent).toBe('课前预约');
    expect(host.textContent).not.toMatch(/私密教学经历|私密成果|私密审核联系方式/);
  } finally { await act(async () => root.unmount()); }
});

it('uses page defaults while preserving borderless mode and authored blocks from an older template', async () => {
  mocks.profile.mockResolvedValue(entry(1, '公开讲师', {
    descriptionZh: '公开教学介绍',
    contacts: { email: 'demo@example.test' },
    profileLayout: normalizeTeacherProfileLayout({ template: 'portfolio', pageStyle: { surface: 'seamless', preset: 'glass', density: 'airy', radius: 'round', accent: 'forest' },
      blocks: [{ kind: 'action', id: 'class', titleZh: '预约课堂', titleEn: '',
      bodyZh: '查看课表再选择时间。', bodyEn: '', labelZh: '查看课表', href: '/platform/courses' }, { kind: 'about' }] }),
  }));
  mocks.resources.mockResolvedValue({ courses: [], scripts: [] });
  const page = await PlatformSubpage({ params: Promise.resolve({ segments: ['teachers', '1'] }) });
  const host = document.createElement('div');
  host.innerHTML = renderToString(createElement(NuqsTestingAdapter, null, page));
  const profilePage = host.querySelector('.teacher-profile');
  expect(profilePage?.getAttribute('data-template')).toBe('bento');
  expect(profilePage?.getAttribute('data-surface')).toBe('seamless');
  for (const option of ['preset', 'density', 'radius', 'accent']) {
    expect(profilePage?.hasAttribute(`data-${option}`)).toBe(false);
  }
  expect([...host.querySelectorAll('[data-profile-section]')].map(node => node.id)).toEqual(['identity', 'profile-block-class', 'about']);
  expect(host.querySelector('#profile-block-class a')?.getAttribute('href')).toBe('/platform/courses');
  expect(host.textContent).not.toContain('demo@example.test');
});

it('publishes the saved display mode while retaining the other layout', async () => {
  const profile = entry(1, '公开讲师', { descriptionZh: '讲师简介', contacts: { email: 'teacher@example.test' } });
  const blocks = [{ kind: 'story' as const, id: 'studio', titleZh: '工作室故事', titleEn: '', bodyZh: '', bodyEn: '' }];
  mocks.resources.mockResolvedValue({ courses: [], scripts: [] });
  const host = document.createElement('div');
  for (const displayMode of ['classic', 'canvas'] as const) {
    mocks.profile.mockResolvedValue({ ...profile, profileLayout: { template: 'bento', blocks, displayMode } });
    const page = await PlatformSubpage({ params: Promise.resolve({ segments: ['teachers', '1'], lang: 'zh' }) });
    host.innerHTML = renderToString(createElement(NuqsTestingAdapter, null, page));
    expect(host.querySelector('h1')?.textContent).toBe('公开讲师');
    if (displayMode === 'classic') {
      expect(host.querySelector('.directory-description')?.textContent).toBe('讲师简介');
      expect(host.querySelector('a[href="mailto:teacher@example.test"]')).not.toBeNull();
      expect(host.textContent).not.toContain('工作室故事');
    } else {
      expect(host.querySelector('.teacher-bento-grid')?.textContent).toContain('工作室故事');
      expect(host.querySelector('.directory-entry')).toBeNull();
    }
  }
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

it('labels embedded media and previews direct videos without altering authored fragments', async () => {
  const custom = { titleZh: '嵌入内容', titleEn: '', bodyZh: '嵌入说明', bodyEn: '', kind: 'embed' as const };
  mocks.profile.mockResolvedValue(entry(1, '公开讲师', { profileLayout: {
    template: 'bento', blocks: [
      { ...custom, id: 'video', source: 'https://example.test/video.mp4?size=large' },
      { ...custom, id: 'clip', source: 'https://example.test/clip.webm#t=3,8' },
      { ...custom, id: 'music', source: 'https://example.test/music.mp3' },
      { ...custom, id: 'github', source: 'octocat' },
    ],
  } }));
  mocks.resources.mockResolvedValue({ courses: [], scripts: [] });
  const page = await PlatformSubpage({ params: Promise.resolve({ segments: ['teachers', '1'], lang: 'zh' }) });
  const host = document.createElement('div');
  host.innerHTML = renderToString(createElement(NuqsTestingAdapter, null, page));
  expect(host.querySelector('.teacher-profile')?.getAttribute('data-corner-shape')).toBe('native');
  expect(host.querySelector('#profile-block-video .teacher-card')?.getAttribute('data-embed-type')).toBe('video');
  expect(host.querySelector('#profile-block-video video')?.getAttribute('src')).toBe('https://example.test/video.mp4?size=large#t=0.001');
  expect(host.querySelector('#profile-block-video video')?.hasAttribute('controls')).toBe(false);
  expect(host.querySelector('#profile-block-clip video')?.getAttribute('src')).toBe('https://example.test/clip.webm#t=3,8');
  const audio = host.querySelector('#profile-block-music [data-embed-type="audio"]');
  expect([...audio!.children].map(child => child.className)).toEqual(['teacher-card-copy', 'teacher-card-media']);
  expect(host.querySelector('#profile-block-github [data-embed-type="github"] .bento-contributions')).not.toBeNull();
});

const courseChoices = [
  { id: '60100000-0000-4000-8000-000000000001', titleZh: '三阶入门', titleEn: 'First 3×3 Solve' },
  { id: '60100000-0000-4000-8000-000000000002', titleZh: '底层十字练习', titleEn: 'Cross Practice' },
] as const;

it.each([
  { choice: undefined, titles: ['三阶入门', '底层十字练习'] },
  { choice: courseChoices[1].id, titles: ['底层十字练习'] },
  { choice: '60100000-0000-4000-8000-000000000003', titles: [] },
])('shows only the selected course in the teacher’s published feed ($choice)', async ({ choice, titles }) => {
  mocks.profile.mockResolvedValue(entry(1, '公开讲师', {
    profileLayout: { template: 'bento', blocks: [{ kind: 'courses', courseId: choice }] },
  }));
  mocks.resources.mockResolvedValue({ courses: [...courseChoices], scripts: [] });
  const page = await PlatformSubpage({ params: Promise.resolve({ segments: ['teachers', '1'], lang: 'zh' }) });
  const host = document.createElement('div');
  host.innerHTML = renderToString(createElement(NuqsTestingAdapter, null, page));

  expect([...host.querySelectorAll('#courses .platform-course-card-title')].map(element => element.textContent)).toEqual(titles);
  expect(Boolean(host.querySelector('#courses'))).toBe(titles.length > 0);
  expect(host.querySelector('#courses .teacher-profile-courses')?.hasAttribute('data-single') ?? false).toBe(titles.length === 1);
});

it('keeps a valid course choice when normalizing a saved layout', () => {
  const courseId = 'C0100000-0000-4000-8000-000000000001';
  const layout = { template: 'bento', blocks: [{ kind: 'courses', courseId }] };
  expect(normalizeTeacherProfileLayout(layout)?.blocks).toEqual([{ kind: 'courses', courseId: courseId.toLowerCase() }]);
  expect(normalizeTeacherProfileLayout({ ...layout, blocks: [{ kind: 'courses', courseId: 'course-slug' }] })).toBeNull();
});
