'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/** Keep dismissal/focus/scroll owners mounted through exit. Never create a
 * backdrop root (opacity, filter, clip-path, mask) on a glass ancestor:
 * animate the scrim's color and the panel's layout/transform geometry instead. */
export function useDialogMotion(onClose: () => void, {
  enabled = true, surface = false, sheet = false, drawer = false, curtain = false, duration, onCloseStart,
}: { enabled?: boolean; surface?: boolean; sheet?: boolean; drawer?: boolean; curtain?: boolean; duration?: number; onCloseStart?: () => void } = {}) {
  const [isClosing, setIsClosing] = useState(false);
  const motionRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ onClose, enabled, surface, sheet, drawer, curtain, duration, onCloseStart });
  latest.current = { onClose, enabled, surface, sheet, drawer, curtain, duration, onCloseStart };
  const animations = useRef<Animation[]>([]);
  const closing = useRef(false);
  const mounted = useRef(false);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = useCallback(() => {
    animations.current.forEach(animation => animation.cancel());
    animations.current = [];
    if (fallback.current !== null) clearTimeout(fallback.current);
    fallback.current = null;
  }, []);
  const play = useCallback((exit: boolean, from?: { panel: Keyframe; scrim: string; to?: Keyframe; duration?: number; easing?: string }) => {
    const root = motionRef.current;
    if (!root || !latest.current.enabled || typeof root.animate !== 'function' || typeof window.matchMedia !== 'function'
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return [];
    const panel = latest.current.surface ? root : root.firstElementChild;
    if (!(panel instanceof HTMLElement)) return [];
    const sheetMotion = latest.current.sheet && window.matchMedia('(max-width: 900px)').matches;
    const curtainHeight = latest.current.curtain
      ? (panel.getBoundingClientRect().height || panel.offsetHeight)
      : 0;
    const curtainFull = curtainHeight > 0 ? `${curtainHeight}px` : '100%';
    const rest = latest.current.curtain
      ? { height: curtainFull, overflow: 'hidden' }
      : { translate: '0 0', scale: '1' };
    const offset = from?.to ?? (latest.current.curtain ? { height: '0px', overflow: 'hidden' } : {
      translate: latest.current.drawer ? '-100% 0' : sheetMotion ? '0 100%' : '0 8px',
      scale: latest.current.drawer || sheetMotion ? '1' : '.985',
    });
    const options: KeyframeAnimationOptions = {
      duration: from?.duration ?? latest.current.duration ?? (latest.current.drawer ? 240 : exit ? 160 : 180),
      easing: from?.easing ?? (latest.current.curtain ? 'cubic-bezier(.4,0,.2,1)'
        : latest.current.drawer ? 'ease' : exit ? 'ease-in' : 'cubic-bezier(.2,.8,.2,1)'),
      fill: exit ? 'forwards' : 'none',
    };
    const running = [panel.animate(exit ? [from?.panel ?? rest, offset] : [offset, rest], options)];
    if (panel !== root) {
      const backgroundColor = getComputedStyle(root).backgroundColor;
      const frames = [{ backgroundColor: 'transparent' }, { backgroundColor: from?.scrim ?? backgroundColor }];
      running.push(root.animate(exit ? frames.reverse() : frames, options));
    }
    return running;
  }, []);
  useEffect(() => {
    mounted.current = true;
    closing.current = false;
    setIsClosing(false);
    animations.current = play(false);
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const reduce = () => { if (media?.matches) cancel(); };
    media?.addEventListener?.('change', reduce);
    return () => {
      mounted.current = false;
      media?.removeEventListener?.('change', reduce);
      cancel();
    };
  }, [enabled, cancel, play]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    latest.current.onCloseStart?.();
    setIsClosing(true);
    const root = motionRef.current;
    const panel = latest.current.surface ? root : root?.firstElementChild;
    let from: { panel: Keyframe; scrim: string; to?: Keyframe; duration?: number; easing?: string } | undefined;
    if (latest.current.curtain && root && panel instanceof HTMLElement) {
      const midEnter = animations.current.some(animation => animation.playState === 'running');
      if (midEnter) {
        const currentHeight = panel.getBoundingClientRect().height;
        const fullHeight = root.getBoundingClientRect().height || currentHeight;
        if (currentHeight > 0 && fullHeight > 0 && currentHeight < fullHeight - 1) {
          const progress = Math.max(0.25, Math.min(1, currentHeight / fullHeight));
          const baseDuration = latest.current.duration ?? 160;
          from = {
            panel: { height: `${currentHeight}px`, overflow: 'hidden' },
            scrim: getComputedStyle(root).backgroundColor,
            to: { height: '0px', overflow: 'hidden' },
            duration: Math.max(120, Math.round(baseDuration * progress)),
          };
        }
      }
    }
    if (latest.current.sheet && root && panel instanceof HTMLElement) {
      const style = getComputedStyle(panel);
      const inlineTranslate = panel.style.translate?.trim();
      const hasDragOffset = Boolean(
        inlineTranslate
        && inlineTranslate !== 'none'
        && inlineTranslate !== '0 0'
        && inlineTranslate !== '0px'
        && inlineTranslate !== '0px 0px',
      );
      const midEnter = animations.current.some(animation => animation.playState === 'running');
      if (hasDragOffset || midEnter) {
        const currentTranslate = hasDragOffset
          ? inlineTranslate
          : (style.translate && style.translate !== 'none' ? style.translate : '0 0');
        const currentScale = style.scale && style.scale !== 'none' ? style.scale : '1';
        let to: Keyframe | undefined;
        let duration: number | undefined;
        let easing: string | undefined;
        if (hasDragOffset) {
          const match = /([+-]?\d+(?:\.\d+)?)px\s*$/.exec(currentTranslate);
          const draggedPx = match ? Math.max(0, Number(match[1])) : 0;
          const height = panel.offsetHeight || panel.getBoundingClientRect().height || 0;
          if (height > 0) {
            to = { translate: `0 ${Math.ceil(Math.max(height, draggedPx + 1)) + 24}px`, scale: '1' };
          }
          const remaining = height > 0 ? Math.max(0.25, Math.min(1, 1 - draggedPx / height)) : 0.7;
          const baseDuration = latest.current.duration ?? 200;
          duration = Math.max(90, Math.round(baseDuration * remaining));
          easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
        }
        from = {
          panel: { translate: currentTranslate, scale: currentScale },
          scrim: getComputedStyle(root).backgroundColor,
          to,
          duration,
          easing,
        };
      }
    }
    cancel();
    const running = play(true, from);
    animations.current = running;
    let completed = false;
    const finish = () => {
      if (!mounted.current || !closing.current || completed) return;
      completed = true;
      if (fallback.current !== null) clearTimeout(fallback.current);
      fallback.current = null;
      // Keep the exit's final frame until React removes/hides the dialog.
      // Cancelling here restores the visible scrim and panel before that commit.
      // The effect cleanup owns cancellation (including enabled -> false).
      latest.current.onClose();
    };
    if (!running.length) { finish(); return; }
    // A bounded fallback also covers a background tab with suspended animations.
    const exitDuration = from?.duration ?? latest.current.duration ?? (latest.current.drawer ? 240 : 160);
    fallback.current = setTimeout(finish, exitDuration + 60);
    void Promise.allSettled(running.map(animation => animation.finished)).then(finish);
  }, [cancel, play]);
  return { motionRef, close, isClosing };
}
