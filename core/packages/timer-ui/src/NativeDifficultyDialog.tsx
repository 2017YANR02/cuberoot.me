import { useEffect, useId, useRef } from 'react';
import type { RefObject } from 'react';
type Event = { session: string; action: 'cancel' | 'apply' | 'clear' | 'field' | 'preview'; field?: string; value?: string; lo?: number; hi?: number };
export interface DifficultyHost {
  update(config: object): Promise<void>;
  dismiss(session: string): Promise<void>;
  listen(callback: (event: Event) => void): Promise<{ remove(): Promise<void> }>;
}

export function NativeDifficultyDialog({ host, anchor, config, onEvent }: {
  host: DifficultyHost; anchor: RefObject<HTMLButtonElement | null>;
  config: object; onEvent(event: Event): void;
}) {
  const session = useId();
  const callback = useRef(onEvent);
  callback.current = onEvent;
  const snapshot = JSON.stringify(config);
  const subscription = useRef<ReturnType<DifficultyHost['listen']> | null>(null);
  useEffect(() => {
    let active = true;
    const listener = host.listen(event => { if (active && event.session === session) callback.current(event); });
    subscription.current = listener;
    return () => {
      active = false;
      void listener.then(handle => handle.remove());
      void host.dismiss(session);
    };
  }, [host, session]);
  useEffect(() => {
    let active = true;
    const update = () => subscription.current?.then(() => {
      if (!active || !anchor.current) return;
      const { x, y, width, height } = anchor.current.getBoundingClientRect();
      const style = getComputedStyle(anchor.current);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = style.getPropertyValue('--accent').trim();
      ctx.fillRect(0, 0, 1, 1);
      const accent = Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
      const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const metric = (key: string) => parseFloat(style.getPropertyValue('--subset-menu-' + key + '-rem')) * rootSize;
      return host.update({ session, accent, swatchLayout: { side: metric('tile'), gap: metric('gap'), rowGap: metric('row-gap') }, x, y, width, height, ...JSON.parse(snapshot),
        dark: getComputedStyle(anchor.current).getPropertyValue('--site-color-scheme').trim() === 'dark' });
    }).catch(() => { if (active) callback.current({ session, action: 'cancel' }); });
    void update();
    let frame = 0;
    const reposition = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { void update(); });
    };
    window.addEventListener('resize', reposition);
    window.visualViewport?.addEventListener('resize', reposition);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', reposition);
      window.visualViewport?.removeEventListener('resize', reposition);
    };
  }, [snapshot, anchor, host, session]);
  return null;
}
