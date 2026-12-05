'use client';

import { Glass } from '@app-foundation/ui-controls/glisse';
import { animateGlassMorph } from '@app-foundation/ui-controls/glass-morph';
import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ComponentPropsWithRef, type RefObject, type ReactNode } from 'react';
import './timer-menu-surface.css';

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
export function TimerMenuSurface({ children, className, ref, anchorRef, onScroll, onPointerMove, onPointerLeave, onFocus, ...props }: ComponentPropsWithRef<'div'> & {
  anchorRef?: RefObject<HTMLElement | null>;
}) {
  const finishExit = useContext(FinishExit);
  const leaving = Boolean(finishExit);
  const layer = useRef<HTMLDivElement>(null);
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
    const scaleX = panel.style.scale && bounds.width ? panel.offsetWidth / bounds.width : 1;
    const scaleY = panel.style.scale && bounds.height ? panel.offsetHeight / bounds.height : 1;
    surface.style.width = item.width * scaleX + 'px';
    surface.style.height = item.height * scaleY + 'px';
    surface.style.transform = `translate(${(item.left - bounds.left) * scaleX + panel.scrollLeft}px, ${(item.top - bounds.top) * scaleY + panel.scrollTop}px)`;
    surface.style.opacity = '1';
  };
  const progress = useRef(0);
  useLayoutEffect(() => {
    const panel = layer.current?.parentElement;
    if (!panel || !document.documentElement.clientWidth || !window.matchMedia) {
      finishExit?.();
      return;
    }
    // Wait for the host's layout effect to place the panel before measuring its anchor.
    let cancel: (() => void) | undefined;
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
      // Grow the actual glass panel from its anchor so the browser paints its contour.
      panel.style.transformOrigin = `${sx < 1 ? left / (1 - sx) : 0}px ${sy < 1 ? top / (1 - sy) : 0}px`;
      cancel = animateGlassMorph(progress.current, leaving ? 0 : 1, value => {
        progress.current = value;
        panel.style.opacity = value === 1 ? '' : String(value);
        panel.style.scale = value === 1 ? '' : `${sx + (1 - sx) * value} ${sy + (1 - sy) * value}`;
        if (value === 0 && leaving) finishExit?.();
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      cancel?.();
      panel.style.removeProperty('scale');
      panel.style.removeProperty('transform-origin');
    };
  }, [anchorRef, leaving, finishExit]);
  return <div {...props} ref={ref} className={`timer-glisse-panel ${className ?? ''}`}
    onPointerMove={event => { if (event.pointerType !== 'touch') highlight(event.currentTarget, event.target); onPointerMove?.(event); }}
    onFocus={event => { highlight(event.currentTarget, event.target); onFocus?.(event); }}
    onPointerLeave={event => { highlight(event.currentTarget, null); onPointerLeave?.(event); }}
    onScrollCapture={event => { highlight(event.currentTarget, null); props.onScrollCapture?.(event); }}
    onScroll={event => {
      if (layer.current) layer.current.style.translate = `0 ${event.currentTarget.scrollTop}px`;
      onScroll?.(event);
    }}
    inert={leaving || undefined} aria-hidden={leaving || props['aria-hidden']}>
    <div className="timer-glisse-material" ref={layer} aria-hidden="true">
      <Glass className="lg-menu-surface" />
    </div>
    <span aria-hidden="true" ref={plate} className="lg-menu-plate timer-menu-highlight" />
    <InsideMenu.Provider value={true}>{children}</InsideMenu.Provider>
  </div>;
}
