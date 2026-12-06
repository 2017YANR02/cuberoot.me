import {
  TEACHER_CARD_ICON_KEYS, TEACHER_CARD_TONES, TEACHER_CARD_VARIANTS, TEACHER_EMBED_PHOTO_LIMIT, TEACHER_IDENTITY_PHOTO_SLOTS,
  TEACHER_IDENTITY_PRESETS, TEACHER_IDENTITY_VARIANTS, TEACHER_PAGE_STYLES, TEACHER_PROFILE_BLOCK_LIMIT, TEACHER_PROFILE_BUILTINS,
  TEACHER_PROFILE_CONTACT_KEYS, TEACHER_PROFILE_TEMPLATES, TEACHER_PROFILE_URL_CONTACT_KEYS, TEACHER_SURFACE_TONES,
  defaultTeacherProfileLayout, isTeacherProfileCustomBlock, isTeacherProfileLink, normalizeTeacherProfileLayout,
  teacherCardImageIds, teacherIdentityCard, teacherIdentityImageIds, teacherProfileBlockId, teacherWidgetSource, withTeacherIdentity,
  type IdentityPhotoSlot, type TeacherIdentityCard, type TeacherPhotoMeta, type TeacherProfileBlock,
  type TeacherProfileCustomBlock, type TeacherProfileLayout,
} from './platform';
import { applyGrid, identityExtraAspect, identityLayout, identityPhotoAspect, profileGrid, tilePhotoDimensions, tileSize } from './teacher-profile-grid';

export const TEACHER_PROFILE_PORTABLE_SCHEMA = 'cuberoot.teacher-profile/v1';
export type PortableContactKey = typeof TEACHER_PROFILE_CONTACT_KEYS[number];

export interface PortableProfileInfo {
  nameZh?: string;
  nameEn?: string;
  locationZh?: string;
  locationEn?: string;
  teachingMode?: 'online' | 'in_person' | 'both';
  descriptionZh?: string;
  descriptionEn?: string;
  specialtiesZh?: string[];
  specialtiesEn?: string[];
  website?: string;
  wcaId?: string;
  contacts?: Partial<Record<PortableContactKey, string>>;
}

type PhotoHints = { photoHintZh?: string; photoHintEn?: string };
export type PortableProfileBlock = (
  Omit<TeacherIdentityCard, 'avatarId' | 'photoIds' | 'stylePhotos' | 'showcaseExtras'>
  | Omit<TeacherProfileCustomBlock, 'imageId' | 'imageIds'>
  | Exclude<TeacherProfileBlock, TeacherIdentityCard | TeacherProfileCustomBlock>
) & PhotoHints;

export interface TeacherProfilePortableDocument {
  schema: typeof TEACHER_PROFILE_PORTABLE_SCHEMA;
  profile?: PortableProfileInfo;
  layout: Pick<TeacherProfileLayout, 'template' | 'displayMode' | 'pageStyle' | 'identityHidden'> & { blocks: PortableProfileBlock[] };
}

export type PortableProfileDraft = PortableProfileInfo & {
  images: readonly { id: number; kind: string }[];
  profileLayout?: TeacherProfileLayout | null;
  isVisible?: boolean;
};
export type PortableProfileOptions = { preservePhotos?: boolean; mergeProfile?: 'all' | 'layout_only' | 'fill_empty' };
export type MissingProfilePhoto = {
  hintZh?: string;
  hintEn?: string;
  blockId: string;
  blockKind: TeacherProfileBlock['kind'];
  slot?: IdentityPhotoSlot | 'showcaseExtras';
  aspect: [number, number];
  ratioLabel: string;
  recommendedPx: [number, number];
};

const textLimits = {
  nameZh: 160, nameEn: 160, locationZh: 160, locationEn: 160,
  descriptionZh: 2000, descriptionEn: 2000, website: 2000, wcaId: 20,
} as const;
const photoHints = ['photoHintZh', 'photoHintEn'] as const;
const profileKeys = [...Object.keys(textLimits), 'teachingMode', 'specialtiesZh', 'specialtiesEn', 'contacts'];
const baseBlockKeys = ['kind', 'grid', 'mobileGrid', 'tone', ...photoHints];
const customLimits = {
  titleZh: 120, titleEn: 120, bodyZh: 1600, bodyEn: 1600, source: 2000, href: 2000,
  eyebrowZh: 80, eyebrowEn: 80, icon: 80, metric: 80, labelZh: 80, labelEn: 80,
};
const customKeys = ['id', ...Object.keys(customLimits), 'variant', 'align', 'divider', 'hideCaption'];
const identityKeys = ['preset', 'variant', 'showIntro', 'showSpecialties'];
const photoFields = ['imageId', 'imageIds', 'avatarId', 'photoIds', 'stylePhotos', 'showcaseExtras'] as const;

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function rejectUnknown(value: Record<string, unknown>, keys: readonly string[], path: string, errors: string[]) {
  for (const key of Object.keys(value)) if (!keys.includes(key)) errors.push(`${path}.${key}: unexpected field`);
}

