import { describe, expect, it } from 'vitest';
import { TEACHER_PROFILE_BLOCK_LIMIT, withTeacherIdentity, normalizeTeacherProfileLayout, teacherIdentityCard, teacherIdentityImageIds, teacherWidgetSource, type TeacherProfileBlock, type TeacherProfileLayout } from '@cuberoot/shared/platform';
import { compactGrid, defaultBlockSize, defaultTeacherProfileLayout, fitTeacherGrid, withoutDuplicateTeacherAbout, applyIdentityPreset, identityLayout, identityPhotoAspect, identityPreset, identitySize, nearestIdentityPreset, applyGrid, blockSizeLimits, recommendedSizes, tileContentSpec, tilePhotoDimensions, tileSize, moveGridItem, overlap, profileGrid } from '@/lib/teacher-bento-layout';

const blocks: TeacherProfileBlock[] = [{ kind: 'about' }, { kind: 'courses' }, { kind: 'teaching' }, { kind: 'contact' }];

describe('instructor Bento layout', () => {
  it('pins the moved card, resolves collisions and saves desktop and mobile independently', () => {
    const start = profileGrid(blocks, 4);
    const moved = moveGridItem(start, 'courses', { x: 0, y: 0, w: 3, h: 1.5 }, 4);
    expect(moved.find(item => item.id === 'courses')).toMatchObject({ x: 0, y: 0, w: 3, h: 1.5 });
    expect(moved.some((a, i) => moved.slice(i + 1).some(b => overlap(a, b)))).toBe(false);
    const wide = applyGrid(blocks, moved, 4);
    const small = moveGridItem(profileGrid(wide, 2), 'courses', { w: 1, x: 1, y: .5 }, 2);
    const saved = normalizeTeacherProfileLayout({ template: 'bento', blocks: applyGrid(wide, small, 2) });
    expect(profileGrid(saved!.blocks, 4)).toEqual(moved);
    expect(profileGrid(saved!.blocks, 2)).toEqual(small);
    expect(blocks[0].grid).toBeUndefined();
  });

  it('stores the published mode independently of canvas geometry', () => {
    const layout = { template: 'bento', blocks: applyGrid(blocks, profileGrid(blocks, 4), 4) };
    for (const displayMode of ['classic', 'canvas']) {
      const selected = { ...layout, displayMode };
      expect(normalizeTeacherProfileLayout(selected)).toEqual(selected);
    }
    expect(normalizeTeacherProfileLayout({ ...layout, displayMode: 'unsupported' })).toBeNull();
  });

  it('rejects invalid stored geometry and preserves existing layouts without coordinates', () => {
    const old = { template: 'magazine', blocks };
    expect(normalizeTeacherProfileLayout(old)).toEqual(old);
    for (const grid of [{ x: 3, y: 0, w: 2, h: 1 }, { x: 0, y: Infinity, w: 1, h: 1 }, { x: 0, y: 0, w: 1, h: .2 }]) {
      expect(normalizeTeacherProfileLayout({ template: 'bento', blocks: [{ kind: 'about', grid }] })).toBeNull();
    }
  });
});

describe('teacher profile primitives', () => {
  it.each([
    ['github', 'https://github.com/octocat'], ['map', '31.23, 121.47'],
    ['photo', 'https://youtu.be/M7lc1UVf-VE'], ['music', 'https://open.spotify.com/track/123'],
  ])('retains the %s source when saving the layout', (kind, source) => {
    const block = { id: 'card', kind, source, titleZh: '', titleEn: '', bodyZh: '', bodyEn: '' };
    expect(normalizeTeacherProfileLayout({ template: 'bento', blocks: [block] })?.blocks).toEqual([{ ...block, kind: 'embed' }]);
  });
  it.each([
    ['map', '100, 0'], ['github', 'not/a/profile'], ['music', 'http://example.com/player'],
    ['photo', 'javascript:alert(1)'],
  ])('rejects an invalid %s source', (kind, source) => {
    const block = { id: 'card', kind, source, titleZh: '', titleEn: '', bodyZh: '', bodyEn: '' };
    expect(normalizeTeacherProfileLayout({ template: 'bento', blocks: [block] })).toBeNull();
  });
});

