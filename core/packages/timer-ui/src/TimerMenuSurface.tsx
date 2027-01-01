'use client';

import '@app-foundation/ui-controls/glisse';
import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ComponentPropsWithRef, type RefObject, type ReactNode } from 'react';
import './timer-menu-surface.css';

// React context follows portaled menus without affecting other pages that use these pickers.
export const TimerMenuHighlights = createContext(false);
export function useTimerMenuHighlights() { return useContext(TimerMenuHighlights); }

const InsideMenu = createContext(false);
export function useInsideTimerMenu() { return useContext(InsideMenu); }

const FinishExit = createContext<(() => void) | undefined>(undefined);

/** Keep the last committed menu (including its portal and geometry) for its closing animation. */
export function TimerMenuPresence({ children, animate = true }: { children: ReactNode; animate?: boolean }) {
  const last = useRef<ReactNode>(null);
  const [, finish] = useState(0);
  const open = Boolean(children);
  useLayoutEffect(() => {
    if (!animate) last.current = null;
    else if (open) last.current = children;
  }, [children, open, animate]);
  const clear = useCallback(() => { last.current = null; finish(n => n + 1); }, []);
  return <FinishExit.Provider value={open ? undefined : clear}>
    {open ? children : animate && last.current}
  </FinishExit.Provider>;
}

/** Custom menu content keeps its own roles, focus, layout and native scrolling. */
export function TimerMenuSurface({ children, className, ref, anchorRef, onPointerMove, onPointerLeave, onFocus, ...props }: ComponentPropsWithRef<'div'> & {
  anchorRef?: RefObject<HTMLElement | null>;
}) {
  const highlightSelection = useTimerMenuHighlights();
  const finishExit = useContext(FinishExit);
  const leaving = Boolean(finishExit);
  const plate = useRef<HTMLSpanElement>(null);
  const highlight = (panel: HTMLElement, target: EventTarget | null) => {
    const surface = plate.current;
    if (!surface) return;
    const row = target instanceof Element
      ? target.closest<HTMLElement>('[role="menuitem"], [role="option"], .country-input-item') : null;
    if (!row || row.matches(':disabled') || row.closest('.timer-glisse-panel') !== panel) {
      surface.style.opacity = '0';
      return;
    }
    const bounds = panel.getBoundingClientRect();
    const item = row.getBoundingClientRect();
    const scaleX = panel.hasAttribute('data-morphing') && bounds.width ? panel.offsetWidth / bounds.width : 1;
    const scaleY = panel.hasAttribute('data-morphing') && bounds.height ? panel.offsetHeight / bounds.height : 1;
    surface.style.width = item.width * scaleX + 'px';
    surface.style.height = item.height * scaleY + 'px';
    surface.style.transform = `translate(${(item.left - bounds.left) * scaleX + panel.scrollLeft}px, ${(item.top - bounds.top) * scaleY + panel.scrollTop}px)`;
    surface.style.opacity = '1';
  };
  const progress = useRef(0);
  useLayoutEffect(() => {
    const panel = plate.current?.parentElement;
    if (!panel || !document.documentElement.clientWidth || !window.matchMedia) {
      finishExit?.();
      return;
    }
    const from = progress.current;
    const to = leaving ? 0 : 1;
    if (from === to || !panel.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      progress.current = to;
      if (!finishExit) return;
      // Hosts restore focus on the next frame, even when motion is disabled.
      const frame = requestAnimationFrame(finishExit);
      return () => cancelAnimationFrame(frame);
    }
    // Wait for the host's layout effect to place the panel before measuring its anchor.
    let animation: Animation | undefined;
    panel.style.opacity = String(from);
    panel.setAttribute('data-morphing', '');
    const frame = requestAnimationFrame(() => {
      const rect = panel.getBoundingClientRect();
      const anchor = anchorRef?.current?.getBoundingClientRect() ?? rect;
      const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));
      const width = Math.min(anchor.width, rect.width);
      const height = Math.min(anchor.height, rect.height);
      const left = clamp(anchor.left - rect.left, rect.width - width);
      const top = clamp(anchor.top - rect.top, rect.height - height);
      const sx = rect.width ? width / rect.width : 1;
      const sy = rect.height ? height / rect.height : 1;
      // Animate independent scale so the host's positioning transform stays intact.
      panel.style.transformOrigin = `${sx < 1 ? left / (1 - sx) : 0}px ${sy < 1 ? top / (1 - sy) : 0}px`;
      const keyframe = (value: number) => ({
        opacity: value, scale: `${sx + (1 - sx) * value} ${sy + (1 - sy) * value}`,
      });
      animation = panel.animate([keyframe(from), keyframe(to)], {
        duration: 180 * Math.abs(to - from), easing: 'cubic-bezier(.333, 0, .667, 1)', fill: 'both',
      });
      animation.onfinish = () => {
        progress.current = to;
        panel.style.opacity = leaving ? '0' : '';
        panel.removeAttribute('data-morphing');
        animation?.cancel();
        animation = undefined;
        finishExit?.();
      };
    });
    return () => {
      cancelAnimationFrame(frame);
      if (animation) {
        const fraction = animation.effect?.getComputedTiming().progress ?? 0;
        progress.current = from + (to - from) * fraction;
        animation.onfinish = null;
        animation.cancel();
      }
      panel.removeAttribute('data-morphing');
      panel.style.removeProperty('opacity');
      panel.style.removeProperty('transform-origin');
    };
  }, [anchorRef, leaving, finishExit]);
  return <div {...props} ref={ref} data-corner-shape="native" data-af-glass-optics="frosted" className={`timer-glisse-panel${highlightSelection ? ' timer-menu-selection' : ''} ${className ?? ''}`}
    onPointerMove={event => { if (event.pointerType !== 'touch') highlight(event.currentTarget, event.target); onPointerMove?.(event); }}
    onFocus={event => { highlight(event.currentTarget, event.target); onFocus?.(event); }}
    onPointerLeave={event => { highlight(event.currentTarget, null); onPointerLeave?.(event); }}
    onScrollCapture={event => { highlight(event.currentTarget, null); props.onScrollCapture?.(event); }}
    inert={leaving || undefined} aria-hidden={leaving || props['aria-hidden']}>
    <span aria-hidden="true" ref={plate} className="lg-menu-plate timer-menu-highlight" />
    <InsideMenu.Provider value={true}>{children}</InsideMenu.Provider>
  </div>;
}
