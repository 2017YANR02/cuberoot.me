import { teacherWidgetSource, type TeacherContactChannel, type TeacherProfileCustomBlock } from '@cuberoot/shared/platform';
import type { BrandIconName } from '@app-foundation/icons';

type TeacherWidgetSource = NonNullable<ReturnType<typeof teacherWidgetSource>>;

export type TeacherEmbedMode = 'video' | 'music' | 'map' | 'web' | 'github' | 'contact' | 'cuberoot';
export type TeacherEmbedDraft = {
  source: string; mode?: TeacherEmbedMode; input: string; mapLink: string; replacing: boolean; mapLinkOpen?: boolean; channel?: TeacherContactChannel;
};
export type EmbedInput = { value: string; source: TeacherWidgetSource; title?: string };

export function parseTeacherEmbedInput(input: string, mode?: TeacherEmbedMode, channel?: TeacherContactChannel): EmbedInput | null {
  const text = input.trim();
  if (!text) return null;
  const direct = teacherWidgetSource(text);
  const link = /https?:\/\/[^\s<>"'，。；！、「」【】《》]+/i.exec(text);
  if (mode === 'contact' && channel === 'qq' && /^\d+$/.test(text)) {
    const qq = teacherWidgetSource(`qq:${text}`);
    return qq?.type === 'contact' ? { value: qq.src, source: qq } : null;
  }
  if (mode === 'contact' && channel && !link && direct?.type !== 'contact' && direct?.type !== 'cuberoot') {
    const contact = teacherWidgetSource(`${channel}:${text}`);
    return contact?.type === 'contact' ? { value: contact.src, source: contact } : null;
  }
  if (direct?.type === 'contact' || direct?.type === 'cuberoot') return { value: direct.src, source: direct };
  if (!link && (mode === 'contact' || mode === 'cuberoot')) return null;
  if (!link && (mode === 'github' || text.startsWith('@'))) {
    if (direct?.type === 'github') return { value: direct.href, source: direct };
  }
  if (!link) {
    if (direct?.type === 'map') return { value: direct.coordinates.join(', '), source: direct };
    // Bare domains are welcome. Ignore ordinary words and unsupported schemes.
    if (!/^(?:[\p{L}\d-]+\.)+[\p{L}]{2,}(?:[/?#][^\s]*)?$/u.test(text)) return null;
  }
  const token = link ? link[0].replace(/[.,;!?，。；！)]+$/, '') : text;
  const value = link ? token.replace(/^http:/i, 'https:') : `https://${token}`;
  const source = teacherWidgetSource(value);
  if (!source) return null;
  const prefix = link && text.slice(0, link.index).trim();
  const title = prefix && prefix.split(/\r?\n/).reverse().find(line => line.trim())?.trim()
    .replace(/^[【「『《“"]+|[】」』》”":：]+$/g, '').trim();
  return { value: source.type === 'cuberoot' ? source.src : source.type === 'github' ? source.href : value, source, title: title || undefined };
}

export function teacherEmbedMode(source: TeacherWidgetSource): TeacherEmbedMode {
  if (source.type === 'map' || source.type === 'github' || source.type === 'contact' || source.type === 'cuberoot') return source.type;
  if (source.type === 'audio' || source.media === 'audio') return 'music';
  if (source.type === 'video' || source.media === 'video') return 'video';
  return 'web';
}

export function teacherEmbedPrefill(source: TeacherWidgetSource, saved: string, title: string) {
  const mode = teacherEmbedMode(source);
  if (source.type === 'contact') return { mode, channel: source.channel, input: source.value, mapLink: '', mapLinkOpen: false };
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
  'bilibili.com': 'bilibili', 'space.bilibili.com': 'bilibili', 'm.bilibili.com': 'bilibili', 'b23.tv': 'bilibili',
  'douyin.com': 'douyin', 'channels.weixin.qq.com': 'wechat', 'weixin.qq.com': 'wechat', 'm.iesdouyin.com': 'douyin', 'v.douyin.com': 'douyin',
  'youtube.com': 'youtube', 'youtu.be': 'youtube', 'youtube-nocookie.com': 'youtube',
  'xiaohongshu.com': 'xiaohongshu', 'xhslink.com': 'xiaohongshu',
  'kuaishou.com': 'kuaishou', 'v.kuaishou.com': 'kuaishou',
};

export const teacherContactLabels = {
  wechat: { zh: '微信', en: 'WeChat' },
  qq: { zh: 'QQ', en: 'QQ' },
  mailto: { zh: '邮箱', en: 'Email' },
  tel: { zh: '手机', en: 'Phone' },
};

export function teacherEmbedPlatform(source: TeacherWidgetSource) {
  if (source.type === 'contact') return {
    host: source.value, name: teacherContactLabels[source.channel],
    brand: source.channel === 'wechat' || source.channel === 'qq' ? source.channel : undefined,
  };
  const host = new URL(source.href).hostname.replace(/^www\./, '');
  const brand = Object.hasOwn(brands, host) ? brands[host] : undefined;
  const name = brand === 'wechat' ? { zh: '微信视频号', en: 'WeChat Channels' }
    : host === 'github.com' ? { zh: 'GitHub', en: 'GitHub' }
    : brand === 'bilibili' ? { zh: 'B站', en: 'Bilibili' }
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

export function isPlainTeacherEditorEnter(event: {
  key: string; metaKey: boolean; ctrlKey: boolean; keyCode: number; nativeEvent: { isComposing: boolean };
}) {
  return event.key === 'Enter' && !event.metaKey && !event.ctrlKey && !event.nativeEvent.isComposing && event.keyCode !== 229;
}