it('upgrades a full legacy layout with a single independently positioned identity card', () => {
  const blocks = Array.from({ length: TEACHER_PROFILE_BLOCK_LIMIT }, (_, i) =>
    ({ kind: 'card' as const, id: String(i), titleZh: '', titleEn: '', bodyZh: '', bodyEn: '' }));
  const layout = withTeacherIdentity({ template: 'bento', blocks });
  expect(layout.blocks.slice(1)).toEqual(blocks);
  expect(withTeacherIdentity(layout)).toBe(layout);
  expect(normalizeTeacherProfileLayout(layout)).toEqual(layout);
  expect(normalizeTeacherProfileLayout({ ...layout, blocks: [...layout.blocks, { kind: 'identity' }] })).toBeNull();
  expect(normalizeTeacherProfileLayout({ ...layout, blocks: [...blocks, { kind: 'contact' }] })).toBeNull();
});

it('preserves an explicit identity removal across reload and clears it when the card returns', () => {
  const layout: TeacherProfileLayout = { template: 'bento', blocks: [{ kind: 'about' }], identityHidden: true };
  const saved = normalizeTeacherProfileLayout(JSON.parse(JSON.stringify(layout)))!;
  expect(withTeacherIdentity(saved)).toEqual(layout);
  expect(normalizeTeacherProfileLayout({ ...saved, blocks: [...saved.blocks, { kind: 'identity' }] })).toEqual({
    template: 'bento', blocks: [{ kind: 'about' }, { kind: 'identity' }],
  });
});

it('keeps the desktop and mobile dimensions selected by a shortcut', () => {
  const initial = withTeacherIdentity({ template: 'bento', blocks });
  const portrait = applyIdentityPreset(initial.blocks, 'feature').map(block =>
    block.kind === 'identity' ? { ...block, avatarId: 91 } : block);
  const text = applyIdentityPreset(portrait, 'signature');
  const saved = normalizeTeacherProfileLayout({ ...initial, blocks: text })!;
  expect(saved.blocks.find(block => block.kind === 'identity')).toMatchObject({ preset: 'signature', avatarId: 91 });
  for (const cols of [2, 4] as const) {
    const panel = profileGrid(portrait, cols).find(item => item.id === 'identity')!;
    expect(panel).toMatchObject(identitySize('feature', cols));
    const items = profileGrid(saved.blocks, cols);
    expect(items.find(item => item.id === 'identity')).toMatchObject({ w: 1, h: 1 });
    expect(items.some((a, i) => items.slice(i + 1).some(b => overlap(a, b)))).toBe(false);
  }
  expect(nearestIdentityPreset(2.8, 1.9, 4)).toBe('feature');
  expect(identityPreset({ kind: 'identity', grid: { x: 0, y: 0, w: 2, h: 1 } })).toBe('byline');
  expect(normalizeTeacherProfileLayout({ ...initial, blocks: [{ kind: 'identity', preset: 'arbitrary' }] })).toBeNull();
});

it('uses the desktop footprint on mobile and preserves the saved mobile position', () => {
  const identity = {
    kind: 'identity' as const, grid: { x: 0, y: 0, w: 2, h: 1 }, mobileGrid: { x: 0, y: 2, w: 2, h: 3.5 },
  };
  expect(profileGrid([identity], 4)[0]).toMatchObject({ w: 2, h: 1 });
  expect(profileGrid([identity], 2)[0]).toMatchObject({ y: 2, w: 2, h: 1 });
  expect(profileGrid([{ ...identity, grid: undefined }], 4)[0]).toMatchObject({ w: 2, h: 2 });
  expect(profileGrid([{ ...identity, grid: { x: 0, y: 0, w: 1, h: .5 } }], 2)[0]).toMatchObject({ w: 1, h: 1 });
});