function checkText(value: Record<string, unknown>, key: string, limit: number, path: string, errors: string[]) {
  const item = value[key];
  if (item !== undefined && (typeof item !== 'string' || item.length > limit)) {
    errors.push(`${path}.${key}: expected a string up to ${limit} characters`);
  }
}

function checkChoice(value: unknown, choices: readonly string[], path: string, errors: string[]) {
  if (value !== undefined && (typeof value !== 'string' || !choices.includes(value))) {
    errors.push(`${path}: expected ${choices.join(' | ')}`);
  }
}

function isHttp(value: string) {
  try {
    return ['https:', 'http:'].includes(new URL(value.trim()).protocol);
  } catch {
    return false;
  }
}

function imageEndpoint(value: string) {
  try {
    return /^\/v1\/article\/img\/\d+(?:\/|$)/.test(new URL(value, 'https://cuberoot.me').pathname);
  } catch {
    return false;
  }
}

function checkProfile(value: unknown, errors: string[]) {
  const profile = record(value);
  if (!profile) {
    errors.push('profile: expected an object');
    return;
  }
  rejectUnknown(profile, profileKeys, 'profile', errors);
  for (const [key, limit] of Object.entries(textLimits)) checkText(profile, key, limit, 'profile', errors);
  checkChoice(profile.teachingMode, ['online', 'in_person', 'both'], 'profile.teachingMode', errors);
  for (const key of ['specialtiesZh', 'specialtiesEn'] as const) {
    const items = profile[key];
    if (items !== undefined && (!Array.isArray(items) || items.length > 8 || items.some(item => typeof item !== 'string' || item.length > 50))) {
      errors.push(`profile.${key}: expected up to 8 strings of 50 characters or fewer`);
    }
  }
  if (typeof profile.website === 'string' && profile.website.trim() && !isHttp(profile.website)) errors.push('profile.website: expected an HTTP(S) URL');
  if (typeof profile.wcaId === 'string' && profile.wcaId.trim() && !/^\d{4}[A-Z]{4}\d{2}$/i.test(profile.wcaId.trim())) errors.push('profile.wcaId: invalid WCA ID');
  if (profile.contacts === undefined) return;
  const contacts = record(profile.contacts);
  if (!contacts) {
    errors.push('profile.contacts: expected an object');
    return;
  }
  rejectUnknown(contacts, TEACHER_PROFILE_CONTACT_KEYS, 'profile.contacts', errors);
  for (const key of TEACHER_PROFILE_CONTACT_KEYS) checkText(contacts, key, 500, 'profile.contacts', errors);
  for (const key of TEACHER_PROFILE_URL_CONTACT_KEYS) {
    const url = contacts[key];
    if (typeof url === 'string' && url.trim() && !isHttp(url)) errors.push(`profile.contacts.${key}: expected an HTTP(S) URL`);
  }
  if (typeof contacts.email === 'string' && contacts.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacts.email.trim())) {
    errors.push('profile.contacts.email: invalid email');
  }
}

function checkGrid(value: unknown, columns: number, path: string, errors: string[]) {
  if (value === undefined) return;
  const grid = record(value);
  if (!grid) {
    errors.push(`${path}: expected { x, y, w, h }`);
    return;
  }
  rejectUnknown(grid, ['x', 'y', 'w', 'h'], path, errors);
  const { x, y, w, h } = grid;
  if (typeof x !== 'number' || !Number.isInteger(x) || x < 0 || x >= columns) errors.push(`${path}.x: expected a column from 0 to ${columns - 1}`);
  if (typeof y !== 'number' || !Number.isInteger(y * 2) || y < 0 || y > 256) errors.push(`${path}.y: expected a half-row from 0 to 256`);
  if (typeof w !== 'number' || !Number.isInteger(w) || w < 1 || w > columns || typeof x === 'number' && x + w > columns) {
    errors.push(`${path}.w: width must fit inside ${columns} columns`);
  }
  if (typeof h !== 'number' || !Number.isInteger(h * 2) || h < .5 || h > 4) errors.push(`${path}.h: expected a height from 0.5 to 4 in half-rows`);
}

