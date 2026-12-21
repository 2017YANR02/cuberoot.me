'use client';

import { useCallback, useEffect, useRef } from 'react';
import { getAuthUser, getSessionToken, subscribeAuthUser } from '@/lib/auth-store';

// File reads and message pagination can outlive the original view. Check the
// initiating session again before starting a follow-up authenticated request.
export function useTeachingContinuation(scope: string) {
  const revision = useRef(0);
  useEffect(() => () => { revision.current++; }, [scope]);
  return useCallback(() => {
    const token = getSessionToken();
    const version = revision.current;
    const user = getAuthUser();
    const owner = user?.uid ?? user?.wcaId;
    return () => {
      const current = getAuthUser();
      return revision.current === version && token === getSessionToken() && owner === (current?.uid ?? current?.wcaId);
    };
  }, []);
}

// Account changes can also originate in another tab. Clear names, external
// references and search pagination before the next membership check finishes.
export function useClearTeachingSearch(setQuery: (value: { q: null; page: null }) => Promise<URLSearchParams>) {
  useEffect(() => subscribeAuthUser((user, previous) => {
    if (previous && (user?.uid ?? user?.wcaId) !== (previous.uid ?? previous.wcaId)) {
      void setQuery({ q: null, page: null });
    }
  }), [setQuery]);
}
