'use client';

import { siteSettingEdited } from '@/lib/site-setting-change';
import { useEffect, useSyncExternalStore } from 'react';
import { persistItem } from '@/lib/safe-storage';
import { DEFAULT_SITE_SETTINGS, type HomeScene } from '@cuberoot/shared/appearance';
import { readEffective, type EffectiveTheme } from '@/lib/theme';
import { HOME_BACKGROUND_KEY, isHomeBackgroundChoice, type HomeBackgroundChoice } from '@/lib/home-backgrounds';

export const HOME_BACKGROUND_CHANGE_EVENT = 'home-background-change';
const DEFAULT_BACKGROUND = 'transparent';
const SCENE_KEY = `${HOME_BACKGROUND_KEY}.scene`;
const SOUND_KEY = `${HOME_BACKGROUND_KEY}.water-sound`;
let visitSound: boolean | undefined;
let visitScene: HomeScene | undefined;
const visitChoice: Partial<Record<EffectiveTheme, HomeBackgroundChoice>> = {};
const visitLastImage: Partial<Record<EffectiveTheme, HomeBackgroundChoice>> = {};

// The existing transparent layer exposes the interactive scene on the homepage.
function hasBackground(choice: HomeBackgroundChoice) {
  return choice !== 'none';
}

function rememberImage(theme: EffectiveTheme, choice: HomeBackgroundChoice) {
  if (!hasBackground(choice)) return;
  if (persistItem(`${HOME_BACKGROUND_KEY}.last-image.${theme}`, choice)) delete visitLastImage[theme];
  else visitLastImage[theme] = choice;
}

export function restoreImage(theme: EffectiveTheme): HomeBackgroundChoice {
  if (visitLastImage[theme] !== undefined) return visitLastImage[theme];
  try {
    const saved = localStorage.getItem(`${HOME_BACKGROUND_KEY}.last-image.${theme}`);
    if (isHomeBackgroundChoice(saved) && hasBackground(saved)) return saved;
  } catch { /* A first-time selection uses the theme's default image. */ }
  return 'auto';
}

export function readHomeBackgroundChoice(theme: EffectiveTheme): HomeBackgroundChoice {
  if (visitChoice[theme] !== undefined) return visitChoice[theme];
  try {
    const saved = localStorage.getItem(`${HOME_BACKGROUND_KEY}.${theme}`);
    if (isHomeBackgroundChoice(saved)) return saved;
  } catch { /* Keep working when browser storage is unavailable. */ }
  return DEFAULT_BACKGROUND;
}

function subscribe(notify: () => void) {
  const sync = (event: StorageEvent) => {
    if (event.key?.startsWith(HOME_BACKGROUND_KEY) || event.key === null) {
      if (event.key === SCENE_KEY || event.key === null) visitScene = undefined;
      if (event.key === SOUND_KEY || event.key === null) visitSound = undefined;
      delete visitChoice.light;
      delete visitChoice.dark;
      delete visitLastImage.light;
      delete visitLastImage.dark;
      notify();
    }
  };
  window.addEventListener(HOME_BACKGROUND_CHANGE_EVENT, notify);
  window.addEventListener('storage', sync);
  return () => {
    window.removeEventListener(HOME_BACKGROUND_CHANGE_EVENT, notify);
    window.removeEventListener('storage', sync);
  };
}

// Sound is a preference for this device, independent of the account and theme.
export function readDropSound() {
  if (visitSound !== undefined) return visitSound;
  try { return localStorage.getItem(SOUND_KEY) !== 'off'; }
  catch { return true; }
}

export function useDropSound() {
  const enabled = useSyncExternalStore(subscribe, readDropSound, () => true);
  return [enabled, () => {
    visitSound = persistItem(SOUND_KEY, enabled ? 'off' : 'on') ? undefined : !enabled;
    window.dispatchEvent(new Event(HOME_BACKGROUND_CHANGE_EVENT));
  }] as const;
}

/** The homepage effect is independent of the light/dark wallpaper slots. */
export function readHomeScene(): HomeScene {
  if (visitScene) return visitScene;
  try {
    const saved = localStorage.getItem(SCENE_KEY);
    if (saved === 'tide' || saved === 'tiles') return saved;
  } catch { /* Fall back to the default when storage is disabled. */ }
  return DEFAULT_SITE_SETTINGS.homeScene;
}