function checkBlock(value: unknown, index: number, errors: string[]) {
  const path = `layout.blocks[${index}]`;
  const block = record(value);
  if (!block) {
    errors.push(`${path}: expected an object`);
    return;
  }
  const kind = block.kind;
  const custom = kind === 'card' || kind === 'embed' || kind === 'section';
  if (!custom && !TEACHER_PROFILE_BUILTINS.some(item => kind === item)) {
    errors.push(`${path}.kind: unsupported block type`);
    return;
  }
  rejectUnknown(block, [...baseBlockKeys, ...(custom ? customKeys : kind === 'identity' ? identityKeys : kind === 'courses' ? ['courseId'] : [])], path, errors);
  checkGrid(block.grid, 4, `${path}.grid`, errors);
  checkGrid(block.mobileGrid, 2, `${path}.mobileGrid`, errors);
  checkChoice(block.tone, kind === 'card' ? TEACHER_CARD_TONES : TEACHER_SURFACE_TONES, `${path}.tone`, errors);
  for (const key of photoHints) checkText(block, key, 500, path, errors);
  if (custom) {
    if (typeof block.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(block.id)) errors.push(`${path}.id: use 1–40 lowercase letters, digits or hyphens`);
    for (const key of ['titleZh', 'titleEn', 'bodyZh', 'bodyEn']) {
      if (block[key] === undefined) errors.push(`${path}.${key}: required string (may be empty)`);
    }
    for (const [key, limit] of Object.entries(customLimits)) checkText(block, key, limit, path, errors);
    checkChoice(block.variant, TEACHER_CARD_VARIANTS, `${path}.variant`, errors);
    checkChoice(block.align, kind === 'section' ? ['start', 'center'] : ['start', 'center', 'end'], `${path}.align`, errors);
    if (block.icon !== '') checkChoice(block.icon, TEACHER_CARD_ICON_KEYS, `${path}.icon`, errors);
    if (typeof block.source === 'string' && block.source.trim() && (!teacherWidgetSource(block.source) || imageEndpoint(block.source))) {
      errors.push(`${path}.source: expected a portable public media source`);
    }
    if (typeof block.href === 'string' && block.href.trim() && (!isTeacherProfileLink(block.href.trim()) || imageEndpoint(block.href))) {
      errors.push(`${path}.href: expected an HTTP(S) or site-relative link`);
    }
    for (const key of ['divider', 'hideCaption']) if (block[key] !== undefined && typeof block[key] !== 'boolean') errors.push(`${path}.${key}: expected true or false`);
  } else if (kind === 'identity') {
    checkChoice(block.variant, TEACHER_IDENTITY_VARIANTS, `${path}.variant`, errors);
    checkChoice(block.preset, Object.keys(TEACHER_IDENTITY_PRESETS), `${path}.preset`, errors);
    for (const key of ['showIntro', 'showSpecialties']) if (block[key] !== undefined && typeof block[key] !== 'boolean') errors.push(`${path}.${key}: expected true or false`);
  } else if (kind === 'courses' && block.courseId !== undefined
    && (typeof block.courseId !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(block.courseId))) {
    errors.push(`${path}.courseId: expected a course UUID`);
  }
}

