// i18next initialization for the Next.js App Router.
// Singleton — guarded so HMR / strict-mode double-mount doesn't double-init.
//
// Initialize the browser singleton with the locale in its routed URL so it
// matches the server's I18nProvider from the first render. Subsequent locale
// navigation is applied by the provider after commit. Legacy preference
// detection remains in the provider's effect.
//
// TWO locales: 'en' and 'zh' (Simplified). Both catalogs are static JSON; there
// is no runtime conversion, so SSR and client render identical text — no
// hydration mismatch, no flash.

import i18n from 'i18next';
import { persistItem } from '@/lib/safe-storage';
import { initReactI18next } from 'react-i18next';
import zh from './zh.json';
import en from './en.json';

export const LANGS = ['en', 'zh'] as const;
export type AppLang = (typeof LANGS)[number];
const isAppLang = (s: string | null | undefined): s is AppLang =>
  !!s && (LANGS as readonly string[]).includes(s);

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      zh: { translation: zh },
      en: { translation: en },
    },
    lng: typeof window !== 'undefined' && /^\/(?:zh(?:\/|$)|auth\/miniprogram(?:\/|$))/.test(window.location.pathname) ? 'zh' : 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    // Resources are bundled inline, so init synchronously: with the default
    // (async) init + useSuspense, useTranslation suspends during SSG prerender
    // and the [lang]/layout <Suspense> swallows it → empty static HTML. Sync
    // init makes i18n ready at first render so pages prerender WITH content.
    initImmediate: false,
    react: { useSuspense: false },
  });
} else if (process.env.NODE_ENV === 'development') {
  // HMR preserves the initialized singleton but reloads the JSON imports.
  // Refresh both bundles so new keys also render on the server before hydration.
  i18n.addResourceBundle('zh', 'translation', zh, true, true);
  i18n.addResourceBundle('en', 'translation', en, true, true);
}

// Switch language. Both Chinese catalogs are static, so this is just a plain
// i18next language change (kept as a named helper for call-site clarity).
export function changeAppLanguage(lang: string): void {
  void i18n.changeLanguage(lang);
}

export function normalizeAppLang(l: string | null | undefined): AppLang {
  if (l && l.startsWith('zh')) return 'zh';
  return 'en';
}

export function detectLanguage(): string {
  if (typeof window === 'undefined') return 'en';
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang');
  if (isAppLang(urlLang)) return urlLang;
  const stored = localStorage.getItem('trainer-lang');
  if (isAppLang(stored)) return stored;
  const nav = navigator.language;
  return nav.startsWith('zh') ? 'zh' : 'en';
}

export function ensureLangInUrl(lang: string): void {
  if (typeof window === 'undefined') return;
  // Persist to cookie so proxy.ts can SSR with the right language on next
  // navigation (no en→zh flash for returning users).
  document.cookie = `lang=${lang}; max-age=${60 * 60 * 24 * 365}; path=/; samesite=lax`;
  const params = new URLSearchParams(window.location.search);
  if (params.get('lang') === lang) return;
  params.set('lang', lang);
  const safePath = window.location.pathname.replace(/^\/+/, '/');
  const newUrl = `${safePath}?${params.toString()}${window.location.hash}`;
  // global i18n infra (non-React, no hooks) — exempt from the nuqs rule.
  // eslint-disable-next-line no-restricted-syntax, no-restricted-globals
  history.replaceState(null, '', newUrl);
}

export function persistLanguagePreference(lang: string): void {
  if (typeof window === 'undefined') return;
  persistItem('trainer-lang', lang);
  // Mirror to cookie so proxy.ts can read it on the next SSR request and
  // render in the right language from the first paint (no en→zh flash).
  document.cookie = `lang=${lang}; max-age=${60 * 60 * 24 * 365}; path=/; samesite=lax`;
}

export function persistAppLanguage(lang: string): void {
  if (typeof window === 'undefined') return;
  persistLanguagePreference(lang);
  document.documentElement.lang = lang;
}

export function syncLangToUrl(lang: string): void {
  if (typeof window === 'undefined') return;
  persistAppLanguage(lang);
  const url = new URL(window.location.href);
  url.searchParams.set('lang', lang);
  // global i18n infra (non-React, no hooks) — exempt from the nuqs rule.
  // eslint-disable-next-line no-restricted-syntax, no-restricted-globals
  history.replaceState(null, '', url.toString());
}

export default i18n;
