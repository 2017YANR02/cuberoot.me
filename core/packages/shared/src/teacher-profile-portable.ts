import {
  TEACHER_CARD_ICON_KEYS, TEACHER_CARD_TONES, TEACHER_CARD_VARIANTS, TEACHER_EMBED_PHOTO_LIMIT, TEACHER_IDENTITY_ACTIVE_PHOTO_SLOTS,
  TEACHER_IDENTITY_PRESETS, TEACHER_IDENTITY_VARIANTS, TEACHER_PAGE_STYLES, TEACHER_PROFILE_BLOCK_LIMIT, TEACHER_PROFILE_BUILTINS, TEACHER_PROFILE_CANVAS_BUILTINS,
  TEACHER_PROFILE_CONTACT_KEYS, TEACHER_PROFILE_TEMPLATES, TEACHER_PROFILE_URL_CONTACT_KEYS, TEACHER_SURFACE_TONES,
  TEACHER_CARD_ILLUSTRATIONS, TEACHER_MEDIA_POSITIONS, TEACHER_VERTICAL_ALIGNS, TEACHER_IDENTITY_PHOTO_POSITIONS, isTeacherMediaRatio,
  defaultTeacherProfileLayout, isTeacherProfileCustomBlock, isTeacherProfileLink, normalizeTeacherProfileLayout,
  teacherCardImageIds, teacherIdentityCard, teacherIdentityImageIds, teacherProfileBlockId, teacherWidgetSource, withTeacherIdentity, withoutDuplicateTeacherAbout,
  type ActiveIdentityPhotoSlot, type IdentityPhotoSlot, type TeacherPhotoMeta, type TeacherIdentityCard, type TeacherProfileBlock,
  type TeacherProfileCustomBlock, type TeacherProfileLayout,
} from './platform';
import { applyGrid, identityLayoutSpec, identityPhotoAspect, identityPhotoSlotAspects, isIdentityAvatarSlot, profileGrid, recommendedSizes, tilePhotoDimensions, tileSize } from './teacher-profile-grid';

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
  | Omit<TeacherProfileCustomBlock, 'imageId' | 'imageIds' | 'coverImageId'>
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
const customKeys = ['id', ...Object.keys(customLimits), 'variant', 'align', 'divider', 'hideCaption', 'mediaPosition', 'mediaRatio', 'verticalAlign', 'illustration'];
const identityKeys = ['preset', 'variant', 'showIntro', 'showSpecialties', 'photoPosition', 'align', 'verticalAlign', 'illustration'];
const photoFields = ['imageId', 'imageIds', 'coverImageId', 'avatarId', 'photoIds', 'stylePhotos', 'showcaseExtras'] as const;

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
    checkChoice(block.illustration, kind === 'card' ? TEACHER_CARD_ILLUSTRATIONS : [], `${path}.illustration`, errors);
    checkChoice(block.mediaPosition, TEACHER_MEDIA_POSITIONS, `${path}.mediaPosition`, errors);
    checkChoice(block.verticalAlign, TEACHER_VERTICAL_ALIGNS, `${path}.verticalAlign`, errors);
    if (block.mediaRatio !== undefined && !isTeacherMediaRatio(block.mediaRatio)) errors.push(`${path}.mediaRatio: expected a number between 0.25 and 0.75`);
    if (block.icon !== '') checkChoice(block.icon, TEACHER_CARD_ICON_KEYS, `${path}.icon`, errors);
    if (typeof block.source === 'string' && block.source.trim() && (!teacherWidgetSource(block.source) || imageEndpoint(block.source))) {
      errors.push(`${path}.source: expected a portable public media source`);
    }
    if (typeof block.href === 'string' && block.href.trim() && (!isTeacherProfileLink(block.href.trim()) || imageEndpoint(block.href))) {
      errors.push(`${path}.href: expected an HTTP(S) or site-relative link`);
    }
    for (const key of ['divider', 'hideCaption']) if (block[key] !== undefined && typeof block[key] !== 'boolean') errors.push(`${path}.${key}: expected true or false`);
  } else if (kind === 'identity') {
    checkChoice(block.illustration, ['identity'], `${path}.illustration`, errors);
    checkChoice(block.photoPosition, TEACHER_IDENTITY_PHOTO_POSITIONS, `${path}.photoPosition`, errors);
    checkChoice(block.align, TEACHER_VERTICAL_ALIGNS, `${path}.align`, errors);
    checkChoice(block.verticalAlign, TEACHER_VERTICAL_ALIGNS, `${path}.verticalAlign`, errors);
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
  const layout = withoutDuplicateTeacherAbout(normalizeTeacherProfileLayout(entry.profileLayout) ?? defaultTeacherProfileLayout());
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

// The old portrait and cover keys served multiple crops. Recover their photo
// only when its saved dimensions identify the requested composition.
const legacyIdentitySlots: Partial<Record<ActiveIdentityPhotoSlot, IdentityPhotoSlot>> = {
  portraitShort: 'portrait', portraitTall: 'portrait', coverWide: 'cover', coverFeature: 'cover', coverSquare: 'cover',
};

export function teacherIdentitySlotImageId(block: TeacherIdentityCard | undefined, portraitId: number | undefined,
  slot: ActiveIdentityPhotoSlot, photoMeta?: TeacherPhotoMeta): number | undefined {
  const slots = block?.stylePhotos ?? {};
  const [w, h] = identityPhotoSlotAspects[slot];
  const match = (id?: number | null, requiresDimensions = false) => {
    if (id == null) return;
    const dimensions = photoMeta?.[id];
    if (!dimensions) return requiresDimensions ? undefined : id;
    return Math.abs(dimensions.w * h / (dimensions.h * w) - 1) <= .12 ? id : undefined;
  };
  if (Object.hasOwn(slots, slot)) return match(slots[slot]);
  const legacySlot = legacyIdentitySlots[slot];
  if (legacySlot) return match(slots[legacySlot], true);
  if (!isIdentityAvatarSlot(slot)) return;
  return match(block?.avatarId) ?? (block?.avatarId === null ? undefined : match(portraitId, true));
}

export function withoutTeacherIdentityPhoto(block: TeacherIdentityCard, slot: ActiveIdentityPhotoSlot): TeacherIdentityCard {
  return { ...block, stylePhotos: { ...block.stylePhotos, [slot]: null } };
}

export function collectMissingPhotoSlots(draft: PortableProfileDraft, blocksWithHints: readonly PortableProfileBlock[] = []): MissingProfilePhoto[] {
  const layout = withoutDuplicateTeacherAbout(withTeacherIdentity(normalizeTeacherProfileLayout(draft.profileLayout) ?? defaultTeacherProfileLayout()));
  const legacyPortrait = draft.images.find(image => image.kind === 'portrait')?.id;
  const hints = new Map(blocksWithHints.map(block => [teacherProfileBlockId(block), block]));
  const missing = new Map<string, MissingProfilePhoto>();
  const add = (block: TeacherProfileBlock, dimensions: readonly [number, number], slot?: MissingProfilePhoto['slot'], index = 0) => {
    const aspect = reducePortablePhotoAspect(dimensions);
    const blockId = teacherProfileBlockId(block);
    const ratioLabel = aspect.join(':');
    const hint = hints.get(blockId);
    missing.set(`${blockId}/${slot ?? ''}/${ratioLabel}/${index}`, { blockId, blockKind: block.kind,
      ...(hint?.photoHintZh && { hintZh: hint.photoHintZh }), ...(hint?.photoHintEn && { hintEn: hint.photoHintEn }),
      ...(slot && { slot }), aspect, ratioLabel, recommendedPx: [...tilePhotoDimensions(aspect)] });
  };
  for (const cols of [4, 2] as const) {
    const sizes = new Map(profileGrid(layout.blocks, cols).map(item => [item.id, tileSize(item)]));
    for (const block of layout.blocks) {
      const size = sizes.get(teacherProfileBlockId(block))!;
      if (block.kind === 'identity') {
        const spec = identityLayoutSpec(size, block);
        const slot = spec.photo.slot;
        const dimensions = identityPhotoAspect(size, block);
        const main = teacherIdentitySlotImageId(block, legacyPortrait, slot, layout.photoMeta);
        const hasIllustration = slot === 'square' && block.illustration && block.stylePhotos?.square === undefined;
        if (!main && !hasIllustration) add(block, dimensions, slot);
      } else if (isTeacherProfileCustomBlock(block) && block.kind !== 'section' && block.variant === 'cover'
        && (!block.illustration || block.coverImageId === null) && !draft.images.some(image => block.coverImageId === undefined ? teacherCardImageIds(block).includes(image.id) : block.coverImageId === image.id) && teacherWidgetSource(block.source ?? '')?.type !== 'image') {
        add(block, [size.w, size.h]);
      } else if (block.kind === 'card' && (!block.variant || block.variant === 'auto') && !block.illustration && !block.source
        && !draft.images.some(image => teacherCardImageIds(block).includes(image.id) || image.id === block.coverImageId)) {
        const hint = hints.get(teacherProfileBlockId(block));
        if (!block.mediaPosition && !hint?.photoHintZh && !hint?.photoHintEn) continue;
        const side = block.mediaPosition ? ['left', 'right'].includes(block.mediaPosition)
          : size.shape === 'landscape' || size.shape === 'strip';
        const share = Math.round((block.mediaRatio ?? (side ? .46 : .5)) * 100);
        add(block, [size.w * (side ? share : 100), size.h * (side ? 100 : share)]);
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
        ...(saved.coverImageId !== undefined && (saved.coverImageId === null || imageIds.has(saved.coverImageId)) && { coverImageId: saved.coverImageId }),
        ...(block.source === undefined && saved.source && imageEndpoint(saved.source) && { source: saved.source }),
        ...(block.href === undefined && saved.href && imageEndpoint(saved.href) && { href: saved.href }) };
    }) };
    teacherIdentityImageIds(teacherIdentityCard(layout)).forEach(id => imageIds.add(id));
    const meta = Object.entries(old?.photoMeta ?? {}).filter(([id]) => imageIds.has(Number(id)));
    if (meta.length) layout.photoMeta = Object.fromEntries(meta);
  }
  layout = withoutDuplicateTeacherAbout(layout);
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
  const profileErrors: string[] = [];
  checkProfile(Object.fromEntries(profileKeys.flatMap(key => {
    const value = draft[key as keyof PortableProfileInfo];
    return value === undefined ? [] : [[key, value]];
  })), profileErrors);
  if (profileErrors.length) throw new Error(profileErrors.join('\n'));
  const missingPhotos = collectMissingPhotoSlots(draft, document.layout.blocks);
  const warnings: string[] = [];
  if (preservePhotos && old?.blocks.some(block => isTeacherProfileCustomBlock(block) && teacherCardImageIds(block).length
    && !layout.blocks.some(next => next.kind === block.kind && teacherProfileBlockId(next) === teacherProfileBlockId(block)))) {
    warnings.push('Photos from replaced blocks remain in the photo library.');
  }
  return { draft, missingPhotos, warnings };
}