export function parsePortableProfileInput(raw: unknown):
  { ok: true; document: TeacherProfilePortableDocument } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  let input = raw;
  if (typeof raw === 'string') {
    try {
      input = JSON.parse(raw);
    } catch {
      const body = raw.match(/```(?:json)?\s*\r?\n([\s\S]*?)```/i)?.[1];
      try { input = JSON.parse(body ?? ''); }
      catch { return { ok: false, errors: ['document: expected valid JSON or a JSON code block'] }; }
    }
  }
  const root = record(input);
  if (!root) return { ok: false, errors: ['document: expected an object'] };
  rejectUnknown(root, ['schema', 'profile', 'layout'], 'document', errors);
  if (root.schema !== TEACHER_PROFILE_PORTABLE_SCHEMA) errors.push(`schema: expected ${TEACHER_PROFILE_PORTABLE_SCHEMA}`);
  if (root.profile !== undefined) checkProfile(root.profile, errors);
  const layout = record(root.layout);
  if (!layout) return { ok: false, errors: [...errors, 'layout: expected an object'] };
  rejectUnknown(layout, ['displayMode', 'template', 'pageStyle', 'blocks', 'identityHidden'], 'layout', errors);
  if (layout.identityHidden !== undefined && typeof layout.identityHidden !== 'boolean') errors.push('layout.identityHidden: expected a boolean');
  if (layout.template === undefined) errors.push('layout.template: required');
  checkChoice(layout.template, TEACHER_PROFILE_TEMPLATES, 'layout.template', errors);
  checkChoice(layout.displayMode, ['canvas', 'classic'], 'layout.displayMode', errors);
  if (layout.pageStyle !== undefined) {
    const style = record(layout.pageStyle);
    if (!style) errors.push('layout.pageStyle: expected an object');
    else {
      rejectUnknown(style, Object.keys(TEACHER_PAGE_STYLES), 'layout.pageStyle', errors);
      for (const [key, choices] of Object.entries(TEACHER_PAGE_STYLES)) checkChoice(style[key], choices, `layout.pageStyle.${key}`, errors);
    }
  }
  if (!Array.isArray(layout.blocks) || layout.blocks.length > TEACHER_PROFILE_BLOCK_LIMIT + 1) {
    return { ok: false, errors: [...errors, `layout.blocks: expected at most ${TEACHER_PROFILE_BLOCK_LIMIT} blocks plus identity`] };
  }
  const ids = new Set<string>();
  for (const [index, value] of layout.blocks.entries()) {
    checkBlock(value, index, errors);
    const block = record(value);
    if (block && typeof block.kind === 'string') {
      const id = typeof block.id === 'string' ? `profile-block-${block.id}` : block.kind;
      if (ids.has(id)) errors.push(`layout.blocks[${index}]: duplicate block ${id}`);
      ids.add(id);
    }
  }
  const normalized = errors.length ? null : normalizeTeacherProfileLayout(layout);
  if (!normalized) return { ok: false, errors: errors.length ? errors : ['layout.blocks: invalid block combination or count'] };
  const blocks = normalized.blocks.map((block, index) => {
    const hints = layout.blocks as PhotoHints[];
    return { ...block, ...Object.fromEntries(photoHints.flatMap(key => hints[index][key] === undefined ? [] : [[key, hints[index][key]]])) };
  });
  return { ok: true, document: { schema: TEACHER_PROFILE_PORTABLE_SCHEMA,
    ...(root.profile !== undefined && { profile: root.profile as PortableProfileInfo }), layout: { ...normalized, blocks },
  } };
}

export function exportPortableProfile(entry: PortableProfileDraft): TeacherProfilePortableDocument {
  const layout = normalizeTeacherProfileLayout(entry.profileLayout) ?? defaultTeacherProfileLayout();
  const profile = Object.fromEntries(profileKeys.flatMap(key => {
    const value = entry[key as keyof PortableProfileInfo];
    return value === undefined ? [] : [[key, value]];
  })) as PortableProfileInfo;
  if (profile.contacts) profile.contacts = Object.fromEntries(TEACHER_PROFILE_CONTACT_KEYS.flatMap(key =>
    profile.contacts?.[key] === undefined ? [] : [[key, profile.contacts[key]]]));
  return { schema: TEACHER_PROFILE_PORTABLE_SCHEMA, profile, layout: {
    template: layout.template,
    ...(layout.identityHidden && { identityHidden: true }),
    ...(layout.displayMode && { displayMode: layout.displayMode }),
    ...(layout.pageStyle && { pageStyle: layout.pageStyle }),
    blocks: layout.blocks.map(block => {
      const portable: Record<string, unknown> = { ...block };
      for (const field of photoFields) delete portable[field];
      if (typeof portable.icon === 'string' && !TEACHER_CARD_ICON_KEYS.some(icon => icon === portable.icon)) delete portable.icon;
      for (const field of ['source', 'href']) if (typeof portable[field] === 'string' && imageEndpoint(portable[field])) delete portable[field];
      return portable as unknown as PortableProfileBlock;
    }),
  } };
}

export function reducePortablePhotoAspect([w, h]: readonly [number, number]): [number, number] {
  const width = Math.round(w * 2), height = Math.round(h * 2);
  let a = width, b = height;
  while (b) [a, b] = [b, a % b];
  return [width / a, height / a];
}

