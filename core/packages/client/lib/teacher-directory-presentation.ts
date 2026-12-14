import { TEACHER_PROFILE_CANVAS_BUILTINS, isTeacherProfileLink, isTeacherProfileCustomBlock, normalizeTeacherProfileLayout, defaultTeacherProfileLayout, type TeacherProfileLayout } from '@cuberoot/shared/platform';
import { tr, type Lang } from '@/i18n/tr';
import { ALL_EVENT_IDS } from '@/lib/event-constants';
import { COURSE_LEVELS } from '@/lib/platform-course-catalog';
import { platformDisplayText } from '@/lib/platform-types';
import { eventDisplayName, eventProseName } from '@/lib/wca-events';
import type {
  DirectoryContactKey,
  DirectoryEntryKind,
  DirectoryTeachingMode,
  TeacherDirectoryDraft,
  TeacherDirectoryEntry,
} from '@/lib/teacher-directory-api';

export const DIRECTORY_KINDS = ['all', 'teacher', 'organization'] as const;
export const URL_CONTACT_KEYS = new Set<DirectoryContactKey>([
  'youtube', 'bilibili', 'douyin', 'kuaishou', 'xiaohongshu', 'facebook',
]);
export const CONTACT_FIELDS: { key: DirectoryContactKey; label: { zh: string; en: string } }[] = [
  { key: 'wechat', label: { zh: '微信', en: 'WeChat' } },
  { key: 'qq', label: { zh: 'QQ', en: 'QQ' } },
  { key: 'email', label: { zh: '邮箱', en: 'Email' } },
  { key: 'phone', label: { zh: '手机号', en: 'Phone' } },
  { key: 'youtube', label: { zh: 'YouTube', en: 'YouTube' } },
  { key: 'bilibili', label: { zh: 'B站主页', en: 'Bilibili' } },
  { key: 'douyin', label: { zh: '抖音主页', en: 'Douyin' } },
  { key: 'kuaishou', label: { zh: '快手主页', en: 'Kuaishou' } },
  { key: 'xiaohongshu', label: { zh: '小红书主页', en: 'Xiaohongshu' } },
  { key: 'wechatChannels', label: { zh: '视频号', en: 'WeChat Channels' } },
  { key: 'facebook', label: { zh: 'Facebook', en: 'Facebook' } },
  { key: 'other', label: { zh: '其他联系方式', en: 'Other contact' } },
];

const directContactKeys = new Set<DirectoryContactKey>(['wechat', 'qq', 'email', 'phone']);
const projectTags = new Map(ALL_EVENT_IDS.flatMap(id => [
  eventDisplayName(id, true), eventDisplayName(id, false), eventProseName(id, false),
].map(tag => [tag.toLowerCase(), id] as const)));
const levelTags = new Set(Object.values(COURSE_LEVELS).flatMap(({ zh, en }) => [zh, en.toLowerCase()]));

export function directoryTagEvent(tag: string, exact = false) {
  const value = tag.toLowerCase();
  if (exact) return projectTags.get(value);
  return projectTags.get(value)
    ?? projectTags.get(value.replace(/^(?:beginner\s+)|(?:入门$|\s+basics$)/u, ''));
}

export function sortDirectoryTags(tags: string[]) {
  const order = (tag: string) => directoryTagEvent(tag) ? 0 : levelTags.has(tag.toLowerCase()) ? 2 : 1;
  return [...new Set(tags.map(platformDisplayText).filter(Boolean))].sort((a, b) => order(a) - order(b));
}

// Some older preview records appended the teaching method to the name.
export function catalogInstructorName(name: string, specialties: readonly string[] = []) {
  const parts = name.trim().split(' \u00b7 '); /* allow-middot: 兼容旧版已存数据的匹配值 */
  if (parts.length === 2) {
    const [person, suffix] = parts;
    if (/^(?:测试讲师|Demo Instructor) \d+$/u.test(person) || specialties.includes(suffix)) return platformDisplayText(person);
  }
  return platformDisplayText(name.trim());
}

export function directoryProfileNames(entry: TeacherDirectoryEntry) {
  const tags = [...entry.specialtiesZh, ...entry.specialtiesEn];
  return {
    zh: catalogInstructorName(entry.nameZh || entry.nameEn, tags),
    en: catalogInstructorName(entry.nameEn || entry.nameZh, tags),
  };
}