it('shares identity resizes across layouts without turning a mobile move into a resize', () => {
  const initial = withTeacherIdentity({ template: 'bento', blocks });
  const identity = initial.blocks.find(block => block.kind === 'identity')!;
  expect(identityPreset(identity)).toBe('signature');
  const wide = moveGridItem(profileGrid(initial.blocks, 4), 'identity', { w: 4, h: .5 }, 4);
  const saved = applyGrid(initial.blocks, wide, 4);
  const resized = applyGrid(saved, moveGridItem(profileGrid(saved, 2), 'identity', { h: 2 }, 2), 2);
  expect(profileGrid(resized, 4).find(item => item.id === 'identity')).toMatchObject({ w: 2, h: 2 });
  expect(profileGrid(resized, 2).find(item => item.id === 'identity')).toMatchObject({ w: 2, h: 2 });
  const moved = applyGrid(resized, moveGridItem(profileGrid(resized, 2), 'identity', { y: 2 }, 2), 2);
  expect(profileGrid(moved, 4).find(item => item.id === 'identity')).toMatchObject({ w: 2, h: 2 });
  expect(profileGrid(moved, 2).find(item => item.id === 'identity')).toMatchObject({ y: 2, w: 2, h: 2 });
  const narrow = applyGrid(moved, moveGridItem(profileGrid(moved, 2), 'identity', { w: 1, h: 3 }, 2), 2);
  expect(profileGrid(narrow, 4).find(item => item.id === 'identity')).toMatchObject({ w: 1, h: 2 });
  expect(profileGrid(narrow, 2).find(item => item.id === 'identity')).toMatchObject({ w: 1, h: 2 });
});

it('keeps legacy photo references and validates new identity photo IDs and dimensions', () => {
  const legacy = { template: 'bento', blocks: [{ kind: 'identity', preset: 'byline', avatarId: null }] };
  expect(normalizeTeacherProfileLayout(legacy)).toEqual(legacy);
  const hydrated = { ...legacy, blocks: [{ ...legacy.blocks[0], avatarId: 12, photoIds: [12, 29], variant: 'cover' }],
    photoMeta: { 12: { w: 800, h: 1200 }, 29: { w: 1200, h: 750 } } };
  expect(normalizeTeacherProfileLayout(hydrated)).toEqual(hydrated);
  for (const photoIds of [[1, 2, 3, 4, 5, 6, 7], [-1], [3.5], ['12']]) {
    expect(normalizeTeacherProfileLayout({ ...legacy, blocks: [{ ...legacy.blocks[0], photoIds }] })).toBeNull();
  }
  for (const photoMeta of [{ 12: { w: 0, h: 15 } }, { 12: { w: 10, h: 4.2 } }, { 'bad-id': { w: 2, h: 3 } }, []]) {
    expect(normalizeTeacherProfileLayout({ ...legacy, photoMeta })).toBeNull();
  }
});

it('keeps legacy content, IDs, media, destinations and placements when migrating to primitives', () => {
  const text = { titleZh: '标题', titleEn: 'Title', bodyZh: '正文', bodyEn: 'Text' };
  const grid = { x: 0, y: 0, w: 2, h: 1.5 };
  const legacy = [
    { ...text, id: 'story', kind: 'story', imageId: 2, grid },
    { ...text, id: 'photo', kind: 'photo', imageId: 3 },
    { ...text, id: 'quote', kind: 'quote' },
    { ...text, id: 'action', kind: 'action', href: '/platform/teachers', labelEn: 'Teachers' },
    { ...text, id: 'heading', kind: 'heading' },
  ];
  const layout = normalizeTeacherProfileLayout({ template: 'bento', blocks: legacy });
  expect(layout?.blocks).toEqual([
    { ...legacy[0], kind: 'card' }, { ...legacy[1], kind: 'card', variant: 'cover' },
    { ...legacy[2], kind: 'card', variant: 'editorial' }, { ...legacy[3], kind: 'card' }, { ...legacy[4], kind: 'section' },
  ]);
  expect(normalizeTeacherProfileLayout(layout)).toEqual(layout);
});