export function teacherIdentitySlotImageId(block: TeacherIdentityCard | undefined, legacyId: number | undefined,
  slot: IdentityPhotoSlot, [w, h]: readonly [number, number], photoMeta: TeacherPhotoMeta): number | undefined {
  const slots = block?.stylePhotos ?? {};
  if (!Object.hasOwn(slots, slot)) {
    const size = legacyId && photoMeta[legacyId];
    return size && Math.abs(Math.log(size.w / size.h / (w / h))) <= .18 ? legacyId : undefined;
  }
  const id = slots[slot];
  if (id == null) return undefined;
  if (slot === 'cover') {
    const size = photoMeta[id];
    if (!size || Math.abs(Math.log(size.w / size.h / (w / h))) > 1 / Math.min(size.w, size.h)) return undefined;
  }
  return id;
}

export function collectMissingPhotoSlots(draft: PortableProfileDraft): MissingProfilePhoto[] {
  const layout = withTeacherIdentity(normalizeTeacherProfileLayout(draft.profileLayout) ?? defaultTeacherProfileLayout());
  const identity = teacherIdentityCard(layout);
  const legacy = identity?.avatarId === null ? undefined : identity?.avatarId ?? draft.images.find(image => image.kind === 'portrait')?.id;
  const missing = new Map<string, MissingProfilePhoto>();
  const add = (block: TeacherProfileBlock, dimensions: readonly [number, number], slot?: MissingProfilePhoto['slot'], index = 0) => {
    const aspect = reducePortablePhotoAspect(dimensions);
    const blockId = teacherProfileBlockId(block);
    const ratioLabel = aspect.join(':');
    missing.set(`${blockId}/${slot ?? ''}/${ratioLabel}/${index}`, { blockId, blockKind: block.kind,
      ...(slot && { slot }), aspect, ratioLabel, recommendedPx: [...tilePhotoDimensions(aspect)] });
  };
  for (const cols of [4, 2] as const) {
    const sizes = new Map(profileGrid(layout.blocks, cols).map(item => [item.id, tileSize(item)]));
    for (const block of layout.blocks) {
      const size = sizes.get(teacherProfileBlockId(block))!;
      if (block.kind === 'identity') {
        const slot = identityLayout(size, block);
        if (slot === 'essay') continue;
        const dimensions = identityPhotoAspect(slot, size);
        const main = teacherIdentitySlotImageId(block, legacy, slot, dimensions, layout.photoMeta ?? {});
        if (!main) add(block, dimensions, slot);
        if (slot === 'showcase') {
          const extras = (block.showcaseExtras ?? []).filter(id => id !== main).length;
          for (let i = extras; i < 2; i++) add(block, identityExtraAspect, 'showcaseExtras', i);
        }
      } else if (isTeacherProfileCustomBlock(block) && block.kind !== 'section' && block.variant === 'cover'
        && !teacherCardImageIds(block).some(id => draft.images.some(image => image.id === id)) && teacherWidgetSource(block.source ?? '')?.type !== 'image') {
        add(block, [size.w, size.h]);
      } else if (block.kind === 'teaching' && !draft.images.some(image => image.id !== draft.images.find(image => image.kind === 'portrait')?.id)) {
        add(block, [4, 3]);
      }
    }
  }
  return [...missing.values()];
}

const empty = (value: unknown) => value == null || typeof value === 'string' && !value.trim() || Array.isArray(value) && !value.length;

