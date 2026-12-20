'use client';

import { useEffect, useRef } from 'react';

/** Only count time while the question is in a visible, active tab. */
export function usePracticeTime(paused: boolean, question?: string) {
  const start = useRef(0);
  const elapsed = useRef(0);
  useEffect(() => { elapsed.current = 0; }, [question]);
  useEffect(() => {
    if (paused) return;
    function pause() {
      if (start.current) elapsed.current += performance.now() - start.current;
      start.current = 0;
    }
    function onVisibility() {
      pause();
      if (!document.hidden) start.current = performance.now();
    }
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      pause();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [paused, question]);
  return () => elapsed.current + (start.current ? performance.now() - start.current : 0);
}
