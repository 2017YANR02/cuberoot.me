import { describe, expect, it } from 'vitest';
import { createStandardTeacherProfileLayout, withoutInstructorProfileExamples } from '@/lib/teacher-profile-standard';
import {
  applyPortableProfile, buildTeacherProfileAiPrompt, buildTeacherProfileMcpPrompt, collectMissingPhotoSlots, exportPortableProfile,
  formatTeacherProfileMcpConfig, parsePortableProfileInput, teacherProfileDesignSpec,
  normalizeTeacherProfileLayout, overlap, profileGrid, TEACHER_PROFILE_PORTABLE_SCHEMA, type TeacherProfileLayout, type TeacherProfilePortableDocument,
} from '@cuberoot/shared/platform';

const card = { kind: 'card' as const, id: 'work', titleZh: '课堂', titleEn: 'Class', bodyZh: '', bodyEn: '', variant: 'cover' as const };
const oldLayout: TeacherProfileLayout = { template: 'bento', blocks: [
  { kind: 'identity', avatarId: 7, photoIds: [7], stylePhotos: { byline: 7, square: 8 }, showcaseExtras: [9], grid: { x: 0, y: 0, w: 2, h: 1 } },
  { ...card, imageIds: [11] },
], photoMeta: { 7: { w: 400, h: 400 }, 8: { w: 640, h: 400 }, 9: { w: 400, h: 300 }, 11: { w: 500, h: 500 } },
joins: [['identity', 'profile-block-work']] };

const draft = {
  nameZh: '讲师', nameEn: '', descriptionZh: '教学履历', website: 'https://example.com', isVisible: false,
  contacts: { email: 'owner@example.com', wechat: 'owner' }, images: [{ id: 11, kind: 'teaching' }], profileLayout: oldLayout,
};