export function applyPortableProfile<T extends PortableProfileDraft>(currentDraft: T, document: TeacherProfilePortableDocument, options: PortableProfileOptions = {}) {
  const { preservePhotos = true, mergeProfile = 'all' } = options;
  const old = normalizeTeacherProfileLayout(currentDraft.profileLayout);
  const previous = new Map(old?.blocks.map(block => [teacherProfileBlockId(block), block]));
  const images = preservePhotos ? currentDraft.images : currentDraft.images.slice(0, 0);
  const imageIds = new Set(images.map(image => image.id));
  const normalized = normalizeTeacherProfileLayout(document.layout);
  if (!normalized) throw new Error('layout.blocks: invalid profile layout');
  let layout = withTeacherIdentity(normalized);
  const oldIdentity = teacherIdentityCard(old);
  if (preservePhotos) {
    layout = { ...layout, blocks: layout.blocks.map(block => {
      if (block.kind === 'identity' && oldIdentity) {
        const { avatarId, photoIds, stylePhotos, showcaseExtras } = oldIdentity;
        return { ...block, ...(avatarId !== undefined && { avatarId }), ...(photoIds && { photoIds }),
          ...(stylePhotos && { stylePhotos }), ...(showcaseExtras && { showcaseExtras }) };
      }
      const saved = previous.get(teacherProfileBlockId(block));
      if (!saved || !isTeacherProfileCustomBlock(saved) || !isTeacherProfileCustomBlock(block) || saved.kind !== block.kind) return block;
      const imageId = saved.imageId && imageIds.has(saved.imageId) ? saved.imageId : undefined;
      const imageIdsBound = saved.imageIds?.filter(id => imageIds.has(id));
      return { ...block, ...(imageId !== undefined && { imageId }), ...(imageIdsBound?.length && { imageIds: imageIdsBound }),
        ...(block.source === undefined && saved.source && imageEndpoint(saved.source) && { source: saved.source }),
        ...(block.href === undefined && saved.href && imageEndpoint(saved.href) && { href: saved.href }) };
    }) };
    teacherIdentityImageIds(teacherIdentityCard(layout)).forEach(id => imageIds.add(id));
    const meta = Object.entries(old?.photoMeta ?? {}).filter(([id]) => imageIds.has(Number(id)));
    if (meta.length) layout.photoMeta = Object.fromEntries(meta);
  }
  // Resolve collisions consistently with the canvas, and materialize implicit placements.
  for (const cols of [4, 2] as const) layout = { ...layout, blocks: applyGrid(layout.blocks, profileGrid(layout.blocks, cols), cols) };
  const patch: PortableProfileInfo = {};
  if (mergeProfile !== 'layout_only' && document.profile) {
    for (const name of profileKeys) {
      const key = name as keyof PortableProfileInfo;
      const value = document.profile[key];
      if (value === undefined) continue;
      if (key === 'contacts') {
        const contacts = { ...currentDraft.contacts };
        for (const key of TEACHER_PROFILE_CONTACT_KEYS) {
          const next = document.profile.contacts?.[key];
          if (next !== undefined && (mergeProfile !== 'fill_empty' || empty(contacts[key]))) contacts[key] = next;
        }
        patch.contacts = contacts;
      } else if (mergeProfile !== 'fill_empty' || empty(currentDraft[key])) {
        Object.assign(patch, { [key]: value });
      }
    }
  }
  const draft = { ...currentDraft, ...patch, images, profileLayout: layout } as T & { profileLayout: TeacherProfileLayout };
  if (empty(draft.nameZh?.trim()) && empty(draft.nameEn?.trim())) throw new Error('profile.nameZh/nameEn: at least one name is required');
  if (draft.isVisible && empty(draft.descriptionZh?.trim()) && empty(draft.descriptionEn?.trim())) throw new Error('profile.descriptionZh/descriptionEn: a public profile needs a description');
  const hints = new Map(document.layout.blocks.map(block => [teacherProfileBlockId(block as TeacherProfileBlock), block]));
  const profileErrors: string[] = [];
  checkProfile(Object.fromEntries(profileKeys.flatMap(key => {
    const value = draft[key as keyof PortableProfileInfo];
    return value === undefined ? [] : [[key, value]];
  })), profileErrors);
  if (profileErrors.length) throw new Error(profileErrors.join('\n'));
  const missingPhotos = collectMissingPhotoSlots(draft).map(item => {
    const block = hints.get(item.blockId);
    return { ...item, ...(block?.photoHintZh && { hintZh: block.photoHintZh }), ...(block?.photoHintEn && { hintEn: block.photoHintEn }) };
  });
  const warnings: string[] = [];
  if (preservePhotos && old?.blocks.some(block => isTeacherProfileCustomBlock(block) && teacherCardImageIds(block).length
    && !layout.blocks.some(next => next.kind === block.kind && teacherProfileBlockId(next) === teacherProfileBlockId(block)))) {
    warnings.push('Photos from replaced blocks remain in the photo library.');
  }
  return { draft, missingPhotos, warnings };
}