it('validates independent content slots, tone and page style through round trips', () => {
  const card = { kind: 'card', id: 'metric', titleZh: '', titleEn: 'My record', bodyZh: '', bodyEn: '', tone: 'ghost',
    variant: 'metric', align: 'end', eyebrowEn: 'Competition', icon: 'metric', metric: 'Sub-10', imageIds: [2, 3],
    href: '/wca', source: 'https://example.com/image.webp' };
  const identity = { kind: 'identity', preset: 'feature', tone: 'tinted', showIntro: false, showSpecialties: true };
  const pageStyle = { preset: 'glass', density: 'airy', radius: 'round', accent: 'forest' };
  const layout = { template: 'bento', pageStyle, blocks: [identity, card] };
  expect(normalizeTeacherProfileLayout(layout)).toEqual(layout);
  expect(normalizeTeacherProfileLayout({ ...layout, pageStyle: { radius: 'huge' } })).toBeNull();
  expect(normalizeTeacherProfileLayout({ ...layout, blocks: [{ ...identity, tone: 'ghost' }] })).toBeNull();
  expect(normalizeTeacherProfileLayout({ ...layout, blocks: [{ ...card, imageIds: [0] }] })).toBeNull();
});

it('recognizes actual sources and uses a bookmark for unrelated HTTPS URLs', () => {
  const examples = [
    ['31.23, 121.47', 'map'], ['https://www.openstreetmap.org/#map=14/31.23/121.47', 'map'],
    ['octocat', 'github'], ['https://example.test/demo.ogg', 'audio'], ['https://example.test/clip.mp4', 'video'],
    ['https://youtu.be/M7lc1UVf-VE', 'embed'], ['https://example.test/lesson.webp', 'image'],
    ['https://www.youtube.com.example.com/embed/M7lc1UVf-VE', 'link'],
  ];
  for (const [url, type] of examples) expect(teacherWidgetSource(url)?.type).toBe(type);
  expect(teacherWidgetSource('https://alice:secret@example.test')).toBeNull();
});

it('classifies each breakpoint footprint and clamps control and media sizes', () => {
  expect([[2,.5], [3,1], [1,1], [2,1], [1,2], [2,2], [3,1.5], [3,2], [4,2], [3,4], [4,1.5], [4,.5]].map(([w,h]) => {
    const { shape, tier } = tileSize({ w, h });
    return [shape, tier];
  })).toEqual([
    ['strip', 'xs'], ['landscape', 'md'], ['compact', 'xs'], ['landscape', 'sm'], ['portrait', 'sm'],
    ['square', 'md'], ['landscape', 'md'], ['landscape', 'lg'], ['landscape', 'xl'], ['portrait', 'xl'], ['landscape', 'lg'], ['strip', 'sm'],
  ]);
  const empty = { id: 'media', titleZh: '', titleEn: '', bodyZh: '', bodyEn: '' };
  const audio = { ...empty, kind: 'embed' as const, source: 'https://example.test/song.mp3' };
  const map = { ...empty, kind: 'embed' as const, source: '31.23, 121.47' };
  const cover = { ...empty, kind: 'card' as const, variant: 'cover' as const };
  const section = { ...empty, kind: 'section' as const };
  expect(profileGrid([{ ...audio, grid: { x: 0, y: 0, w: 2, h: 3 } }], 4)[0].h).toBe(3);
  expect(profileGrid([{ ...map, grid: { x: 0, y: 0, w: 2, h: .5 } }], 4)[0]).toMatchObject({ w: 2, h: .5 });
  expect(recommendedSizes(map, 4)).toContainEqual({ w: 2, h: .5 });
  expect(recommendedSizes({ kind: 'contact' }, 4)).toContainEqual({ w: 2, h: 2 });
  expect(recommendedSizes({ kind: 'contact' }, 2)).toContainEqual({ w: 2, h: 2 });
  expect(profileGrid([{ ...section, mobileGrid: { x: 1, y: 0, w: 1, h: 3 } }], 2)[0]).toMatchObject({ x: 0, w: 2, h: 1 });
  expect(blockSizeLimits(cover, 4).minH).toBe(1);
  expect(recommendedSizes(audio, 2)).toEqual([{ w: 1, h: 1 }, { w: 2, h: .5 }, { w: 2, h: 1 }, { w: 1, h: 2 }]);
});