describe('portable instructor homepage', () => {
  it('attaches a portable snapshot to the JSON prompt only when requested', () => {
    for (const lang of ['zh', 'en'] as const) {
      const snapshot = JSON.stringify(exportPortableProfile(draft), null, 2);
      expect(buildTeacherProfileAiPrompt(lang, draft).endsWith(snapshot)).toBe(true);
      expect(buildTeacherProfileAiPrompt(lang)).not.toContain(snapshot);
    }
  });

  it('guides both languages through reading, validating, applying and listing photo slots', () => {
    for (const lang of ['zh', 'en'] as const) {
      const prompt = buildTeacherProfileMcpPrompt(lang);
      expect(prompt).toContain(`lang: "${lang}"`);
      expect(prompt).toMatch(/get_profile[\s\S]*get_design_spec[\s\S]*apply_profile_document[\s\S]*dryRun: true[\s\S]*dryRun: false[\s\S]*list_missing_photos/);
      expect(prompt.match(/preservePhotos: true/g)).toHaveLength(2);
    }
  });

  it('formats the same key and endpoint for JSON, Codex and custom settings', () => {
    const endpoint = 'https://example.com/v1/mcp/teacher-profile';
    const token = 'cr_tp_example';
    expect(JSON.parse(formatTeacherProfileMcpConfig('json', endpoint, token))).toEqual({
      mcpServers: { 'cuberoot-teacher-profile': { url: endpoint, headers: { Authorization: 'Bearer cr_tp_example' } } },
    });
    expect(formatTeacherProfileMcpConfig('toml', endpoint, token)).toBe([
      '[mcp_servers.cuberoot_teacher_profile]',
      `url = "${endpoint}"`,
      'http_headers = { Authorization = "Bearer cr_tp_example" }',
    ].join('\n'));
    expect(formatTeacherProfileMcpConfig('text', endpoint, token)).toBe(`MCP URL: ${endpoint}\nAuthorization: Bearer cr_tp_example`);
  });

  it('accepts objects, JSON and a JSON fence and identifies invalid fields', () => {
    const document = exportPortableProfile(draft);
    const json = JSON.stringify(document);
    for (const source of [document, json, 'Here is your template:\n```json\n' + json + '\n```']) {
      expect(parsePortableProfileInput(source)).toEqual({ ok: true, document });
    }
    const invalid = parsePortableProfileInput({ ...document, layout: { ...document.layout, blocks: [
      { ...card, avatarId: 1, source: 'http://example.com/a', grid: { x: 4, y: 0, w: 1, h: 1 } },
    ] } });
    expect(invalid).toMatchObject({ ok: false, errors: expect.arrayContaining([
      expect.stringContaining('layout.blocks[0].avatarId'),
      expect.stringContaining('layout.blocks[0].source'),
      expect.stringContaining('layout.blocks[0].grid.x'),
    ]) });
  });

  it('exports no private image IDs or old joins', () => {
    const json = JSON.stringify(exportPortableProfile(draft));
    for (const key of ['avatarId', 'photoIds', 'stylePhotos', 'showcaseExtras', 'imageIds', 'photoMeta', 'joins']) {
      expect(json).not.toContain(`"${key}"`);
    }
  });

  it('preserves photos, merges only supplied fields and leaves the original usable for undo', () => {
    const document = { ...exportPortableProfile(draft), profile: { nameZh: '模板名', contacts: { wechat: '' } } };
    const { draft: imported } = applyPortableProfile(draft, document);
    expect(imported.nameZh).toBe('模板名');
    expect(imported.website).toBe(draft.website);
    expect(imported.contacts).toEqual({ email: 'owner@example.com', wechat: '' });
    expect(imported.images).toBe(draft.images);
    expect(imported.profileLayout.blocks[0]).toMatchObject(oldLayout.blocks[0]);
    expect(imported.profileLayout.blocks[1]).toMatchObject({ imageIds: [11] });
    expect(imported.profileLayout.photoMeta).toEqual(oldLayout.photoMeta);
    expect(imported.profileLayout.joins).toBeUndefined();
    expect(draft.nameZh).toBe('讲师');
    expect(draft.profileLayout).toBe(oldLayout);
    expect(applyPortableProfile(draft, document, { mergeProfile: 'layout_only' }).draft.nameZh).toBe(draft.nameZh);
    expect(applyPortableProfile(draft, document, { mergeProfile: 'fill_empty' }).draft.nameZh).toBe(draft.nameZh);
    expect(applyPortableProfile(draft, document, { preservePhotos: false }).draft.images).toEqual([]);
  });

  it('computes per-footprint crop slots and keeps photo hints in the import summary only', () => {
    const document: TeacherProfilePortableDocument = { schema: TEACHER_PROFILE_PORTABLE_SCHEMA, layout: { template: 'bento' as const, blocks: [
      { kind: 'identity' as const, grid: { x: 0, y: 0, w: 4, h: 2 }, mobileGrid: { x: 0, y: 0, w: 2, h: 1 }, photoHintZh: '讲师肖像' },
      { ...card, id: 'new-card', grid: { x: 0, y: 3, w: 2, h: 1.5 } },
      { kind: 'teaching' as const },
    ] } };
    const result = applyPortableProfile(draft, document, { preservePhotos: false });
    expect(result.missingPhotos).toEqual(expect.arrayContaining([
      expect.objectContaining({ slot: 'square', ratioLabel: '25:12', hintZh: '讲师肖像' }),
      expect.objectContaining({ blockId: 'profile-block-new-card', ratioLabel: '4:3' }),
      expect.objectContaining({ blockKind: 'teaching', ratioLabel: '4:3' }),
    ]));
    expect(result.missingPhotos.filter(slot => slot.slot === 'showcaseExtras')).toHaveLength(0);
    expect(collectMissingPhotoSlots(result.draft).every(slot => !slot.hintZh)).toBe(true);
    expect(JSON.stringify(result.draft.profileLayout)).not.toContain('photoHintZh');
  });

  it.each(['zh', 'en'] as const)('documents the new canvas and builds a non-overlapping %s example', lang => {
    const spec = teacherProfileDesignSpec(lang);
    expect(spec.primitives).toEqual(['identity', 'card', 'embed']);
    expect(spec.legacyBlocks).toEqual(['courses', 'teaching', 'scripts', 'contact', 'about', 'section']);
    expect(spec.format).toContain('1 × 1');
    expect(spec.grid.defaultSize).toEqual({ w: 1, h: 1 });
    expect(spec.sources).toMatchObject({
      'cuberoot:courses': 'cuberoot', 'cuberoot:course/first-solve': 'cuberoot', 'cuberoot:scripts': 'cuberoot',
      'wechat:example_teacher': 'contact', 'mailto:teacher@example.com': 'contact',
    });
    expect(Object.values(spec.sources)).not.toContain(undefined);
    expect(spec.identityPhotos).toContainEqual({ slot: 'coverFeature', aspect: '4:3' });
    expect(spec.example.layout.pageStyle).toEqual({ surface: 'seamless' });
    expect(parsePortableProfileInput(spec.example).ok).toBe(true);
    for (const grid of ['grid', 'mobileGrid'] as const) {
      const sizes = spec.example.layout.blocks.map(block => {
        expect(spec.primitives).toContain(block.kind);
        expect(block).not.toHaveProperty('illustration');
        expect(block[grid]).toBeDefined();
        return block[grid]!;
      });
      expect(sizes.some(size => size.w > 1)).toBe(true);
      expect(sizes.some((size, index) => sizes.slice(index + 1).some(other => overlap(size, other)))).toBe(false);
    }
  });

  it('recommends crops for standard cards with a media position or an imported photo hint', () => {
    const standard = { ...card, variant: 'auto' as const,
      grid: { x: 0, y: 0, w: 2, h: 1 }, mobileGrid: { x: 0, y: 0, w: 2, h: 1 } };
    const document: TeacherProfilePortableDocument = { schema: TEACHER_PROFILE_PORTABLE_SCHEMA, layout: { template: 'bento', identityHidden: true, blocks: [
      { ...standard, id: 'side', mediaPosition: 'right' as const, mediaRatio: .25 },
      { ...standard, id: 'hint', variant: undefined, mediaRatio: .5, photoHintEn: 'Hands-on practice' },
      { ...standard, id: 'stock', mediaPosition: 'top' as const, illustration: 'studio' as const },
      { ...standard, id: 'remote', mediaPosition: 'top' as const, source: 'https://example.com/photo.webp' },
      { ...standard, id: 'plain' },
    ] } };
    const result = applyPortableProfile(draft, document);
    expect(result.missingPhotos).toMatchObject([
      { blockId: 'profile-block-side', ratioLabel: '1:2', recommendedPx: [600, 1200] },
      { blockId: 'profile-block-hint', ratioLabel: '1:1', hintEn: 'Hands-on practice' },
    ]);
    expect(collectMissingPhotoSlots(result.draft).map(slot => slot.blockId)).toEqual(['profile-block-side']);
  });

  it('round-trips a profile with the identity card removed and skips its photo slots', () => {
    const document = exportPortableProfile({
      ...draft, profileLayout: { template: 'bento', blocks: [{ kind: 'about' }], identityHidden: true },
    });
    const parsed = parsePortableProfileInput(JSON.stringify(document));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const result = applyPortableProfile(draft, parsed.document);
    expect(result.draft.profileLayout.identityHidden).toBe(true);
    expect(result.draft.profileLayout.blocks.map(block => block.kind)).toEqual(['about']);
    expect(result.missingPhotos).toEqual([]);
  });
});