function designExample(): TeacherProfilePortableDocument {
  const blocks: PortableProfileBlock[] = TEACHER_PROFILE_BUILTINS.map(kind => ({ kind }));
  const samples = [
    ['start', 'section', '开始学习', 'Start here', '按目前的水平选择练习路径。', 'Choose a path that fits your current level.'],
    ['first-solve', 'card', '第一次复原', 'First solve', '认识零件，练习底层十字，再完成第一层。', 'Learn the pieces, practice the cross, then solve the first layer.'],
    ['practice', 'card', '练习计划', 'Practice plan', '每天记录一个容易卡住的步骤，下一次先复盘。', 'Record one sticking point per session and start there next time.'],
    ['progress', 'card', '复盘记录', 'Progress notes', '记录思路和稳定性，也记录用时。', 'Track decisions, consistency, and solve time.'],
    ['class', 'section', '课堂安排', 'In class', '讲解、练习和复盘都有独立时间。', 'Each lesson makes time for explanation, practice, and review.'],
    ['materials', 'card', '课前准备', 'Before class', '准备常用的魔方和一份练习记录。', 'Bring your usual cube and practice notes.'],
    ['lesson', 'card', '课堂片段', 'A class in action', '观察动作之后，马上自己练习一次。', 'Try each move immediately after watching it.'],
    ['questions', 'card', '常见问题', 'Frequently asked questions', '首次上课可以从任何复原阶段开始。', 'You can start at any stage of the solve.'],
    ['follow-up', 'card', '课后跟进', 'After class', '把遇到的问题和练习片段发给讲师。', 'Share questions and practice clips with your instructor.'],
    ['booking', 'card', '预约前留言', 'Before booking', '说明你的目标和方便的时间。', 'Tell your instructor your goals and availability.'],
  ] as const;
  for (const [id, kind, titleZh, titleEn, bodyZh, bodyEn] of samples) {
    blocks.push({ id, kind, titleZh, titleEn, bodyZh, bodyEn,
      ...(id === 'lesson' && { variant: 'cover' as const, photoHintZh: '课堂练习时的横幅照片', photoHintEn: 'Wide photo of hands-on practice' }) });
  }
  let placed = blocks as TeacherProfileBlock[];
  for (const cols of [4, 2] as const) placed = applyGrid(placed, profileGrid(placed, cols), cols);
  return { schema: TEACHER_PROFILE_PORTABLE_SCHEMA, profile: { descriptionZh: '从第一次复原到稳定完成，按小步骤学习。', descriptionEn: 'Learn in small steps, from your first solve to consistent results.' },
    layout: { template: 'bento', displayMode: 'canvas', pageStyle: { surface: 'seamless', density: 'airy' }, blocks: placed } };
}

export function teacherProfileDesignSpec(lang: 'zh' | 'en') {
  const format = lang === 'zh'
    ? '返回符合 schema 的 JSON。id 使用小写字母、数字和连字符。桌面 4 列，移动 2 列，纵向用 0.5 单位，坐标从 0 开始。每个自定义块提供中英文标题与正文（允许空字符串）。图片用 photoHintZh / photoHintEn 描述。数据源支持 HTTPS 音视频/图片、主流媒体平台链接、GitHub 用户名和地图坐标。'
    : 'Return JSON matching the schema. Use lowercase letters, digits, and hyphens for IDs. Desktop has 4 columns, mobile 2, with half-row vertical units and zero-based coordinates. Supply both languages for custom titles and bodies (empty strings are allowed). Describe photos with photoHintZh / photoHintEn. Sources include HTTPS media, supported video or audio providers, GitHub usernames, and map coordinates.';
  return {
    schema: TEACHER_PROFILE_PORTABLE_SCHEMA, format, maxBlocks: TEACHER_PROFILE_BLOCK_LIMIT, identityAdditional: true,
    profile: { textLimits, contacts: TEACHER_PROFILE_CONTACT_KEYS, urlContacts: TEACHER_PROFILE_URL_CONTACT_KEYS,
      teachingModes: ['online', 'in_person', 'both'], specialtiesLimit: 8 },
    builtins: TEACHER_PROFILE_BUILTINS, primitives: ['card', 'embed', 'section'], templates: TEACHER_PROFILE_TEMPLATES,
    pageStyles: TEACHER_PAGE_STYLES, cardVariants: TEACHER_CARD_VARIANTS, cardTones: TEACHER_CARD_TONES,
    sectionTones: TEACHER_SURFACE_TONES, icons: TEACHER_CARD_ICON_KEYS, identityPresets: TEACHER_IDENTITY_PRESETS, identityVariants: TEACHER_IDENTITY_VARIANTS,
    identityPhotoSlots: TEACHER_IDENTITY_PHOTO_SLOTS,
    identityPhotos: TEACHER_IDENTITY_PHOTO_SLOTS.map(slot => ({
      slot, aspect: slot === 'cover' ? 'w:h' : identityPhotoAspect(slot, { w: 2, h: 1 }).join(':'),
    })), showcaseExtras: { maxPhotos: 2, aspect: identityExtraAspect.join(':') },
    embedPhotoLimit: TEACHER_EMBED_PHOTO_LIMIT,
    grid: { desktopColumns: 4, mobileColumns: 2, heightStep: .5, minHeight: .5, maxHeight: 4 },
    sources: Object.fromEntries(['31.2304, 121.4737', 'octocat', 'https://example.com/lesson.mp4', 'https://example.com/lesson.mp3',
      'https://example.com/lesson.webp', 'https://youtu.be/M7lc1UVf-VE', 'https://example.com/'].map(source => [source, teacherWidgetSource(source)?.type])),
    example: designExample(),
  };
}