it('recommends photo dimensions from the current card shape', () => {
  const wide = tileContentSpec({ w: 2, h: 1.5 });
  const mobile = tileContentSpec({ w: 1, h: 2 });
  expect(tilePhotoDimensions(wide.photo)).toEqual([800, 1200]);
  expect(tilePhotoDimensions(mobile.photo)).toEqual([960, 1200]);
  expect(tilePhotoDimensions([3, 1.5])).toEqual([1200, 600]);
  expect(tileContentSpec({ w: 2, h: 1 }).photo).toEqual([1, 1]);
  expect(tileContentSpec({ w: 2, h: .5 }).photo).toEqual([1, 1]);
});

it('selects the identity composition and fixed ratio for each footprint', () => {
  const sizes = [[4,.5], [1,1], [4,1], [1,2], [3,3], [4,1.5], [4,2]];
  expect(sizes.map(([w,h]) => identityLayout(tileSize({w,h})))).toEqual([
    'strip', 'compact', 'byline', 'portrait', 'square', 'feature', 'square',
  ]);
  expect(identityPhotoAspect(tileSize({ w: 2, h: 2 }))).toEqual([25,12]);
  expect(identityPhotoAspect(tileSize({ w: 2, h: 1.5 }))).toEqual([13,25]);
  expect(identityPhotoAspect(tileSize({ w: 4, h: 1.5 }), { kind: 'identity', variant: 'cover' })).toEqual([4,3]);
  const text = applyIdentityPreset([{kind:'identity',variant:'cover'}], 'essay');
  expect(text[0]).toMatchObject({variant:'editorial'});
  expect(applyIdentityPreset(text, 'feature')[0]).toMatchObject({variant:'auto'});
});

it('validates independently assigned identity photos and preserves an explicitly empty slot map', () => {
  const layout = (stylePhotos: unknown, showcaseExtras: unknown = []) => ({
    template:'bento', blocks:[{kind:'identity', avatarId:7, photoIds:[8], stylePhotos, showcaseExtras}],
  });
  expect(normalizeTeacherProfileLayout(layout({}, [3,3,4]))?.blocks[0]).toMatchObject({avatarId:7,photoIds:[8],stylePhotos:{},showcaseExtras:[3,4]});
  expect(normalizeTeacherProfileLayout(layout({square:11,byline:12}))).toEqual(layout({square:11,byline:12}));
  const removed = normalizeTeacherProfileLayout(layout({square:11,byline:null}, [13]));
  const identity = teacherIdentityCard(removed);
  expect(identity?.stylePhotos).toEqual({square:11,byline:null});
  expect(teacherIdentityImageIds(identity)).toEqual([7,8,11,13]);
  for (const map of [{essay:1}, {square:-2}, {strip:2.5}, [1], null]) expect(normalizeTeacherProfileLayout(layout(map))).toBeNull();
  expect(normalizeTeacherProfileLayout(layout({}, [1,2,3]))).toBeNull();
});

it('round-trips both canvas surfaces and leaves old layouts without a surface', () => {
  const layout = { template: 'bento', blocks: [{ kind: 'identity' }, { kind: 'about' }] };
  expect(normalizeTeacherProfileLayout(layout)).toEqual(layout);
  for (const surface of ['cards', 'seamless']) {
    const styled = { ...layout, pageStyle: { surface, density: 'compact' } };
    expect(normalizeTeacherProfileLayout(styled)).toEqual(styled);
  }
  expect(normalizeTeacherProfileLayout({ ...layout, pageStyle: { surface: 'outline' } })).toBeNull();
});

