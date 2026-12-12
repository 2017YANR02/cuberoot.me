// sRGB swatches. Warm beige is the reference albedo used to bake both atlases.
export const SKIN_TONES = {
  fair: '#f1d1be',
  beige: '#dbb098',
  honey: '#c18c64',
  chestnut: '#965f45',
  deep: '#5c382c',
} as const;
export type SkinTone = keyof typeof SKIN_TONES;
export const DEFAULT_SKIN_TONE: SkinTone = 'beige';

export function isSkinTone(value: unknown): value is SkinTone {
  return typeof value === 'string' && Object.hasOwn(SKIN_TONES, value);
}
