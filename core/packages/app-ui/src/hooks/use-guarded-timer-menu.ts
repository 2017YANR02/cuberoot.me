import { useCallback, useEffect, useRef, useState } from 'react';
import type { NativeTimerMenu } from '@cuberoot/timer-ui';

/** UIKit presents above the WebView, so there is no DOM popover to block timer inputs. */
export function useGuardedTimerMenu(present: NativeTimerMenu | undefined, isTiming: () => boolean) {
  const [open, setOpen] = useState(false);
  // BLE callbacks and a second button press can precede React's next render.
  const pending = useRef(false);
  useEffect(() => {
    if (!present) return;
    const block = (event: KeyboardEvent) => {
      if (!pending.current) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    // These events also reach non-timer shortcuts (session, source and font).
    window.addEventListener('keydown', block, true);
    window.addEventListener('keyup', block, true);
    return () => {
      window.removeEventListener('keydown', block, true);
      window.removeEventListener('keyup', block, true);
    };
  }, [present]);
  const menu = useCallback<NativeTimerMenu>(async (anchor, config) => {
    const available = () => anchor.isConnected && !anchor.matches(':disabled')
      && !anchor.closest('[inert]') && !isTiming();
    if (!present || pending.current || !available()) return;
    pending.current = true;
    setOpen(true);
    try {
      const id = await present(anchor, config);
      return available() ? id : undefined;
    } catch {
      // Treat a failed presentation like a cancellation.
      return undefined;
    } finally {
      pending.current = false;
      setOpen(false);
    }
  }, [present, isTiming]);
  return { menu: present ? menu : undefined, open, pending };
}