function designExample(): TeacherProfilePortableDocument {
  const rect = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });
  const blocks: PortableProfileBlock[] = [
    { kind: 'identity', photoPosition: 'end', grid: rect(0, 0, 2, 1.5), mobileGrid: rect(0, 0, 2, 1.5) },
    { kind: 'card', id: 'lesson', variant: 'cover', titleZh: '课堂片段', titleEn: 'In class', bodyZh: '', bodyEn: '',
      photoHintZh: '学生动手练习的课堂照片', photoHintEn: 'A photo of students practicing in class',
      grid: rect(2, 0, 2, 1.5), mobileGrid: rect(0, 1.5, 2, 1.5) },
    { kind: 'card', id: 'start', variant: 'heading', titleZh: '开始学习', titleEn: 'Start learning', bodyZh: '', bodyEn: '',
      grid: rect(0, 1.5, 4, .5), mobileGrid: rect(0, 3, 2, .5) },
    { kind: 'embed', id: 'course-list', source: 'cuberoot:courses', titleZh: '课程', titleEn: 'Courses', bodyZh: '', bodyEn: '',
      grid: rect(0, 2, 4, 1.5), mobileGrid: rect(0, 3.5, 2, 1.5) },
    { kind: 'card', id: 'practice', variant: 'auto', titleZh: '课前准备', titleEn: 'Before class',
      bodyZh: '带上常用的魔方和一份练习记录。', bodyEn: 'Bring your usual cube and your practice notes.',
      mediaPosition: 'top', mediaRatio: .5, verticalAlign: 'center',
      grid: rect(0, 3.5, 2, 1.5), mobileGrid: rect(0, 5, 2, 1.5) },
    { kind: 'card', id: 'approach', variant: 'editorial', titleZh: '练习方法', titleEn: 'How we practice',
      bodyZh: '每次练习记录一个容易卡住的步骤，下次先复盘。', bodyEn: 'Record one sticking point per session and start there next time.',
      grid: rect(2, 3.5, 2, 1.5), mobileGrid: rect(0, 6.5, 2, 1.5) },
    { kind: 'embed', id: 'location', source: '31.2304, 121.4737', titleZh: '上课地点', titleEn: 'Class location', bodyZh: '', bodyEn: '',
      grid: rect(0, 5, 2, 1.5), mobileGrid: rect(0, 8, 2, 1.5) },
    { kind: 'embed', id: 'notes', source: 'https://example.com/practice', titleZh: '练习资料', titleEn: 'Practice notes', bodyZh: '', bodyEn: '',
      grid: rect(2, 5, 2, .5), mobileGrid: rect(0, 9.5, 2, .5) },
    { kind: 'embed', id: 'wechat', source: 'wechat:example_teacher', titleZh: '微信', titleEn: 'WeChat', bodyZh: '', bodyEn: '',
      grid: rect(2, 5.5, 1, 1), mobileGrid: rect(0, 10, 1, 1) },
    { kind: 'embed', id: 'email', source: 'mailto:teacher@example.com', titleZh: '电子邮件', titleEn: 'Email', bodyZh: '', bodyEn: '',
      grid: rect(3, 5.5, 1, 1), mobileGrid: rect(1, 10, 1, 1) },
  ];
  return { schema: TEACHER_PROFILE_PORTABLE_SCHEMA, profile: { descriptionZh: '从第一次复原到稳定完成，按小步骤学习。', descriptionEn: 'Learn in small steps, from your first solve to consistent results.' },
    layout: { template: 'bento', displayMode: 'canvas', pageStyle: { surface: 'seamless' }, blocks } };
}

