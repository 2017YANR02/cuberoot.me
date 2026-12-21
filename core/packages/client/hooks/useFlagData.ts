'use client';

import { useEffect, useState } from 'react';
import { flagDataVersion, loadCompNames, loadFlagData } from '@/lib/country-flags';

/**
 * Rows with explicit flags only need translated competition names. Add host
 * countries for competition IDs, and the person map only for missing person flags.
 * Include the returned version in memoized computations that read the maps.
 */
export function useFlagData(scope: 'names' | 'competitions' | 'all' | false) {
  const [version, setVersion] = useState(flagDataVersion);
  useEffect(() => {
    if (!scope) return;
    let active = true;
    const update = (next: number) => { if (active) setVersion(next); };
    if (scope === 'names') {
      void loadCompNames('published').then(update);
      void loadCompNames().then(update);
    } else {
      void loadFlagData({ persons: scope === 'all' }).then(update);
    }
    return () => { active = false; };
  }, [scope]);
  return version;
}