it('normalizes slot proportions and preserves placement through portable export and import', () => {
  const layout = {
    template: 'bento',
    blocks: [
      { kind: 'identity', photoPosition: 'end', align: 'center', verticalAlign: 'start' },
      { ...card, variant: 'auto', mediaPosition: 'right', mediaRatio: .6667, align: 'end', verticalAlign: 'center' },
    ],
  };
  const normalized = normalizeTeacherProfileLayout(layout)!;
  expect(normalized.blocks[0]).toMatchObject(layout.blocks[0]);
  expect(normalized.blocks[1]).toMatchObject({ ...layout.blocks[1], mediaRatio: .67 });
  const exported = exportPortableProfile({ ...draft, profileLayout: normalized });
  const parsed = parsePortableProfileInput(JSON.stringify(exported));
  expect(parsed).toMatchObject({ ok: true, document: { layout: { blocks: normalized.blocks } } });
  if (parsed.ok) {
    const applied = applyPortableProfile(draft, parsed.document);
    expect(applied.draft.profileLayout.blocks).toMatchObject(normalized.blocks);
  }
});

it.each([.24, .751, '0.5', NaN, Infinity, null])('rejects invalid image proportion %s in both protocols', mediaRatio => {
  const layout = { template: 'bento', blocks: [{ ...card, mediaRatio }] };
  expect(normalizeTeacherProfileLayout(layout)).toBeNull();
  expect(parsePortableProfileInput({ schema: TEACHER_PROFILE_PORTABLE_SCHEMA, profile: {}, layout }))
    .toMatchObject({ ok: false, errors: [expect.stringContaining('mediaRatio')] });
});

