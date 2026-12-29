import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { TimerOverlayOpenChangeDetails } from '@cuberoot/timer-ui';

type Menu = { open: boolean; onOpenChange(open: boolean): void };
export type BattlePlayersControl = (control: Menu) => ReactNode;

/** Opening a second picker may be followed by a late close from the first one. */
export function useBattleToolbar(eventLocked = false) {
  const [active, setActive] = useState<string | null>(null);
  const change = useCallback((id: string, open: boolean) => {
    setActive(current => open ? id : current === id ? null : current);
  }, []);
  // A roster update can remove the room event picker without a close callback.
  useEffect(() => {
    if (eventLocked) change('event', false);
  }, [eventLocked, change]);
  const onTrainingChange = useCallback((open: boolean, { id }: TimerOverlayOpenChangeDetails) => {
    change(id, open);
  }, [change]);
  return {
    active,
    onTrainingChange,
    menu: (id: 'players' | 'content' | 'source' | 'event'): Menu => ({
      open: active === id,
      onOpenChange: open => change(id, open),
    }),
  };
}

// Dismissing a picker on document capture can unblock the surface before
// that same press reaches it. Mark the press without stopping dismissal.
export function useBattleMenuPressGuard(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const guard = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest('.timing-surface, .player-area')
        && !event.target.closest('[data-no-timer]')) event.preventDefault();
    };
    window.addEventListener('pointerdown', guard, true);
    return () => window.removeEventListener('pointerdown', guard, true);
  }, [open]);
}
