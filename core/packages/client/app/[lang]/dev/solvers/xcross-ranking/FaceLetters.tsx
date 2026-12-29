'use client';

import { persistItem } from '@/lib/safe-storage';
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Type } from '@app-foundation/icons/lucide';
import { CUBE_ON_FILL, type CubeFace } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { Tooltip } from '@/components/Tooltip';
import type { AlgPlayerHandle } from '@/components/AlgPlayer';
import { useT } from '@/hooks/useT';
import type { Position } from './geometry';

const faces: CubeFace[] = ['U', 'R', 'F', 'D', 'L', 'B'];
const centres = faces.map(f => [f + '4']);
const key = 'cuberoot.cross-classroom.letters';
const LetterContext = createContext<{ visible: boolean; toggle: () => void }>({ visible: true, toggle: () => undefined });

export function LetterSettings({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    try { setVisible(localStorage.getItem(key) !== 'off'); } catch { /* Private browsing */ }
  }, []);
  function toggle() {
    setVisible(!visible);
    persistItem(key, visible ? 'off' : 'on');
  }
  return <LetterContext.Provider value={{ visible, toggle }}>{children}</LetterContext.Provider>;
}

export function LetterToggle() {
  const t = useT();
  const { visible, toggle } = useContext(LetterContext);
  const label = t('显示面名', 'Show face letters');
  return <Tooltip content={visible ? t('隐藏面名', 'Hide face letters') : label}>{tip =>
    <button {...tip} type="button" className="xc-icon" aria-pressed={visible} aria-label={label} onClick={toggle}>
      <Type size={18} />
    </button>}
  </Tooltip>;
}

/** Turn notation stays in the learner's frame, even when the camera
 * looks at the back. Colour overrides only repaint the centre stickers. */
export function FaceLetters({ player, pos }: { player: RefObject<AlgPlayerHandle | null>; pos: Position }) {
  const { visible } = useContext(LetterContext);
  const overlay = useRef<HTMLDivElement>(null);
  // A new player can take over the same ref on reset or grip changes.
  // Subscribe to the actual renderer, so a stationary cube costs no frames.
  useLayoutEffect(() => {
    const layer = overlay.current;
    if (!layer) return;
    const labels = Array.from(layer.children) as HTMLElement[];
    let last = '';
    const update = () => {
      const handle = player.current;
      const view = handle?.getSceneRotation?.();
      if (!view) return;
      const bounds = layer.getBoundingClientRect();
      // Outer turns never move a centre. Reproject only on a change of view or size.
      const current = [view.x, view.y, view.z, bounds.width, bounds.height].join('/');
      if (current === last) return;
      const anchors = centres.map(ids => handle?.getStickerAnchor?.(ids));
      if (anchors.some(Boolean)) last = current;
      labels.forEach((label, i) => {
        const anchor = anchors[i];
        if (!anchor || anchor.facing < .23) { label.hidden = true; return; }
        const scale = Math.min(1, anchor.facing / .38);
        label.hidden = false;
        label.style.opacity = String(Math.min(1, (anchor.facing - .23) / .09));
        label.style.transform = `translate(${anchor.x - bounds.left}px, ${anchor.y - bounds.top}px) translate(-50%, -50%) scale(${scale})`;
      });
    };
    update();
    const unsubscribe = player.current?.subscribeRenderedView?.(update);
    // The renderer resizes its camera after layout. Changing the length
    // of a question can resize the pane without moving the camera at all.
    let frame = 0;
    const resize = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { last = ''; update(); });
    });
    resize.observe(layer);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      unsubscribe?.();
    };
  });
  if (!visible) return null;
  return <div ref={overlay} aria-hidden className="xc-letters">
    {faces.map(face => <span key={face} hidden style={{ color: CUBE_ON_FILL[pos.colors[face]] }}>{face}</span>)}
  </div>;
}
