import { describe, expect, it } from 'vitest';
import {
  applyPortableProfile, buildTeacherProfileAiPrompt, buildTeacherProfileMcpPrompt, collectMissingPhotoSlots, exportPortableProfile,
  formatTeacherProfileMcpConfig, parsePortableProfileInput, teacherProfileDesignSpec,
  TEACHER_PROFILE_PORTABLE_SCHEMA, type TeacherProfileLayout, type TeacherProfilePortableDocument,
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
      expect.objectContaining({ slot: 'showcase', ratioLabel: '3:4', recommendedPx: [900, 1200], hintZh: '讲师肖像' }),
      expect.objectContaining({ slot: 'byline', ratioLabel: '1:1' }),
      expect.objectContaining({ blockId: 'profile-block-new-card', ratioLabel: '4:3' }),
      expect.objectContaining({ blockKind: 'teaching', ratioLabel: '4:3' }),
    ]));
    expect(result.missingPhotos.filter(slot => slot.slot === 'showcaseExtras')).toHaveLength(2);
    expect(collectMissingPhotoSlots(result.draft).every(slot => !slot.hintZh)).toBe(true);
    expect(JSON.stringify(result.draft.profileLayout)).not.toContain('photoHintZh');
  });

  it('builds a valid example with identity and the full content limit', () => {
    const spec = teacherProfileDesignSpec('zh');
    expect(spec.example.layout.blocks).toHaveLength(spec.maxBlocks + 1);
    expect(spec.example.layout.pageStyle?.surface).toBe('seamless');
    expect(parsePortableProfileInput(spec.example).ok).toBe(true);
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
