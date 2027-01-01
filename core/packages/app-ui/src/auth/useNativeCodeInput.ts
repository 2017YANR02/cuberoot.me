import { useLayoutEffect, useState, type RefObject } from 'react';
import type { InstalledNativeAuth } from '../platform';

let nextId = 0;

// Only the installed sign-in form opts in. The host owns a single numeric editor;
// React keeps the six visible cells, delivery checks and verification lifecycle.
export function useNativeCodeInput(
  ref: RefObject<HTMLInputElement | null>, sync: InstalledNativeAuth['syncCodeInput'],
  channel: 'phone' | 'email', onChange: (value: string) => void,
) {
  const [native, setNative] = useState(false);
  useLayoutEffect(() => {
    const field = ref.current;
    // After a failed verification, preserve the entered value for editing in HTML.
    if (!sync || !field || field.value) return;
    const id = ++nextId;
    field.dataset.crOtp = String(id);
    const viewport = window.visualViewport;
    let closed = false;
    let last = '';
    const detach = () => {
      if (closed) return;
      closed = true;
      delete field.dataset.crOtp;
      setNative(false);
      void sync({ id }).catch(() => {});
    };
    const receive = (event: Event) => {
      const value: unknown = (event as CustomEvent).detail;
      if (!closed && !field.disabled && typeof value === 'string' && /^\d{0,6}$/.test(value)) onChange(value);
    };
    const position = () => {
      if (closed) return;
      const rect = field.getBoundingClientRect();
      const scale = window.devicePixelRatio * (viewport?.scale ?? 1);
      const bounds = {
        x: Math.round((rect.left - (viewport?.offsetLeft ?? 0)) * scale),
        y: Math.round((rect.top - (viewport?.offsetTop ?? 0)) * scale),
        width: Math.round(rect.width * scale), height: Math.round(rect.height * scale),
        channel, label: field.getAttribute('aria-label') ?? '',
      };
      if (!bounds.width || !bounds.height) return detach();
      const key = JSON.stringify(bounds);
      if (last === key) return;
      last = key;
      void sync({ id, bounds }).then(() => {
        if (!closed) setNative(true);
      }, detach);
    };
    // An older app shell or a user typing before the bridge responds keeps the HTML editor.
    field.addEventListener('input', detach);
    field.addEventListener('cuberoot:otp-input', receive);
    const observer = new ResizeObserver(position);
    observer.observe(field.closest('.auth-flow') ?? field);
    window.addEventListener('scroll', position, true);
    window.addEventListener('resize', position);
    viewport?.addEventListener('scroll', position);
    viewport?.addEventListener('resize', position);
    position();
    return () => {
      detach();
      observer.disconnect();
      field.removeEventListener('input', detach);
      field.removeEventListener('cuberoot:otp-input', receive);
      window.removeEventListener('scroll', position, true);
      window.removeEventListener('resize', position);
      viewport?.removeEventListener('scroll', position);
      viewport?.removeEventListener('resize', position);
    };
  }, [ref, sync, channel, onChange]);
  return native;
}