export function directoryContactGroups(contacts: TeacherDirectoryEntry['contacts']) {
  const items = CONTACT_FIELDS.flatMap(field => {
    const value = contacts[field.key]?.trim();
    if (!value || field.key === 'other' || (URL_CONTACT_KEYS.has(field.key) && !isDirectoryHttpUrl(value))) return [];
    return [{ ...field, value, href: directoryContactHref(field.key, value) }];
  });
  return {
    direct: items.filter(item => directContactKeys.has(item.key)),
    social: items.filter(item => !directContactKeys.has(item.key)),
    note: contacts.other?.trim(),
  };
}

export function splitDirectoryBio(description: string) {
  const [lead = '', ...paragraphs] = description.trim().split(/\r?\n[ \t]*\r?\n+/).map(text => text.trim()).filter(Boolean);
  if (lead.length <= 260) return { lead, body: paragraphs.join('\n\n') };
  const firstSentence = lead.match(/^.+?(?:[。！？]|[.!?](?=\s|$))/su)?.[0];
  return firstSentence && firstSentence.length < lead.length
    ? { lead: firstSentence, body: [lead.slice(firstSentence.length).trim(), ...paragraphs].join('\n\n') }
    : { lead: '', body: [lead, ...paragraphs].join('\n\n') };
}

export const EMPTY_DIRECTORY_DRAFT: TeacherDirectoryDraft = {
  kind: 'teacher', nameZh: '', nameEn: '', locationZh: '', locationEn: '',
  specialtiesZh: [], specialtiesEn: [], teachingMode: 'both',
  descriptionZh: '', descriptionEn: '', contacts: {}, website: '', wcaId: '',
  isCurated: false, isVisible: true, images: [],
};

export function localDirectoryText(zh: string, en: string, lang?: Lang): string {
  return platformDisplayText(tr({ zh: zh || en, en: en || zh }, lang));
}

export function localDirectoryTags(zh: string[], en: string[], lang?: Lang): string[] {
  return tr({ zh: zh.length ? zh : en, en: en.length ? en : zh }, lang);
}

export function directoryEntryToDraft(entry: TeacherDirectoryEntry): TeacherDirectoryDraft {
  // Older local fixtures stored example copy in visible profiles. Keep it out of the edit draft.
  const localFixture = entry.kind === 'teacher' && process.env.NODE_ENV === 'development'
    && process.env.NEXT_PUBLIC_CUBEROOT_LOCAL_DB === '1';
  const sampleZh = entry.descriptionZh === '用于本地讲师主页和课程联调。'
    || entry.descriptionZh === '用于本地讲师主页和课程联调。\n\n这是原有的第二段，不应被第一行覆盖。';
  const sampleEn = entry.descriptionEn === 'Example profile for local course and instructor development.';
  return {
    kind: entry.kind, nameZh: entry.nameZh, nameEn: entry.nameEn,
    locationZh: entry.locationZh, locationEn: entry.locationEn,
    specialtiesZh: entry.specialtiesZh, specialtiesEn: entry.specialtiesEn,
    teachingMode: entry.teachingMode, descriptionZh: localFixture && sampleZh ? '' : entry.descriptionZh,
    descriptionEn: localFixture && sampleEn ? '' : entry.descriptionEn, contacts: { ...entry.contacts }, website: entry.website,
    wcaId: entry.wcaId, isCurated: entry.isCurated, isVisible: entry.isVisible,
    images: entry.images.map((image) => ({ ...image })),
    profileLayout: entry.profileLayout,
  };
}

export function splitDirectoryTags(value: string): string[] {
  return value.split(/[,，\n]/).map((tag) => tag.trim()).filter(Boolean).slice(0, 8);
}

type SpecialtyDraft = Record<Lang, string>;

function specialtyMatch(tag: string, lang: Lang) {
  const text = tag.normalize('NFC').toLowerCase();
  const event = projectTags.get(text);
  if (event) return { key: `event:${event}`, label: eventDisplayName(event, lang === 'zh') };
  const level = Object.values(COURSE_LEVELS).find(item => item.zh === text || item.en.toLowerCase() === text);
  if (level) return { key: `level:${level.en}`, label: level[lang] };
  return { key: `custom:${text}`, label: tag };
}

export function syncDirectorySpecialties(draft: SpecialtyDraft, lang: Lang, value: string): SpecialtyDraft {
  const other = lang === 'zh' ? 'en' : 'zh';
  const previous = new Set(splitDirectoryTags(draft[lang]).map(tag => specialtyMatch(tag, other).key));
  const next = splitDirectoryTags(value).map(tag => specialtyMatch(tag, other));
  const nextKeys = new Set(next.map(tag => tag.key));
  const existing = splitDirectoryTags(draft[other]);
  const mirrored = existing.filter(tag => {
    const { key } = specialtyMatch(tag, other);
    return !previous.has(key) || nextKeys.has(key);
  });
  const mirroredKeys = new Set(mirrored.map(tag => specialtyMatch(tag, other).key));
  for (const { key, label } of next) {
    if (previous.has(key) || mirroredKeys.has(key) || mirrored.length >= 8) continue;
    mirrored.push(label);
    mirroredKeys.add(key);
  }
  const otherValue = mirrored.join(', ');
  return { ...draft, [lang]: value, [other]: otherValue === existing.join(', ') ? draft[other] : otherValue };
}