export function buildTeacherProfileAiPrompt(lang: 'zh' | 'en', currentDraft?: PortableProfileDraft) {
  const { example, format, ...spec } = teacherProfileDesignSpec(lang);
  const sections = [lang === 'zh' ? '请根据我接下来补充的讲师资料设计 CubeRoot 主页，只返回一份 JSON。' : 'Design a CubeRoot instructor profile from the details I provide. Return one JSON document.',
    format, JSON.stringify(spec, null, 2), lang === 'zh' ? '格式示例' : 'Example', JSON.stringify(example, null, 2)];
  if (currentDraft) {
    sections.push(lang === 'zh' ? '以下是我当前的主页 JSON，请在此基础上优化。' : 'Here is my current homepage JSON. Use it as the starting point.',
      JSON.stringify(exportPortableProfile(currentDraft), null, 2));
  }
  return sections.join('\n\n');
}

export function buildTeacherProfileMcpPrompt(lang: 'zh' | 'en') {
  return {
    zh: [
      '请通过已连接的 CubeRoot MCP 帮我设计讲师主页。',
      '1. 先调用 get_profile 读取当前主页资料和已上传照片，再调用 get_design_spec（lang: "zh"）了解所有组件、15 个内容块上限、桌面和移动网格尺寸以及无边框模式。',
      '2. 根据我接下来发给你的自我介绍，设计一套清爽、视觉平衡、中英文内容齐全的主页。如果资料不足，先问我 2–3 个关键问题。为需要补传的图片填写中英文 photoHint。',
      '3. 调用 apply_profile_document，传入完整 document，并设置 dryRun: true、preservePhotos: true。修正校验错误后，用同一份通过校验的 document 正式写入（dryRun: false、preservePhotos: true）。保持主页原有公开状态。',
      '4. 完成后调用 list_missing_photos，简明列出需要我回网页补传的照片、对应组件和裁剪比例。',
    ],
    en: [
      'Help me design my instructor homepage using the connected CubeRoot MCP server.',
      '1. Call get_profile to read my current homepage and uploaded photos, then call get_design_spec (lang: "en") for the full component catalog, the 15-content-block limit, desktop and mobile grid sizes, and borderless mode.',
      '2. Use the introduction I send next to design a clean, balanced homepage with complete Chinese and English copy. If you need more details, ask me 2–3 key questions first. Add bilingual photoHint fields for any photos I need to supply.',
      '3. Call apply_profile_document with the full document, dryRun: true, and preservePhotos: true. Fix any validation errors, then apply the validated document with dryRun: false and preservePhotos: true. Keep the current visibility setting.',
      '4. After saving, call list_missing_photos and give me a short checklist of the photos to upload on the website, with their components and crop ratios.',
    ],
  }[lang].join('\n\n');
}

export type TeacherProfileMcpFormat = 'json' | 'toml' | 'text';

export function formatTeacherProfileMcpConfig(format: TeacherProfileMcpFormat, endpoint: string, token: string) {
  const authorization = `Bearer ${token}`;
  switch (format) {
    case 'json':
      return JSON.stringify({
        mcpServers: { 'cuberoot-teacher-profile': { url: endpoint, headers: { Authorization: authorization } } },
      }, null, 2);
    case 'toml':
      return ['[mcp_servers.cuberoot_teacher_profile]', `url = ${JSON.stringify(endpoint)}`,
        `http_headers = { Authorization = ${JSON.stringify(authorization)} }`].join('\n');
    case 'text':
      return `MCP URL: ${endpoint}\nAuthorization: ${authorization}`;
  }
}
