'use client';

import { useSyncExternalStore } from 'react';
import { useExplicitEnglishPath } from '@/hooks/useExplicitEnglishPath';
import { isInstalledWebsiteSurface } from '@/lib/installed-content';

const subscribe = () => () => {};
const onServer = () => false;

// Nested return URLs are opaque to AppLink. Keep SSR canonical until the
// current browsing context can distinguish /en and an installed frame.
export function useCompetitionPath(isZh: boolean) {
  const explicitEnglish = useExplicitEnglishPath();
  const installed = useSyncExternalStore(subscribe, isInstalledWebsiteSurface, onServer);
  return isZh ? '/zh' : explicitEnglish || installed ? '/en' : '';
}

export function competitionLoginHref(prefix: string, path: string) {
  // nextQuery strips /en even when it is required inside an installed app.
  return '/account?next=' + encodeURIComponent(prefix + path.replace(/^\/(?:zh|en)(?=\/|$)/, ''));
}
