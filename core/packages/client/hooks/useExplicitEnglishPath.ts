'use client';

import { usePathname } from 'next/navigation';
import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const hydrated = () => true;
const server = () => false;

/** A bare English URL and an explicit /en URL share the same prerendered page. */
export function useExplicitEnglishPath(): boolean {
  const pathname = usePathname();
  const mounted = useSyncExternalStore(subscribe, hydrated, server);
  return mounted && /^\/en(?:\/|$)/.test(pathname ?? '');
}
