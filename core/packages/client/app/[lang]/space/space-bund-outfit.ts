// The player's appearance belongs to this browser, independently of any
// apartment layout it imports, exports or visits through a city link.
export const OUTFIT_KEY = 'cuberoot.space.outfit.v1';
export const jackets = {
  navy: { zh: '深蓝', en: 'Navy', color: 0x254369 },
  rust: { zh: '砖红', en: 'Brick red', color: 0xac4233 },
  green: { zh: '松绿', en: 'Pine green', color: 0x236752 },
  sand: { zh: '米白', en: 'Ivory', color: 0xd9ceae },
  carbon: { zh: '炭灰', en: 'Charcoal', color: 0x343841 },
} as const;
export type Outfit = { jacket: keyof typeof jackets; glasses: boolean };
export const defaultOutfit: Outfit = { jacket: 'navy', glasses: true };

export function loadOutfit(): Outfit {
  try {
    const value = JSON.parse(localStorage.getItem(OUTFIT_KEY) ?? 'null');
    if (typeof value?.jacket === 'string' && Object.hasOwn(jackets, value.jacket) && typeof value.glasses === 'boolean') {
      return { jacket: value.jacket, glasses: value.glasses };
    }
  } catch { /* Private storage may be disabled. */ }
  return defaultOutfit;
}
