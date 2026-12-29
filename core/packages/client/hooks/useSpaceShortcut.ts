'use client';

import { useEffect } from 'react';
import { useTrainingHost } from '@/lib/training-host';

const INTERACTIVE_SELECTOR = 'button, a, input, textarea, select, [contenteditable="true"], [role="button"]';

export function isSpaceShortcut(event: KeyboardEvent): boolean {
  return event.code === 'Space'
    && !event.repeat
    && !event.altKey
    && !event.ctrlKey
    && !event.metaKey
    && !event.shiftKey
    && !(event.target instanceof Element && event.target.closest(INTERACTIVE_SELECTOR));
}

export function useSpaceShortcut(action: () => void, enabled = true): void {
  const inputBlocked = useTrainingHost()?.inputBlocked;
  useEffect(() => {
    if (!enabled || inputBlocked) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isSpaceShortcut(event)) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [action, enabled, inputBlocked]);
}