export function directorySpecialtyDraft(zh: readonly string[], en: readonly string[]): SpecialtyDraft {
  const draft = { zh: zh.join(', '), en: en.join(', ') };
  if (zh.length && !en.length) return syncDirectorySpecialties({ zh: '', en: '' }, 'zh', draft.zh);
  if (en.length && !zh.length) return syncDirectorySpecialties({ zh: '', en: '' }, 'en', draft.en);
  return draft;
}

export function directoryWebsiteLabel(value: string): string {
  try { return new URL(value).hostname.replace(/^www\./, ''); } catch { return value; }
}

export function directoryContactHref(key: DirectoryContactKey, value: string): string | undefined {
  if (URL_CONTACT_KEYS.has(key) || key === 'wechatChannels') return isDirectoryHttpUrl(value) ? value : undefined;
  if (key === 'email') return `mailto:${value}`;
  if (key === 'phone') return `tel:${value.replace(/[^\d+*#]/g, '')}`;
  return undefined;
}

export function isDirectoryHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value) && isTeacherProfileLink(value);
}

export function directoryModeLabel(mode: DirectoryTeachingMode, lang?: Lang): string {
  if (mode === 'online') return tr({ zh: '线上教学', en: 'Online' }, lang);
  if (mode === 'in_person') return tr({ zh: '线下教学', en: 'In person' }, lang);
  return tr({ zh: '线上及线下', en: 'Online and in person' }, lang);
}

export function directoryKindLabel(kind: DirectoryEntryKind, lang?: Lang): string {
  return kind === 'teacher' ? tr({ zh: '魔方老师', en: 'Teacher' }, lang) : tr({ zh: '培训机构', en: 'School' }, lang);
}

export const teacherCardLinkHint = {
  zh: '请输入 https://、http:// 或站内路径 /…，也可直接填域名，如 cuberoot.me。',
  en: 'Enter an https:// or http:// URL, an internal path /…, or a domain such as cuberoot.me.',
};

export function normalizeTeacherCardLink(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.length > 2000) return;
  if (/^(?:https?:\/\/|\/)/i.test(trimmed) && isTeacherProfileLink(trimmed)) return trimmed;
  if (!/^[^\s/:?#]+\.[^\s/:?#.]+(?::\d+)?(?:[/?#]|$)/u.test(trimmed)) return;
  const url = `https://${trimmed}`;
  if (url.length <= 2000 && isTeacherProfileLink(url)) return url;
}

export function normalizeTeacherCardLinks(layout: TeacherProfileLayout): TeacherProfileLayout {
  const blocks = layout.blocks.map(block => {
    if (!isTeacherProfileCustomBlock(block) || block.href === undefined) return block;
    const href = normalizeTeacherCardLink(block.href);
    return href === undefined || href === block.href ? block : { ...block, href: href || undefined };
  });
  return blocks.every((block, index) => block === layout.blocks[index]) ? layout : { ...layout, blocks };
}

export function teacherProfileLayoutForRender(layout: TeacherProfileLayout | null | undefined, preview: boolean, kind: DirectoryEntryKind = 'teacher'): TeacherProfileLayout {
  const rendered = normalizeTeacherProfileLayout(layout) ?? (preview ? layout : undefined);
  if (rendered) return rendered;
  if (kind === 'organization' || layout == null && !preview) return {
    template: 'editorial', blocks: [{ kind: 'about' }, ...TEACHER_PROFILE_CANVAS_BUILTINS.map(kind => ({ kind }))],
  };
  return defaultTeacherProfileLayout();
}

export function directoryContactError(key: DirectoryContactKey | 'website', value: string) {
  const text = value.trim();
  if (!text) return;
  if ((key === 'website' || URL_CONTACT_KEYS.has(key)) && !isDirectoryHttpUrl(text)) {
    return { zh: '请输入以 https:// 或 http:// 开头的主页链接。', en: 'Enter a profile URL beginning with https:// or http://.' };
  }
  if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
    return { zh: '邮箱格式不正确。', en: 'The email address is invalid.' };
  }
}
