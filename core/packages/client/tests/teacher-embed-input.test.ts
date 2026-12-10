import { describe, expect, it } from 'vitest';
import { normalizeTeacherProfileLayout, teacherWidgetSource, type TeacherProfileCustomBlock } from '@cuberoot/shared/platform';
import { isPlainTeacherEditorEnter, parseTeacherEmbedInput, replaceTeacherEmbedSource, teacherEmbedPrefill } from '@/lib/teacher-embed-input';
import { localEmbedPlaces } from '@/lib/teacher-embed-places';

describe('teacher widget sources', () => {
  it.each([
    'https://bilibili.com/video/BV1xx411c7mD',
    'https://www.bilibili.com/video/BV1xx411c7mD',
    'https://m.bilibili.com/video/BV1xx411c7mD',
    'https://b23.tv/abc123',
  ])('uses a Bilibili cover link for %s', href => {
    expect(teacherWidgetSource(href)).toMatchObject({ type: 'embed', media: 'video', provider: 'bilibili', href });
  });

  it.each([
    'https://www.douyin.com/video/123',
    'https://www.douyin.com/note/456',
    'https://m.iesdouyin.com/share/video/789',
    'https://v.douyin.com/abc123/',
  ])('uses a Douyin cover link for %s', href => {
    expect(teacherWidgetSource(href)).toMatchObject({ type: 'embed', media: 'video', provider: 'douyin', href });
  });

  it.each([
    ['https://youtu.be/dQw4w9WgXcQ', 'video', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
    ['https://vimeo.com/12345', 'video', 'https://player.vimeo.com/video/12345'],
    ['https://open.spotify.com/track/abc123', 'audio', 'https://open.spotify.com/embed/track/abc123'],
    ['https://music.apple.com/us/album/record/123?i=456', 'audio', 'https://embed.music.apple.com/us/album/record/123?i=456'],
    ['https://soundcloud.com/user/song', 'audio', 'https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fuser%2Fsong'],
  ])('recognizes %s', (href, media, src) => {
    expect(teacherWidgetSource(href)).toMatchObject({ type: 'embed', media, src });
  });

  it.each([
    '31.23, 121.47', '31.23，121.47', '31.23 121.47',
    'https://www.google.com/maps/@31.23,121.47,15z',
    'https://www.google.com/maps?q=31.23%2C121.47',
    'https://maps.google.com/?ll=31.23,121.47',
    'https://maps.apple.com/?ll=31.23,121.47',
    'https://maps.apple.com/?q=31.23,121.47',
    'https://www.openstreetmap.org/#map=15/31.23/121.47',
    'https://www.openstreetmap.org/?mlat=31.23&mlon=121.47',
  ])('recognizes map coordinates in %s', value => {
    expect(teacherWidgetSource(value)).toMatchObject({ type: 'map', coordinates: [31.23, 121.47] });
  });

  it('validates coordinate bounds and exact provider hosts', () => {
    expect(teacherWidgetSource('91, 20')).toBeNull();
    expect(teacherWidgetSource('https://www.bilibili.com.evil.test/video/BV1xx411c7mD')).toMatchObject({ type: 'link' });
    expect(teacherWidgetSource('https://v.douyin.com@evil.test/abc')).toBeNull();
  });
});

describe('smart paste', () => {
  it('extracts the link and optional title from share text', () => {
    expect(parseTeacherEmbedInput('【三阶教程】https://b23.tv/abc123。')).toMatchObject({
      value: 'https://b23.tv/abc123', title: '三阶教程', source: { provider: 'bilibili' },
    });
  });

  it.each([
    ['www.bilibili.com/video/BV1xx411c7mD', 'https://www.bilibili.com/video/BV1xx411c7mD'],
    ['youtu.be/dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ'],
    ['cuberoot.me', 'https://cuberoot.me'],
    ['http://cuberoot.me', 'https://cuberoot.me'],
  ])('adds HTTPS to %s', (raw, value) => expect(parseTeacherEmbedInput(raw)?.value).toBe(value));

  it('only accepts a bare GitHub username in GitHub mode', () => {
    for (const text of ['上海', 'Tokyo', 'three-stage', 'javascript:alert(1)']) {
      expect(parseTeacherEmbedInput(text)).toBeNull();
    }
    expect(teacherWidgetSource('octocat')).toMatchObject({ type: 'github' });
    expect(parseTeacherEmbedInput('octocat', 'github')?.value).toBe('https://github.com/octocat');
    expect(parseTeacherEmbedInput('@octocat')?.value).toBe('https://github.com/octocat');
    expect(parseTeacherEmbedInput('https://github.com/octocat?tab=overview', 'github')?.value).toBe('https://github.com/octocat');
  });

  it('uses a bookmark when a video or music link has no supported preview', () => {
    expect(parseTeacherEmbedInput('https://www.xiaohongshu.com/explore/123', 'video')?.source.type).toBe('link');
    expect(parseTeacherEmbedInput('https://music.163.com/#/song?id=123', 'music')?.source.type).toBe('link');
  });

  it('matches local city centers in both languages', () => {
    expect(localEmbedPlaces('上海市', 'zh', true)).toEqual([{ name: '上海', coordinates: [31.2304, 121.4737] }]);
    expect(localEmbedPlaces('Tokyo', 'zh', true)[0]?.name).toBe('东京');
    expect(localEmbedPlaces('Xi an', 'en', true)[0]?.name).toBe('Xi’an');
  });
});

describe('replacing an embed', () => {
  const map: TeacherProfileCustomBlock = {
    id: 'card', kind: 'embed', source: '31.2304, 121.4737',
    titleZh: '上海', titleEn: 'Shanghai lesson', bodyZh: '报名请联系我。', bodyEn: '',
  };
  const video = 'https://youtu.be/dQw4w9WgXcQ';

  it('replaces an automatic title and preserves authored fields in either language', () => {
    const result = replaceTeacherEmbedSource(map, video, 'titleZh', '  新视频  ', { titleZh: '上海' });
    expect(result.block).toMatchObject({ source: video, titleZh: '新视频', titleEn: map.titleEn, bodyZh: map.bodyZh });
    expect(result.titles).toEqual({ titleZh: '新视频' });
    expect(replaceTeacherEmbedSource(map, video, 'titleZh', '新视频', {}).block.titleZh).toBe('上海');
  });

  it('clears stale automatic titles in both languages and leaves room for delayed metadata', () => {
    const result = replaceTeacherEmbedSource(map, video, 'titleZh', undefined, { titleZh: '上海', titleEn: map.titleEn });
    expect(result.block).toMatchObject({ titleZh: '', titleEn: '', bodyZh: map.bodyZh });
    expect(result.titles).toEqual({});
    expect(replaceTeacherEmbedSource(map, map.source!, 'titleZh', undefined, { titleZh: '上海' }).titles).toEqual({ titleZh: '上海' });
  });

  it.each(['31.23, 121.47', video, 'https://open.spotify.com/track/example', 'https://example.test/',
    'wechat:example_cube', 'cuberoot:courses'])('keeps authored desktop and mobile rectangles when changing to %s', source => {
    const grid = { x: 2, y: 1, w: 1, h: 1 };
    const mobileGrid = { x: 0, y: 3, w: 2, h: 1.5 };
    const result = replaceTeacherEmbedSource({ ...map, grid, mobileGrid }, source, 'titleZh', undefined, {});
    expect(result.block).toMatchObject({ source, grid, mobileGrid });
  });
});

it('distinguishes ordinary Enter from submit shortcuts and IME confirmation', () => {
  const enter = { key: 'Enter', metaKey: false, ctrlKey: false, keyCode: 13, nativeEvent: { isComposing: false } };
  expect(isPlainTeacherEditorEnter(enter)).toBe(true);
  expect(isPlainTeacherEditorEnter({ ...enter, metaKey: true })).toBe(false);
  expect(isPlainTeacherEditorEnter({ ...enter, ctrlKey: true })).toBe(false);
  expect(isPlainTeacherEditorEnter({ ...enter, keyCode: 229 })).toBe(false);
  expect(isPlainTeacherEditorEnter({ ...enter, nativeEvent: { isComposing: true } })).toBe(false);
});

describe('prefilling an existing embed', () => {
  it.each([
    ['torvalds', 'torvalds'],
    ['https://github.com/torvalds/', 'torvalds'],
  ])('keeps only the username from %s', (saved, input) => {
    expect(teacherEmbedPrefill(teacherWidgetSource(saved)!, saved, '')).toEqual({
      mode: 'github', input, mapLink: '', mapLinkOpen: false,
    });
  });

  it.each([
    ['https://youtu.be/dQw4w9WgXcQ', 'video'],
    ['https://open.spotify.com/track/example', 'music'],
    ['https://cuberoot.me/resources', 'web'],
  ])('prefills the original link in %s', (saved, mode) => {
    expect(teacherEmbedPrefill(teacherWidgetSource(saved)!, saved, '')).toEqual({
      mode, input: saved, mapLink: '', mapLinkOpen: false,
    });
  });

  it('prefills a named map in search and keeps the original link in the collapsed field', () => {
    const saved = 'https://www.google.com/maps/@31.2304,121.4737,15z';
    expect(teacherEmbedPrefill(teacherWidgetSource(saved)!, saved, ' 上海 ')).toEqual({
      mode: 'map', input: '上海', mapLink: saved, mapLinkOpen: false,
    });
  });

  it.each(['', '  ', '31.2304，121.4737', '31.2304 121.4737'])('opens the coordinate field for map title %j', title => {
    const saved = '31.2304, 121.4737';
    expect(teacherEmbedPrefill(teacherWidgetSource(saved)!, saved, title)).toEqual({
      mode: 'map', input: '', mapLink: saved, mapLinkOpen: true,
    });
  });
});

it.each([
  ['WeChat: cube_teacher', 'wechat:cube_teacher'],
  ['qq:12345678', 'qq:12345678'],
  ['cube@example.com', 'mailto:cube@example.com'],
  ['13800138000', 'tel:13800138000'],
  ['tel:+1 (415) 555-0123', 'tel:+14155550123'],
])('canonicalizes a single contact from %s', (raw, canonical) => {
  expect(parseTeacherEmbedInput(raw)).toMatchObject({ value: canonical, source: { type: 'contact' } });
  const layout = normalizeTeacherProfileLayout({ template: 'bento', blocks: [{
    kind: 'embed', id: 'contact', titleZh: '', titleEn: '', bodyZh: '', bodyEn: '', source: raw,
  }] });
  expect(layout?.blocks[0]).toMatchObject({ source: canonical });
});

it.each(['wechat:with space', 'qq:023456789', 'mailto:a@example.com?bcc=b@example.com', 'tel:1234', 'tel:1234567;ext=1'])(
  'rejects the invalid contact %s', value => {
    expect(parseTeacherEmbedInput(value)).toBeNull();
    expect(teacherWidgetSource(value)).toBeNull();
  },
);

it('accepts manual contact selection and recognizes CubeRoot course links', () => {
  expect(parseTeacherEmbedInput('1234567890', 'contact', 'qq')?.value).toBe('qq:1234567890');
  expect(parseTeacherEmbedInput('https://space.bilibili.com/1234', 'contact', 'wechat')?.source.type).toBe('link');
  expect(parseTeacherEmbedInput('https://cuberoot.me/zh/platform/courses/cube-intro')?.value).toBe('cuberoot:course/cube-intro');
  expect(parseTeacherEmbedInput('cuberoot:courses')?.source).toMatchObject({ type: 'cuberoot', resource: 'courses' });
  expect(parseTeacherEmbedInput('cuberoot:scripts')?.source).toMatchObject({ type: 'cuberoot', resource: 'scripts' });
});
