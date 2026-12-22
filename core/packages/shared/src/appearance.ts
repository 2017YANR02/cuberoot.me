import { isPaletteId, paletteScheme, type PaletteId } from './appearance-palette';
import { findAccentColor, type AccentId } from './appearance-accent';
import { isHomeBackgroundChoice, type HomeBackgroundChoice } from './appearance-background';

export * from './appearance-palette';
export * from './appearance-accent';
export * from './appearance-background';
export { HOME_BACKGROUND_ASSETS as NATIVE_BACKGROUND_ASSETS } from './appearance-background';

export interface AppearancePreferences {
  locale: 'en' | 'zh';
  theme: 'system' | 'light' | 'dark';
  palette: PaletteId | null;
  contrast: 'normal' | 'soft';
  accent: AccentId | null;
  lightBackground: HomeBackgroundChoice;
  darkBackground: HomeBackgroundChoice;
  homeScene?: HomeScene;
}

export const DEFAULT_APPEARANCE_PREFERENCES: Readonly<AppearancePreferences> = {
  locale: 'en', theme: 'system', palette: null, contrast: 'normal', accent: null,
  lightBackground: 'transparent', darkBackground: 'transparent',
};

export function normalizeAppearancePreferences(value?: Partial<AppearancePreferences> | null): AppearancePreferences {
  return {
    ...(value?.homeScene === 'tiles' || value?.homeScene === 'tide' ? { homeScene: value.homeScene } : {}),
    locale: value?.locale === 'zh' ? 'zh' : 'en',
    theme: value?.theme === 'light' || value?.theme === 'dark' ? value.theme : 'system',
    palette: isPaletteId(value?.palette) ? value.palette : null,
    contrast: value?.contrast === 'soft' ? 'soft' : 'normal',
    accent: findAccentColor(value?.accent)?.id ?? null,
    lightBackground: isHomeBackgroundChoice(value?.lightBackground) ? value.lightBackground : 'transparent',
    darkBackground: isHomeBackgroundChoice(value?.darkBackground) ? value.darkBackground : 'transparent',
  };
}

export function decodeAppearancePreferences(value: unknown): AppearancePreferences | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as AppearancePreferences;
  if (!['en', 'zh'].includes(p.locale) || !['system', 'light', 'dark'].includes(p.theme)
    || !(p.palette === null || isPaletteId(p.palette)) || !['normal', 'soft'].includes(p.contrast)
    || !(p.accent === null || findAccentColor(p.accent))
    || (p.homeScene !== undefined && p.homeScene !== 'tiles' && p.homeScene !== 'tide')
    || !isHomeBackgroundChoice(p.lightBackground) || !isHomeBackgroundChoice(p.darkBackground)) return null;
  return normalizeAppearancePreferences(p);
}

export function resolveAppearanceScheme(preferences: Pick<AppearancePreferences, 'theme' | 'palette'>, systemDark = false): 'light' | 'dark' {
  return paletteScheme(preferences.palette) ?? (preferences.theme === 'system' ? systemDark ? 'dark' : 'light' : preferences.theme);
}