function persistScene(scene: HomeScene) {
  visitScene = persistItem(SCENE_KEY, scene) ? undefined : scene;
}

export function restoreHomeScene(scene: HomeScene) {
  persistScene(scene);
  window.dispatchEvent(new Event(HOME_BACKGROUND_CHANGE_EVENT));
}

export function useHomeScene(theme: EffectiveTheme) {
  const scene = useSyncExternalStore(subscribe, readHomeScene, () => DEFAULT_SITE_SETTINGS.homeScene);
  return [scene, (value: HomeScene) => setChoice(theme, 'transparent', true, value)] as const;
}

function setChoice(theme: EffectiveTheme, value: HomeBackgroundChoice, edited = true, scene?: HomeScene) {
  if (!isHomeBackgroundChoice(value)) return;
  rememberImage(theme, readHomeBackgroundChoice(theme));
  rememberImage(theme, value);
  if (persistItem(`${HOME_BACKGROUND_KEY}.${theme}`, value)) delete visitChoice[theme];
  else visitChoice[theme] = value;
  if (scene) persistScene(scene);
  if (edited) siteSettingEdited({ ...(scene && { homeScene: scene }), ...(theme === 'light'
    ? { lightBackground: value, lastLightBackground: restoreImage(theme) }
    : { darkBackground: value, lastDarkBackground: restoreImage(theme) }) });
  window.dispatchEvent(new Event(HOME_BACKGROUND_CHANGE_EVENT));
}

/** Shared across pages and tabs, with an independent choice for each color scheme. */
export function useHomeBackgroundChoice(theme: EffectiveTheme) {
  const choice = useSyncExternalStore<HomeBackgroundChoice>(subscribe, () => readHomeBackgroundChoice(theme), () => DEFAULT_BACKGROUND);
  useEffect(() => {
    // Site materials are always transparent; retired preferences no longer apply.
    for (const scheme of ['light', 'dark']) {
      try { localStorage.removeItem(`${HOME_BACKGROUND_KEY}.transparency.${scheme}`); }
      catch { /* Blocked storage cannot change the fixed material policy. */ }
    }
    // Keep the old selection in the saved theme; the other theme starts at its default.
    try {
      if (localStorage.getItem(`${HOME_BACKGROUND_KEY}.light`) !== null
        || localStorage.getItem(`${HOME_BACKGROUND_KEY}.dark`) !== null
        || visitChoice.light !== undefined || visitChoice.dark !== undefined) return;
      const saved = localStorage.getItem(HOME_BACKGROUND_KEY);
      if (isHomeBackgroundChoice(saved)) {
        const savedTheme = readEffective();
        setChoice(savedTheme, saved, false);
      }
    } catch { /* The default remains usable without storage. */ }
  }, []);
  return [choice, (value: HomeBackgroundChoice) => setChoice(theme, value),
    hasBackground(choice), (enabled: boolean) => {
      if (enabled === hasBackground(readHomeBackgroundChoice(theme))) return;
      setChoice(theme, enabled ? restoreImage(theme) : 'none');
    }] as const;
}

export function restoreHomeBackgroundChoices(settings: Pick<import('@cuberoot/shared/appearance').SiteSettings,
  'lightBackground' | 'darkBackground' | 'lastLightBackground' | 'lastDarkBackground'>) {
  for (const scheme of ['light', 'dark'] as const) {
    const choice = scheme === 'light' ? settings.lightBackground : settings.darkBackground;
    const last = scheme === 'light' ? settings.lastLightBackground : settings.lastDarkBackground;
    if (persistItem(`${HOME_BACKGROUND_KEY}.${scheme}`, choice)) delete visitChoice[scheme];
    else visitChoice[scheme] = choice;
    if (persistItem(`${HOME_BACKGROUND_KEY}.last-image.${scheme}`, last)) delete visitLastImage[scheme];
    else visitLastImage[scheme] = last;
  }
  window.dispatchEvent(new Event(HOME_BACKGROUND_CHANGE_EVENT));
}