it.each([2, 4] as const)('limits identity cards to the same seven footprints on %s columns', columns => {
  const block = { kind: 'identity' } as const;
  expect(blockSizeLimits(block, columns)).toEqual({ minW: 1, maxW: 2, minH: .5, maxH: 2 });
  expect(recommendedSizes(block, columns)).toEqual([
    { w: 2, h: 1 }, { w: 2, h: 1.5 }, { w: 1, h: 1 }, { w: 2, h: .5 }, { w: 1, h: 2 }, { w: 2, h: 2 }, { w: 1, h: 1.5 },
  ]);
});

it('preserves saved legacy sizes and photo references when moving a card', () => {
  const rect = { x: 0, y: 0, w: 4, h: 2 };
  const mobileGrid = { x: 0, y: 0, w: 2, h: 3.5 };
  const layout = normalizeTeacherProfileLayout({ template: 'bento', blocks: [
    { kind: 'identity', preset: 'feature', grid: rect, mobileGrid, stylePhotos: { showcase: 7 }, showcaseExtras: [8, 9] },
  ] })!;
  expect(profileGrid(layout.blocks, 4)[0]).toMatchObject({ w: 2, h: 2 });
  expect(profileGrid(layout.blocks, 2)[0]).toMatchObject({ w: 2, h: 2 });
  const moved = moveGridItem(profileGrid(layout.blocks, 4), 'identity', { y: 1 }, 4);
  expect(applyGrid(layout.blocks, moved, 4)[0]).toMatchObject({
    grid: { ...rect, y: 1 }, mobileGrid, stylePhotos: { showcase: 7 }, showcaseExtras: [8, 9],
  });
  const movedRight = moveGridItem(profileGrid(layout.blocks, 4), 'identity', { x: 2 }, 4);
  const blocks = applyGrid(layout.blocks, movedRight, 4);
  expect(normalizeTeacherProfileLayout({ ...layout, blocks })?.blocks[0].grid).toMatchObject({ x: 2, w: 2 });
});

it('keeps legacy About blocks parseable and removes only Bento duplicates', () => {
  expect(defaultTeacherProfileLayout().blocks.map(block => block.kind)).toEqual(['identity', 'card']);
  expect(defaultTeacherProfileLayout().blocks[0]).toMatchObject({ grid: { w: 1, h: 1 }, mobileGrid: { w: 1, h: 1 } });
  const parsed = normalizeTeacherProfileLayout({ template: 'bento', blocks: [{ kind: 'identity' }, { kind: 'about' }] })!;
  expect(parsed.blocks.map(block => block.kind)).toEqual(['identity', 'about']);
  expect(withoutDuplicateTeacherAbout(parsed).blocks.map(block => block.kind)).toEqual(['identity']);
  const hidden: TeacherProfileLayout = { template: 'bento', identityHidden: true, blocks: [{ kind: 'about' }] };
  expect(withoutDuplicateTeacherAbout(hidden)).toBe(hidden);
});

it('normalizes a heading card and keeps all historical block kinds', () => {
  const heading = { kind: 'card' as const, id: 'heading', variant: 'heading' as const, align: 'center' as const,
    divider: true, titleZh: '课程', titleEn: '', bodyZh: '', bodyEn: '' };
  const legacy = ['identity', 'about', 'teaching', 'contact', 'courses', 'scripts'].map(kind => ({ kind }));
  const section = { ...heading, kind: 'section', id: 'legacy', variant: undefined };
  const normalized = normalizeTeacherProfileLayout({ template: 'bento', blocks: [...legacy, section, heading] });
  expect(normalized?.blocks.map(block => block.kind)).toEqual([...legacy.map(block => block.kind), 'section', 'card']);
  expect(normalized?.blocks.at(-1)).toMatchObject(heading);
  expect(recommendedSizes(heading, 4)).toEqual([{ w: 4, h: .5 }, { w: 4, h: 1 }, { w: 2, h: .5 }, { w: 2, h: 1 }]);
});