export function teacherProfileDesignSpec(lang: 'zh' | 'en') {
  const format = lang === 'zh'
    ? '返回符合 schema 的 JSON。新画布使用 identity、card（含 variant: "heading"）和 embed 三种原语。courses、teaching、scripts、contact、about、section 仅用于兼容旧文档。自定义块的 id 使用小写字母、数字和连字符，标题与正文均需提供中英文值（允许空字符串）。'
    : 'Return JSON matching the schema. Use the three canvas primitives for new designs: identity, card (including variant: "heading"), and embed. Legacy documents can still use courses, teaching, scripts, contact, about, and section. Use lowercase letters, digits, and hyphens for custom block IDs. Supply both languages for custom titles and bodies (empty strings are allowed).';
  const gridFormat = lang === 'zh'
    ? '桌面 4 列，移动 2 列，坐标从 0 开始，高度和行坐标以 0.5 为步长。未指定的 grid / mobileGrid 默认按 1 × 1 紧凑尺寸落位。标题卡和 section 最小宽 2，默认 2 × 0.5。cover 最小高 1，identity 最大 2 × 2。1 × 1 卡片不会自动撑高，长内容折叠到「查看完整内容」。设计整页时请按内容量显式指定桌面和移动尺寸。多门课程建议 w >= 2，桌面 2 格宽自动双列，3–4 格宽自动三列，课程流高度随内容变化。'
    : 'The desktop grid has 4 columns and the mobile grid has 2, with zero-based coordinates and half-row increments. Omitted grid / mobileGrid placements default to compact 1 × 1. Heading cards and section blocks are at least 2 columns wide and default to 2 × 0.5. A cover is at least 1 row high and identity is at most 2 × 2. Compact 1 × 1 cards keep their height and put overflow under View full content. Give desktop and mobile explicit footprints sized for each block. Use w >= 2 for multiple courses: on desktop, a 2-column footprint shows two courses per row, and a 3–4 column footprint shows three. The course feed fits its height to the content.';
  const sourceFormat = lang === 'zh'
    ? 'embed 的 source 支持 cuberoot:courses（全部已发布课程）、cuberoot:course/<slug-or-id>（单门课程）和 cuberoot:scripts（公开直播话术）。独立联系卡使用 wechat:<id>、qq:<number>、mailto:<email> 或 tel:<phone>。支持 B 站 BV 视频及 b23.tv、抖音、YouTube、Vimeo、Apple Music、SoundCloud、Spotify、带坐标的 OpenStreetMap / Google / Apple 地图链接和经纬度，以及 HTTPS 音视频、图片、外链和 GitHub 用户名。'
    : 'Embed sources include cuberoot:courses (all published courses), cuberoot:course/<slug-or-id> (one course), and cuberoot:scripts (public live scripts). Use wechat:<id>, qq:<number>, mailto:<email>, or tel:<phone> for standalone contact cards. Supported sources also include Bilibili BV videos and b23.tv, Douyin, YouTube, Vimeo, Apple Music, SoundCloud, Spotify, coordinate-bearing OpenStreetMap / Google / Apple Maps links and coordinate pairs, HTTPS media and links, and GitHub usernames.';
  const styleFormat = lang === 'zh'
    ? '画布编辑使用 template: "bento"，页面样式仅保留 pageStyle.surface（"cards" 或 "seamless"）。网页画布会将 editorial / magazine / portfolio 模板归一化为 bento，并清除 preset / density / radius / accent 页面样式。illustration 只用于演示模板，真实主页省略该字段。替换示例内容时清除它，待补图用 photoHintZh / photoHintEn 描述。'
    : 'Canvas editing uses template: "bento" and pageStyle.surface ("cards" or "seamless"). The web canvas normalizes editorial / magazine / portfolio templates to bento and clears page-level preset / density / radius / accent. Illustrations belong to demo templates. Omit illustration from real profiles and clear it when replacing sample content. Describe photos to supply with photoHintZh / photoHintEn.';
  const slotFormat = lang === 'zh'
    ? '插槽字段均可省略。标准图文可用 mediaPosition 排列图片，mediaRatio 设为 0.25 至 0.75。封面、引言和标准图文可用 align 与 verticalAlign 定位文字。标准名片使用 photoPosition 翻转同一裁剪槽，封面名片可设文字落点。'
    : 'Slot fields are optional. Standard photo-and-text cards support mediaPosition and mediaRatio from 0.25 to 0.75. Use align and verticalAlign for text on standard cards, quotes, and covers. Profile photoPosition flips an existing crop on the same axis. Profile covers support text alignment.';
  return {
    schema: TEACHER_PROFILE_PORTABLE_SCHEMA, format: [format, gridFormat, sourceFormat, styleFormat, slotFormat].join('\n\n'), maxBlocks: TEACHER_PROFILE_BLOCK_LIMIT, identityAdditional: true,
    profile: { textLimits, contacts: TEACHER_PROFILE_CONTACT_KEYS, urlContacts: TEACHER_PROFILE_URL_CONTACT_KEYS,
      teachingModes: ['online', 'in_person', 'both'], specialtiesLimit: 8 },
    builtins: TEACHER_PROFILE_CANVAS_BUILTINS, primitives: ['identity', 'card', 'embed'],
    legacyBlocks: [...TEACHER_PROFILE_BUILTINS.filter(kind => kind !== 'identity'), 'section'],
    templates: TEACHER_PROFILE_TEMPLATES,
    illustrations: { card: TEACHER_CARD_ILLUSTRATIONS, identity: ['identity'], demoOnly: true },
    pageStyles: TEACHER_PAGE_STYLES, cardVariants: TEACHER_CARD_VARIANTS, cardTones: TEACHER_CARD_TONES,
    sectionTones: TEACHER_SURFACE_TONES, icons: TEACHER_CARD_ICON_KEYS, identityPresets: TEACHER_IDENTITY_PRESETS, identityVariants: TEACHER_IDENTITY_VARIANTS,
    cardSlots: { mediaPosition: TEACHER_MEDIA_POSITIONS, mediaRatio: { min: .25, max: .75 },
      align: TEACHER_VERTICAL_ALIGNS, verticalAlign: TEACHER_VERTICAL_ALIGNS },
    identitySlots: { photoPosition: TEACHER_IDENTITY_PHOTO_POSITIONS, align: TEACHER_VERTICAL_ALIGNS, verticalAlign: TEACHER_VERTICAL_ALIGNS },
    identityPhotoSlots: TEACHER_IDENTITY_ACTIVE_PHOTO_SLOTS,
    identityPhotos: TEACHER_IDENTITY_ACTIVE_PHOTO_SLOTS.map(slot => ({ slot, aspect: identityPhotoSlotAspects[slot].join(':') })),
    identityGrid: { maxWidth: 2, maxHeight: 2, footprints: recommendedSizes({ kind: 'identity' }, 2) },
    embedPhotoLimit: TEACHER_EMBED_PHOTO_LIMIT,
    grid: { desktopColumns: 4, mobileColumns: 2, heightStep: .5, minHeight: .5, maxHeight: 4,
      defaultSize: { w: 1, h: 1 }, headingDefaultSize: { w: 2, h: .5 },
      blockSizeLimits: { heading: { minW: 2, maxH: 1 }, cover: { minH: 1 }, identity: { maxW: 2, maxH: 2 } } },
    sources: Object.fromEntries([
      'cuberoot:courses', 'cuberoot:course/first-solve', 'cuberoot:scripts',
      'wechat:example_teacher', 'qq:123456789', 'mailto:teacher@example.com', 'tel:+12025550123',
      'https://www.bilibili.com/video/BV1xx411c7mD', 'https://b23.tv/example', 'https://www.douyin.com/video/123456789',
      'https://youtu.be/M7lc1UVf-VE', 'https://vimeo.com/123456789',
      'https://music.apple.com/us/album/example/123456789', 'https://soundcloud.com/example/lesson',
      'https://open.spotify.com/track/123456789',
      '31.2304, 121.4737', 'https://www.openstreetmap.org/#map=15/31.2304/121.4737',
      'https://www.google.com/maps/@31.2304,121.4737,15z', 'https://maps.apple.com/?ll=31.2304,121.4737',
      'octocat', 'https://example.com/lesson.mp4', 'https://example.com/lesson.mp3', 'https://example.com/lesson.webp', 'https://example.com/',
    ].map(source => [source, teacherWidgetSource(source)?.type])),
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
      '1. 先调用 get_profile 读取 portableDocument、真实已发布课程 courses、公开话术 scripts 和照片 images。给 card / embed 绑定图片时使用 inLibrary: true 的照片。再调用 get_design_spec（lang: "zh"）读取设计规范。',
      '2. 根据我接下来发给你的自我介绍，设计一套清爽、视觉平衡、中英文内容齐全的主页。如果资料不足，先问我 2–3 个关键问题。使用 identity、card、embed 和显式桌面及移动网格尺寸。按实际资源替换示例内容，并清除 illustration。仅在需要无边框时设置 pageStyle: { surface: "seamless" }。为待补照片填写中英文 photoHint。',
      '3. 调用 apply_profile_document，传入完整 document，并设置 dryRun: true、preservePhotos: true。修正校验错误后，用同一份通过校验的 document 正式写入（dryRun: false、preservePhotos: true）。保持主页原有公开状态。',
      '4. 完成后调用 list_missing_photos，简明列出需要我回网页补传的照片、对应组件和裁剪比例。',
    ],
    en: [
      'Help me design my instructor homepage using the connected CubeRoot MCP server.',
      '1. Call get_profile first for the portableDocument, published courses, public scripts, and images. Bind card or embed images only when inLibrary is true. Then call get_design_spec (lang: "en") for the design rules.',
      '2. Use the introduction I send next to design a clean, balanced homepage with complete Chinese and English copy. If you need more details, ask me 2–3 key questions first. Use identity, card, and embed with explicit desktop and mobile placements. Replace sample content with real resources and clear illustration. Set pageStyle: { surface: "seamless" } only for a borderless design. Add bilingual photoHint fields for photos I need to supply.',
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