it.each([
  { ...card, mediaPosition: 'center' },
  { ...card, verticalAlign: 'bottom' },
  { kind: 'identity', photoPosition: 'right' },
  { kind: 'identity', verticalAlign: 'bottom' },
  { kind: 'identity', align: 'left' },
])('rejects unrecognized slot positions for %o', block => {
  const layout = { template: 'bento', blocks: [block] };
  expect(normalizeTeacherProfileLayout(layout)).toBeNull();
  expect(parsePortableProfileInput({ schema: TEACHER_PROFILE_PORTABLE_SCHEMA, profile: {}, layout }).ok).toBe(false);
});

it('gives imported cards without footprints compact defaults and keeps explicitly saved footprints', () => {
  const grid = { x: 0, y: 0, w: 2, h: 1.5 };
  const mobileGrid = { x: 0, y: 0, w: 2, h: 2 };
  const { draft: imported } = applyPortableProfile(draft, {
    schema: TEACHER_PROFILE_PORTABLE_SCHEMA, profile: {},
    layout: { template: 'bento', blocks: [{ kind: 'identity' }, { ...card, grid, mobileGrid }, { kind: 'courses' }] },
  });
  for (const columns of [2, 4] as const) {
    const items = profileGrid(imported.profileLayout.blocks, columns);
    expect(items.find(item => item.id === 'identity')).toMatchObject({ w: 1, h: 1 });
    expect(items.find(item => item.id === 'courses')).toMatchObject({ w: 1, h: 1 });
    expect(items.find(item => item.id === 'profile-block-work')).toMatchObject(columns === 4 ? grid : mobileGrid);
  }
});

it('round-trips standard-template illustrations without treating them as uploaded photos', () => {
  const layout = createStandardTeacherProfileLayout({});
  const portable = exportPortableProfile({ ...draft, profileLayout: layout });
  const parsed = parsePortableProfileInput(JSON.stringify(portable));
  expect(parsed.ok).toBe(true);
  if (parsed.ok) {
    expect(parsed.document.layout.blocks).toHaveLength(14);
    expect(parsed.document.layout.blocks.flatMap(block => 'illustration' in block ? [block.illustration] : []))
      .toEqual(['identity', 'studio', 'small-group', 'review']);
    expect(collectMissingPhotoSlots({ ...draft, images: [], profileLayout: layout })).toEqual([]);
  }
  expect(normalizeTeacherProfileLayout({ template: 'bento', blocks: [{ ...card, illustration: '/untrusted.jpg' }] })).toBeNull();
});


it('cleans legacy instructor examples while preserving an instructor-edited block', () => {
  const original = createStandardTeacherProfileLayout({});
  const layout = withoutInstructorProfileExamples({
    ...original,
    blocks: original.blocks.map(block => {
      if (!('id' in block)) return block;
      if (block.id === 'turn-studio') return { ...block, href: 'https://example.test/real-studio' };
      if (block.id === 'contact-wechat') return { ...block, titleZh: '微信 \u00b7 课程咨询（示例）', titleEn: 'WeChat \u00b7 Lesson enquiries (example)' };
      if (block.id === 'student-results') return { ...block, eyebrowZh: '虚构奖项 \u00b7 演示', eyebrowEn: 'Fictional awards \u00b7 Demo' };
      return block;
    }),
  });
  expect(layout.blocks).toHaveLength(3);
  expect(layout.blocks).toEqual(expect.arrayContaining([
    expect.objectContaining({ kind: 'identity' }),
    expect.objectContaining({ id: 'online-courses', titleZh: '在线课程' }),
    expect.objectContaining({ id: 'turn-studio', href: 'https://example.test/real-studio' }),
  ]));
  expect(layout.blocks[0]).not.toHaveProperty('illustration');
});