it('stores a cover separately from the album order and supports clearing the cover', () => {
  const card = { kind: 'card', id: 'album', variant: 'cover', imageIds: [3, 2], titleZh: '', titleEn: '', bodyZh: '', bodyEn: '' };
  for (const coverImageId of [7, null]) {
    expect(normalizeTeacherProfileLayout({ template: 'bento', blocks: [{ ...card, coverImageId }] })?.blocks[0])
      .toMatchObject({ imageIds: [3, 2], coverImageId });
  }
});

it.each([
  [4, { id: 'identity', x: 0, y: 0, w: 2, h: 1 }, { id: 'card', x: 3, y: 1.5, w: 1, h: 1 }, 2],
  [2, { id: 'identity', x: 1, y: 1, w: 1, h: 1 }, { id: 'card', x: 1, y: 2, w: 1, h: 1 }, 1],
] as const)('fills hidden-card gaps on the %i-column grid without changing stored coordinates', (_columns, identity, card, x) => {
  const saved = [identity, card];
  const original = saved.map(item => ({ ...item }));
  const compacted = compactGrid(saved);
  expect(compacted).toEqual([{ ...identity, x: 0, y: 0 }, { ...card, x, y: 0 }]);
  expect(saved).toEqual(original);
  expect(overlap(compacted[0], compacted[1])).toBe(false);
});

it('pairs mobile single-cell cards even when both were stored in the left column', () => {
  const layout = [{ id: 'first', x: 0, y: 0, w: 1, h: 1 }, { id: 'second', x: 0, y: 3, w: 1, h: 1 }];
  expect(compactGrid(layout, 2)[1]).toMatchObject({ x: 1, y: 0 });
  expect(compactGrid(layout, 4)[1]).toMatchObject({ x: 0, y: 1 });
});

it.each([4, 2] as const)('uses compact defaults and measures larger authored cards independently on %s columns', columns => {
  const fields = { titleZh: '', titleEn: '', bodyZh: '', bodyEn: '' };
  const source = ['31.23, 121.47', 'https://youtu.be/dQw4w9WgXcQ', 'https://open.spotify.com/track/example',
    'https://example.test/', 'wechat:example_cube', 'cuberoot:courses'];
  const defaults: TeacherProfileBlock[] = [
    { kind: 'identity' }, { kind: 'about' }, { kind: 'courses' }, { kind: 'teaching' }, { kind: 'scripts' }, { kind: 'contact' },
    { ...fields, kind: 'card', id: 'card' }, { ...fields, kind: 'card', id: 'cover', variant: 'cover' },
    ...source.map((value, i) => ({ ...fields, kind: 'embed' as const, id: `source-${i}`, source: value })),
  ];
  for (const block of defaults) {
    expect(defaultBlockSize(block, columns)).toEqual({ w: 1, h: 1 });
    expect(recommendedSizes(block, columns)).toContainEqual({ w: 1, h: 1 });
  }
  const grid = { x: 0, y: 3, w: 2, h: 1.5 };
  const mobileGrid = { x: 0, y: 4, w: 2, h: 2 };
  const old = { ...fields, kind: 'embed' as const, id: 'legacy', source: source[0], grid, mobileGrid };
  const items = profileGrid([old, ...defaults], columns);
  const measured = new Map(items.map(item => [item.id, item.w === 1 ? [3, 1] : [.5, .5]]));
  expect(fitTeacherGrid([old, ...defaults], columns, measured)).toEqual(items);
  const savedRect = columns === 4 ? grid : mobileGrid;
  expect(items.find(item => item.id === 'profile-block-legacy')).toMatchObject(savedRect);
  expect(profileGrid(defaultTeacherProfileLayout().blocks, columns)).toEqual([
    { id: 'identity', x: 0, y: 0, w: 1, h: 1 },
    { id: 'profile-block-welcome', x: 1, y: 0, w: 1, h: 1 },
  ]);
  expect(defaultBlockSize({ ...fields, kind: 'section', id: 'heading' }, columns)).toEqual({ w: 2, h: .5 });
  expect(defaultBlockSize({ ...fields, kind: 'card', id: 'heading', variant: 'heading' }, columns)).toEqual({ w: 2, h: .5 });
});
