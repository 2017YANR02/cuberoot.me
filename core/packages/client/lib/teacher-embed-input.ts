import { teacherWidgetSource, type TeacherProfileCustomBlock } from '@cuberoot/shared/platform';
import type { BrandIconName } from '@app-foundation/icons';

type TeacherWidgetSource = NonNullable<ReturnType<typeof teacherWidgetSource>>;

export type TeacherEmbedMode = 'video' | 'music' | 'map' | 'web' | 'github';
export type TeacherEmbedDraft = {
  source: string; mode?: TeacherEmbedMode; input: string; mapLink: string; replacing: boolean; mapLinkOpen?: boolean;
};
export type EmbedInput = { value: string; source: TeacherWidgetSource; title?: string };

export function parseTeacherEmbedInput(input: string, mode?: TeacherEmbedMode): EmbedInput | null {
  const text = input.trim();
  if (!text) return null;
  const link = /https?:\/\/[^\s<>"'，。；！、「」【】《》]+/i.exec(text);
  if (!link && (mode === 'github' || text.startsWith('@'))) {
    const source = teacherWidgetSource(text);
    if (source?.type === 'github') return { value: source.href, source };
  }
  if (!link) {
    const source = teacherWidgetSource(text);
    if (source?.type === 'map') return { value: source.coordinates.join(', '), source };
    // Bare domains are welcome. Ordinary words, email and unsupported schemes are not.
    if (!/^(?:[\p{L}\d-]+\.)+[\p{L}]{2,}(?:[/?#][^\s]*)?$/u.test(text)) return null;
  }
  const token = link ? link[0].replace(/[.,;!?，。；！)]+$/, '') : text;
  const value = link ? token.replace(/^http:/i, 'https:') : `https://${token}`;
  const source = teacherWidgetSource(value);
  if (!source) return null;
  const prefix = link && text.slice(0, link.index).trim();
  const title = prefix && prefix.split(/\r?\n/).reverse().find(line => line.trim())?.trim()
    .replace(/^[【「『《“"]+|[】」』》”":：]+$/g, '').trim();
  return { value: source.type === 'github' ? source.href : value, source, title: title || undefined };
}

export function teacherEmbedSize(source: TeacherWidgetSource, hasTitle = false) {
  const { type } = source;
  const h = type === 'map' ? 2 : type === 'audio' || type === 'link' && !hasTitle ? .5
    : type === 'video' || type === 'image' || type === 'github' || type === 'embed' && source.media === 'video' ? 1.5 : 1;
  return { w: 2, h };
}

export function teacherEmbedMode(source: TeacherWidgetSource): TeacherEmbedMode {
  if (source.type === 'map' || source.type === 'github') return source.type;
  if (source.type === 'audio' || source.media === 'audio') return 'music';
  if (source.type === 'video' || source.media === 'video') return 'video';
  return 'web';
}

export function teacherEmbedPrefill(source: TeacherWidgetSource, saved: string, title: string) {
  const mode = teacherEmbedMode(source);
  if (source.type === 'github') {
    return { mode, input: new URL(source.href).pathname.replace(/^\/+|\/+$/g, ''), mapLink: '', mapLinkOpen: false };
  }
  if (source.type === 'map') {
    const label = title.trim();
    const coordinates = /^-?\d+(?:\.\d+)?(?:\s*[,，]\s*|\s+)-?\d+(?:\.\d+)?$/;
    const input = coordinates.test(label) ? '' : label;
    return { mode, input, mapLink: saved, mapLinkOpen: !input };
  }
  return { mode, input: saved, mapLink: '', mapLinkOpen: false };
}

const brands: Record<string, BrandIconName> = {
  'bilibili.com': 'bilibili', 'm.bilibili.com': 'bilibili', 'b23.tv': 'bilibili',
  'douyin.com': 'douyin', 'm.iesdouyin.com': 'douyin', 'v.douyin.com': 'douyin',
  'youtube.com': 'youtube', 'youtu.be': 'youtube', 'youtube-nocookie.com': 'youtube',
  'xiaohongshu.com': 'xiaohongshu', 'xhslink.com': 'xiaohongshu',
  'kuaishou.com': 'kuaishou', 'v.kuaishou.com': 'kuaishou',
};

export function teacherEmbedPlatform(source: TeacherWidgetSource) {
  const host = new URL(source.href).hostname.replace(/^www\./, '');
  const brand = Object.hasOwn(brands, host) ? brands[host] : undefined;
  const name = brand === 'bilibili' ? { zh: 'B站', en: 'Bilibili' }
    : brand === 'douyin' ? { zh: '抖音', en: 'Douyin' }
    : brand === 'youtube' ? { zh: 'YouTube', en: 'YouTube' }
    : brand === 'xiaohongshu' ? { zh: '小红书', en: 'Xiaohongshu' }
    : brand === 'kuaishou' ? { zh: '快手', en: 'Kuaishou' } : undefined;
  const audio = host === 'open.spotify.com' ? 'Spotify' : host.endsWith('.music.apple.com') || host === 'music.apple.com' ? 'Apple Music'
    : host === 'soundcloud.com' ? 'SoundCloud' : undefined;
  const video = host === 'vimeo.com' || host === 'player.vimeo.com' ? 'Vimeo' : undefined;
  const label = audio ?? video;
  return { host, brand, name: name ?? (label && { zh: label, en: label }) ?? undefined };
}

export type EmbedTitleKey = 'titleZh' | 'titleEn';
export type EmbedAutomaticTitles = Partial<Record<EmbedTitleKey, string>>;

export function replaceTeacherEmbedSource<Block extends TeacherProfileCustomBlock>(
  block: Block, source: string, titleKey: EmbedTitleKey, suggestedTitle: string | undefined, automatic: EmbedAutomaticTitles,
) {
  const next = { ...block, source };
  const titles = { ...automatic };
  if (source !== block.source) {
    for (const key of ['titleZh', 'titleEn'] as const) {
      if (titles[key] && titles[key] === next[key]) next[key] = '';
      delete titles[key];
    }
  }
  const title = suggestedTitle?.trim().slice(0, 120);
  if (title && !next[titleKey].trim()) {
    next[titleKey] = title;
    titles[titleKey] = title;
  }
  return { block: next, titles };
}

export function teacherEmbedReplacementSize(before: TeacherProfileCustomBlock, after: TeacherProfileCustomBlock, sizeLocked: boolean) {
  if (sizeLocked || before.source === after.source) return undefined;
  const next = teacherWidgetSource(after.source ?? '');
  if (!next) return undefined;
  const size = teacherEmbedSize(next, Boolean(after.titleZh.trim() || after.titleEn.trim()));
  const previous = teacherWidgetSource(before.source ?? '');
  if (!previous) return size;
  const previousSize = teacherEmbedSize(previous, Boolean(before.titleZh.trim() || before.titleEn.trim()));
  const category = (source: TeacherWidgetSource) => source.type === 'image' ? 'image' : teacherEmbedMode(source);
  return category(previous) === category(next) && previousSize.h === size.h ? undefined : size;
}

export function isPlainTeacherEditorEnter(event: {
  key: string; metaKey: boolean; ctrlKey: boolean; keyCode: number; nativeEvent: { isComposing: boolean };
}) {
  return event.key === 'Enter' && !event.metaKey && !event.ctrlKey && !event.nativeEvent.isComposing && event.keyCode !== 229;
}
