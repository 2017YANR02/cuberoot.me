'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n, { detectLanguage, ensureLangInUrl, changeAppLanguage } from './i18n-client';
import { persistItem } from '@/lib/safe-storage';

// `initialLang`: when provided (e.g. from app/[lang]/layout reading URL param),
// skip the post-hydration detect → changeLanguage dance. No en→zh flash for
// /zh/* URLs because SSR sets the locale synchronously and the browser
// singleton initializes from the routed URL.
// When omitted (root layout, pre-Phase-3 backward-compat pages), fall back to
// URL ?lang= / cookie / navigator detection in useEffect.
//
// Both catalogs (en/zh) are static, so there's no runtime conversion and no
// hydration gating to do here.
export default function I18nProvider({
  children,
  initialLang,
}: {
  children: ReactNode;
  initialLang?: 'zh' | 'en';
}) {
  // Streaming SSR may resume this subtree after another locale has rendered.
  // Share the catalogs, but keep the translator's current language per render.
  const [instance] = useState(() => typeof window === 'undefined' && initialLang
    ? i18n.cloneInstance({ lng: initialLang }) : i18n);

  // Legacy non-React callers still use the default translator. In the browser the
  // singleton starts with the URL locale; later route changes emit from the
  // passive effect below, after newly mounted useTranslation subscribers bind.
  // A layout effect emits too early and leaves new route content in the old
  // language even though the singleton has already changed.
  if (typeof window === 'undefined' && initialLang && i18n.language !== initialLang) {
    changeAppLanguage(initialLang);
  }
  useEffect(() => {
    if (initialLang) {
      if (instance.language !== initialLang) {
        void instance.changeLanguage(initialLang);
      }
      // The route selects this document's language independently of the saved preference.
      document.documentElement.lang = initialLang;
      return;
    }
    // Legacy bare-path route: detect from URL/localStorage/navigator.
    const lang = detectLanguage();
    ensureLangInUrl(lang);
    persistItem('trainer-lang', lang);
    if (instance.language !== lang) changeAppLanguage(lang);
  }, [instance, initialLang]);

  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>;
}
