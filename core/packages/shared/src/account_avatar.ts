import galleryPresets, { galleryAvatarImages, galleryPresetIds } from './account_avatar_gallery.generated';
export const AVATAR_SOURCES = ['auto', 'clawd', 'upload'] as const;
export type AvatarSource = (typeof AVATAR_SOURCES)[number];

export const CLAWD_AVATAR_PRESETS = [
  { id: 'idle', file: 'clawd-idle-look.svg', zh: '待机', en: 'Idle' },
  { id: 'bubble', file: 'clawd-idle-bubble.svg', zh: '冒泡', en: 'Thought Bubble' },
  { id: 'thinking', file: 'clawd-working-thinking.svg', zh: '思考', en: 'Thinking' },
  { id: 'typing', file: 'clawd-working-typing.svg', zh: '打字', en: 'Typing' },
  { id: 'building', file: 'clawd-working-building.svg', zh: '搭建', en: 'Building' },
  { id: 'headphones', file: 'clawd-headphones-groove.svg', zh: '戴耳机', en: 'Groove' },
  { id: 'juggling', file: 'clawd-working-juggling.svg', zh: '抛接', en: 'Juggling' },
  { id: 'sweeping', file: 'clawd-working-sweeping.svg', zh: '打扫', en: 'Sweeping' },
  { id: 'carrying', file: 'clawd-working-carrying.svg', zh: '搬运', en: 'Carrying' },
  { id: 'debugger', file: 'clawd-working-debugger.svg', zh: '调试', en: 'Debugger' },
  { id: 'wizard', file: 'clawd-working-wizard.svg', zh: '施法', en: 'Wizard' },
  { id: 'ultrathink', file: 'clawd-working-ultrathink.svg', zh: '深度思考', en: 'Ultrathink' },
  { id: 'boss', file: 'clawd-working-typing-boss.svg', zh: '老板模式', en: 'Boss' },
  { id: 'happy', file: 'clawd-happy.svg', zh: '开心', en: 'Happy' },
  { id: 'error', file: 'clawd-error.svg', zh: '出错', en: 'Error' },
  { id: 'notification', file: 'clawd-notification.svg', zh: '提醒', en: 'Notification' },
  { id: 'reading', file: 'clawd-idle-reading.svg', zh: '阅读', en: 'Reading' },
  { id: 'yawn', file: 'clawd-idle-yawn.svg', zh: '打哈欠', en: 'Yawn' },
  { id: 'doze', file: 'clawd-idle-doze.svg', zh: '打盹', en: 'Doze' },
  { id: 'sleeping', file: 'clawd-sleeping.svg', zh: '睡觉', en: 'Sleeping' },
  { id: 'wake', file: 'clawd-wake.svg', zh: '醒来', en: 'Waking' },
] as const;

// 'clawd' remains the stored preset-source value for backwards-compatible sessions.
// Session validation only needs IDs; let bundles omit the full display gallery.
export const ACCOUNT_AVATAR_PRESETS = /* @__PURE__ */ (() => [
  ...CLAWD_AVATAR_PRESETS.map(p => ({ ...p, petId: 'clawd', src: '/deskpet/' + p.file, sourceSrc: '/deskpet/' + p.file })),
  ...galleryPresets,
])();
export type ClawdAvatarPresetId = string;
export function getAccountAvatarPreset(id: string | null | undefined) {
  if (!id) return;
  const active = ACCOUNT_AVATAR_PRESETS.find(p => p.id === id);
  if (active) return active;
  // Retired Clawd animations can still be displayed by their saved preset ID.
  const archived = galleryAvatarImages[galleryPresetIds.indexOf(id)];
  if (archived?.[1]) {
    const [src] = archived;
    return { id, petId: 'clawd', src, sourceSrc: src, zh: '螃蟹', en: 'Clawd' };
  }
}
export const DEFAULT_CLAWD_AVATAR_PRESET: ClawdAvatarPresetId = 'idle';

const AVATAR_SOURCE_SET = new Set<string>(AVATAR_SOURCES);
const CLAWD_AVATAR_PRESET_SET = new Set<string>([
  ...CLAWD_AVATAR_PRESETS.map((preset) => preset.id),
  ...galleryPresetIds,
]);

export function isAvatarSource(value: unknown): value is AvatarSource {
  return typeof value === 'string' && AVATAR_SOURCE_SET.has(value);
}

export function isClawdAvatarPreset(value: unknown): value is ClawdAvatarPresetId {
  return typeof value === 'string' && CLAWD_AVATAR_PRESET_SET.has(value);
}

/** Resolve a session photo for hosts whose local origin cannot serve website assets. */
export function sessionAvatarUrl(
  user: { avatar?: string; avatarSource?: AvatarSource; avatarPreset?: string | null } | null | undefined,
  siteOrigin: string,
  allowClawd: boolean,
): string {
  if (!user) return '';
  let src = user.avatar;
  if (user.avatarSource === 'clawd' || !src) {
    const presetId = user.avatarPreset ?? DEFAULT_CLAWD_AVATAR_PRESET;
    const gallery = galleryAvatarImages[galleryPresetIds.indexOf(presetId)];
    const legacy = CLAWD_AVATAR_PRESETS.find(preset => preset.id === presetId);
    if (gallery && (allowClawd || !gallery[1])) src = gallery[0];
    else if (legacy && allowClawd) src = '/deskpet/' + legacy.file;
    else src = '/icons/CubeRoot.png?v=r21';
  }
  if (!allowClawd && /\/deskpet\/clawd[^/]*\.svg(?:[?#]|$)/.test(src)) src = '/icons/CubeRoot.png?v=r21';
  if (src.startsWith('/') && !src.startsWith('//')) return siteOrigin + src;
  return /^https:\/\//i.test(src) ? src : '';
}
