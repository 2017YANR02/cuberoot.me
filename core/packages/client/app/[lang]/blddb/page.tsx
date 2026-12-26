'use client';

import { useEffect, useState } from 'react';
import { persistItem } from '@/lib/safe-storage';
import IframePage from '@/components/IframePage';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { useLang, type Lang } from '@/i18n/tr';

const LAST_SITE_LANG = 'cuberoot.blddb.site-lang';

// BLDDB caches the detected system language and manual choices in the same
// cookie. Seed it before loading the frame, then respect changes in BLDDB
// until the site language changes. A permanent ?lng= would win on every reload.
function prepareLanguage(lang: Lang) {
  const locale = lang === 'zh' ? 'zh-CN' : 'en';
  try {
    const saved = document.cookie.match(/(?:^|;\s*)i18next=(en|zh-CN|ja)(?:;|$)/);
    if (saved && localStorage.getItem(LAST_SITE_LANG) === lang) return '';
    document.cookie = `i18next=${locale}; path=/; SameSite=Lax`;
    if (document.cookie.split(';').some(item => item.trim() === `i18next=${locale}`)) {
      persistItem(LAST_SITE_LANG, lang);
      return '';
    }
  } catch { /* Restricted storage. Fall back to the upstream language detector. */ }
  return `?lng=${locale}`;
}

export default function Page() {
  const lang = useLang();
  const [frame, setFrame] = useState<{ lang: Lang; query: string }>();
  useEffect(() => {
    setFrame({ lang, query: prepareLanguage(lang) });
  }, [lang]);
  if (frame?.lang !== lang) return <ClientLoadStatus />;
  return <IframePage src={`/tools/blddb/${frame.query}`} title="BLDDB" />;
}
