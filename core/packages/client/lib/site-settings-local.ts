import { applyAppearancePreferences, persistAppearancePreferences, readAppearancePreferences } from '@cuberoot/app-ui/appearance';
import { decodeSiteSettings, type SiteSettings } from '@cuberoot/shared/appearance';
import { readDeskPetPreference, restoreDeskPetPreference } from '@/hooks/useDeskPetVisible';
import { readHomeBackgroundChoice, readHomeScene, restoreHomeScene, restoreImage, restoreHomeBackgroundChoices } from '@/hooks/useHomeBackgroundChoice';
import i18n, { normalizeAppLang, persistLanguagePreference } from '@/i18n/i18n-client';
import { applyDisplayTimeZone, readDisplayTimeZoneChoice } from './display-time-zone';
import { getInstalledAccountDetailNavigation } from './installed-shell-navigation';
import { persistItem } from './safe-storage';
import { followsWorkbenchAppearance } from './theme';

export function readDeviceSettings(): SiteSettings {
  return {
    ...readAppearancePreferences({ locale: normalizeAppLang(i18n.language) }),
    lightBackground: readHomeBackgroundChoice('light'), darkBackground: readHomeBackgroundChoice('dark'),
    lastLightBackground: restoreImage('light'), lastDarkBackground: restoreImage('dark'),
    homeScene: readHomeScene(), deskPetVisible: readDeskPetPreference(), timeZone: readDisplayTimeZoneChoice(),
  };
}

export function applyDeviceSettings(settings: SiteSettings, navigate: (path: string) => void, ownerChanged = false) {
  const old = readDeviceSettings();
  // Account detail views receive appearance from the trusted installed shell.
  if (!getInstalledAccountDetailNavigation()) {
    const appearanceChanged = Object.entries(readAppearancePreferences()).some(([key, value]) =>
      value !== settings[key as keyof SiteSettings]);
    if (appearanceChanged) {
      try { persistAppearancePreferences(settings); } catch { /* Still paint this document. */ }
      applyAppearancePreferences({
        ...settings,
        ...(followsWorkbenchAppearance() ? { theme: 'system' as const, palette: null } : {}),
        locale: normalizeAppLang(i18n.language),
      });
      window.dispatchEvent(new Event('theme-change'));
    }
    if (ownerChanged || old.lightBackground !== settings.lightBackground || old.darkBackground !== settings.darkBackground
      || old.lastLightBackground !== settings.lastLightBackground || old.lastDarkBackground !== settings.lastDarkBackground) {
      restoreHomeBackgroundChoices(settings);
    }
  }
  if (ownerChanged || old.homeScene !== settings.homeScene) restoreHomeScene(settings.homeScene);
  if (ownerChanged || old.deskPetVisible !== settings.deskPetVisible) restoreDeskPetPreference(settings.deskPetVisible);
  if (old.timeZone !== settings.timeZone) applyDisplayTimeZone(settings.timeZone);

  if (old.locale !== settings.locale || !document.cookie.split(';').some(c => c.trim() === `lang=${settings.locale}`)) {
    persistLanguagePreference(settings.locale);
  }
  const url = new URL(window.location.href);
  // A localized link owns this visit, including later background syncs. Only
  // bare routes use the account preference when it arrives after the server render.
  if (/^\/(en|zh|api|auth)(\/|$)/.test(url.pathname) || url.searchParams.has('lang')) return;
  if (settings.locale === 'zh') {
    navigate('/zh' + (url.pathname === '/' ? '' : url.pathname) + url.search + url.hash);
  }
}

// Storage may be unavailable in embedded or private windows. Keep pending edits
// in memory for the current visit even if persistence fails.
const volatile = new Map<string, string>();
export function storedKeys(prefix: string): string[] {
  const keys = new Set(volatile.keys());
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) keys.add(key);
  } catch { /* Restricted storage still has the in-memory queue. */ }
  return [...keys].filter(key => key.startsWith(prefix));
}

export function stored(key: string): string | null {
  if (volatile.has(key)) return volatile.get(key)!;
  try { return localStorage.getItem(key); } catch { return null; }
}
export function save(key: string, value: string) {
  if (persistItem(key, value)) volatile.delete(key);
  else volatile.set(key, value);
}
export function forget(key: string) {
  volatile.delete(key);
  try { localStorage.removeItem(key); } catch { /* restricted storage */ }
}
export function cachedSettings(key: string): SiteSettings | null {
  try { return decodeSiteSettings(JSON.parse(stored(key) ?? 'null')); } catch { return null; }
}