/** Web token -> native token boundary. CSS remains the color source of truth. */
export const NATIVE_APPEARANCE_TOKENS = {
  '--cr-bg': '--background',
  '--cr-surface': '--card',
  '--cr-text': '--foreground',
  '--cr-muted': '--muted-foreground',
  '--cr-faint': '--faint-foreground',
  '--cr-line': '--border-default',
  '--cr-accent': '--accent',
  '--cr-accent-soft': '--accent-soft',
  '--cr-ready': '--signal-success',
  '--cr-danger': '--destructive',
} as const;
export type NativeAppearanceColors = Record<keyof typeof NATIVE_APPEARANCE_TOKENS, string>;
export interface NativeBackgroundScene {
  id: string;
  position: string;
}
export interface NativeAppearance {
  type: 'cuberoot:appearance';
  scheme: 'light' | 'dark';
  followSystem: boolean;
  colors: NativeAppearanceColors;
  systemColors?: Record<'light' | 'dark', NativeAppearanceColors>;
  backgrounds?: Record<'light' | 'dark', NativeBackgroundScene | null>;
  softBackground?: boolean;
}
export function decodeNativeAppearance(value: unknown): NativeAppearance | null {
  if (!value || typeof value !== 'object') return null;
  const message = value as Partial<NativeAppearance>;
  if (message.type !== 'cuberoot:appearance'
    || (message.scheme !== 'light' && message.scheme !== 'dark')
    || typeof message.followSystem !== 'boolean'
    || !message.colors || typeof message.colors !== 'object') return null;
  const colors = {} as NativeAppearanceColors;
  for (const key of Object.keys(NATIVE_APPEARANCE_TOKENS) as (keyof NativeAppearanceColors)[]) {
    const color = message.colors[key];
    if (typeof color !== 'string' || !/^#[\da-f]{6}$/i.test(color)) return null;
    colors[key] = color;
  }
  const appearance: NativeAppearance = { type: 'cuberoot:appearance', scheme: message.scheme, followSystem: message.followSystem, colors };
  if (message.systemColors) {
    const light = decodeNativeAppearance({ type: message.type, scheme: 'light', followSystem: false, colors: message.systemColors.light });
    const dark = decodeNativeAppearance({ type: message.type, scheme: 'dark', followSystem: false, colors: message.systemColors.dark });
    if (light && dark) appearance.systemColors = { light: light.colors, dark: dark.colors };
  }
  // Old senders remain compatible; malformed scene metadata cannot become CSS or a URL.
  if (message.backgrounds && typeof message.backgrounds === 'object') {
    appearance.backgrounds = { light: null, dark: null };
    for (const scheme of ['light', 'dark'] as const) {
      const scene = message.backgrounds[scheme];
      if (scene && typeof scene.id === 'string' && /^(0[1-9]|10)$/.test(scene.id)
        && typeof scene.position === 'string' && /^(100|[0-9]{1,2})%$/.test(scene.position)) {
        appearance.backgrounds[scheme] = { id: scene.id, position: scene.position };
      }
    }
    appearance.softBackground = message.softBackground === true;
  }
  return appearance;
}

/** Persisted choices, separate from resolved native paint colors. */
export interface MiniProgramPreferences {
  locale: 'en' | 'zh';
  theme: 'system' | 'light' | 'dark';
  palette: string | null;
  contrast: 'normal' | 'soft';
  accent?: string | null;
  lightBackground: string;
  darkBackground: string;
}
export const MINI_PROGRAM_PREFERENCES_QUERY = 'mpPreferences';
export function decodeMiniProgramPreferences(value: unknown): MiniProgramPreferences | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as MiniProgramPreferences;
  const background = (v: unknown) => typeof v === 'string' && /^(auto|none|transparent|0[1-9]|10)$/.test(v);
  if (!['en', 'zh'].includes(p.locale) || !['system', 'light', 'dark'].includes(p.theme)
    || !(p.palette === null || (typeof p.palette === 'string' && /^[a-z][a-z0-9-]{0,40}$/.test(p.palette)))
    || !(p.accent === undefined || p.accent === null || (typeof p.accent === 'string' && /^(?:#[\da-f]{6}|[a-z]{1,16})$/i.test(p.accent)))
    || !['normal', 'soft'].includes(p.contrast) || !background(p.lightBackground) || !background(p.darkBackground)) return null;
  return { locale: p.locale, theme: p.theme, palette: p.palette, contrast: p.contrast,
    lightBackground: p.lightBackground, darkBackground: p.darkBackground,
    ...(p.accent !== undefined ? { accent: p.accent } : {}) };
}

/** The account stores choices, including device-following modes, never resolved device values. */
export type HomeScene = 'tide' | 'tiles';

export interface SiteSettings extends AppearancePreferences {
  timeZone: string;
  deskPetVisible: boolean;
  homeScene: HomeScene;
  lastLightBackground: HomeBackgroundChoice;
  lastDarkBackground: HomeBackgroundChoice;
}

export const DEFAULT_SITE_SETTINGS: Readonly<SiteSettings> = {
  ...DEFAULT_APPEARANCE_PREFERENCES, timeZone: '', deskPetVisible: true, homeScene: 'tide',
  lastLightBackground: 'auto', lastDarkBackground: 'auto',
};

export function decodeSiteSettings(input: unknown): SiteSettings | null {
  const appearance = decodeAppearancePreferences(input);
  if (!appearance) return null;
  const p = input as SiteSettings;
  // Existing account and guest snapshots predate the interactive homepage.
  const homeScene = p.homeScene === undefined ? DEFAULT_SITE_SETTINGS.homeScene : p.homeScene;
  if (homeScene !== 'tide' && homeScene !== 'tiles') return null;
  if (typeof p.timeZone !== 'string' || p.timeZone.length > 100
    || typeof p.deskPetVisible !== 'boolean' || !isHomeBackgroundChoice(p.lastLightBackground)
    || !isHomeBackgroundChoice(p.lastDarkBackground)) return null;
  if (p.timeZone) {
    try { new Intl.DateTimeFormat('en', { timeZone: p.timeZone }); } catch { return null; }
  }
  return { ...appearance, timeZone: p.timeZone, deskPetVisible: p.deskPetVisible, homeScene,
    lastLightBackground: p.lastLightBackground, lastDarkBackground: p.lastDarkBackground };
}

export function decodeSiteSettingsPatch(input: unknown): Partial<SiteSettings> | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const keys = Object.keys(input) as (keyof SiteSettings)[];
  if (!keys.every(key => Object.hasOwn(DEFAULT_SITE_SETTINGS, key))) return null;
  const settings = decodeSiteSettings({ ...DEFAULT_SITE_SETTINGS, ...input });
  return settings && Object.fromEntries(keys.map(key => [key, settings[key]]));
}

export * from './wallpaper';
