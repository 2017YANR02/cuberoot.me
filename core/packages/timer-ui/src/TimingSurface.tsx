/**
 * Shared presentation-only timing canvas for the website and Capacitor App.
 *
 * Timing, scrambles, persistence, routing and native capabilities remain in
 * their host adapters. This component owns only the common DOM structure and
 * state-driven presentation contract.
 */

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { shouldIgnoreTimerTarget } from './useGestureWheel';

export interface TimingSurfaceProps {
  phase: 'idle' | 'inspecting' | 'holding' | 'ready' | 'running' | 'stopped';
  colorClass: string;
  /** Shared mode layouts own readout scale, scramble placement and spacing. */
  layout?: 'default' | 'solo' | 'net' | 'local';
  fontScale?: number;
  fontSize?: string;
  digits: ReactNode;
  digitsRef?: RefObject<HTMLDivElement | null>;
  surfaceRef: RefObject<HTMLDivElement | null>;
  scrambleSlot?: ReactNode;
  /** Keep the scramble above the centered readout without moving other slots. */
  scrambleAbove?: boolean;
  cornerSlot?: ReactNode;
  /** Content below the cube, outside its fixed-size rendering frame. */
  cubeFooter?: ReactNode;
  /** Natural aspect of a preview filling the shared corner frame. */
  cornerAspect?: number;
  /** Solo's footer owns the preview only when its container has room. */
  previewHost?: HTMLElement | null;
  children?: ReactNode;
  digitsCorner?: ReactNode;
  readoutLabel?: ReactNode;
  className?: string;
  interactive?: boolean;
  ariaLabel?: string;
  onContextMenu?: (event: ReactMouseEvent<HTMLDivElement>) => void;
  onMouseDown?: (event: ReactMouseEvent<HTMLDivElement>) => void;
  onMouseUp?: (event: ReactMouseEvent<HTMLDivElement>) => void;
  onPointerCancel?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerDown?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp?: (event: ReactPointerEvent<HTMLDivElement>) => void;
}

export default function TimingSurface({
  phase,
  colorClass,
  layout = 'default',
  fontScale = 1,
  fontSize = `min(calc(${layout === 'local' ? 'clamp(40px, 8vw, 80px)' : 'clamp(48px, 10vw, 132px)'} * ${fontScale}), var(--timer-readout-max-size, 1000px))`,
  digits,
  digitsRef,
  surfaceRef,
  scrambleSlot,
  scrambleAbove: placeScrambleAbove = false,
  cornerSlot,
  cubeFooter,
  cornerAspect,
  previewHost,
  children,
  digitsCorner,
  readoutLabel,
  className,
  interactive = false,
  ariaLabel,
  onContextMenu,
  onMouseDown,
  onMouseUp,
  onPointerCancel,
  onPointerDown,
  onPointerUp,
}: TimingSurfaceProps) {
  const sharedLayout = layout !== 'default';
  const scrambleAbove = sharedLayout || placeScrambleAbove;
  const running = phase === 'running';
  const coreRef = useRef<HTMLDivElement>(null);
  const readoutWrapRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLDivElement>(null);
  const [previewDocked, setPreviewDocked] = useState(false);
  useLayoutEffect(() => {
    if (!previewHost || typeof ResizeObserver === 'undefined') return;
    const update = () => setPreviewDocked(getComputedStyle(previewHost).getPropertyValue('--timer-preview-docked').trim() === '1');
    const observer = new ResizeObserver(update);
    observer.observe(previewHost);
    if (previewHost.parentElement?.parentElement) observer.observe(previewHost.parentElement.parentElement);
    update();
    return () => observer.disconnect();
  }, [previewHost]);
  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    // On Apple touch devices the whole solo stage accepts a timing press,
    // including the empty space outside the inner canvas.
    const stage = layout === 'solo' && window.CSS?.supports?.('-webkit-touch-callout', 'none')
      ? surface.closest<HTMLElement>('.timer-solo-main') : null;
    const listenerRoot = stage ?? surface;
    const preventDefault = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('.timer-quick-keys, .timer-manual-trigger')) return;
      if (!target.closest('.timer-display')) {
        if (!stage || shouldIgnoreTimerTarget(target) || stage.closest('[data-layout-editing]')) return;
        if (event.type === 'touchstart') {
          const scramble = target.closest('.timing-surface-scramble-top');
          if (scramble && scramble.scrollHeight > scramble.clientHeight) return;
          if (stage.scrollHeight > stage.clientHeight && getComputedStyle(stage).overflowY === 'auto') return;
        }
      }
      event.preventDefault();
    };
    listenerRoot.addEventListener('touchstart', preventDefault, { passive: false });
    listenerRoot.addEventListener('selectstart', preventDefault);
    listenerRoot.addEventListener('contextmenu', preventDefault);
    return () => {
      listenerRoot.removeEventListener('touchstart', preventDefault);
      listenerRoot.removeEventListener('selectstart', preventDefault);
      listenerRoot.removeEventListener('contextmenu', preventDefault);
    };
  }, [layout, surfaceRef]);
  useLayoutEffect(() => {
    const core = coreRef.current;
    const readout = readoutRef.current;
    if (!core || !readout) return;
    let frame: number | null = null;
    const fit = () => {
      frame = null;
      if (scrambleAbove) {
        surfaceRef.current?.style.setProperty('--timer-readout-height', `${core.getBoundingClientRect().height}px`);
      }
      const previous = Number(readout.style.getPropertyValue('--timer-readout-fit')) || 1;
      const measuredWidth = readout.getBoundingClientRect().width;
      const naturalWidth = measuredWidth / previous;
      // Leave one CSS pixel per side for fractional glyph/layout rounding.
      // Only the side-preview grid gives the wrapper an independent column
      // width. In ordinary flow it is content-sized, so using it as the limit
      // would shrink the readout again on each observer notification.
      const split = getComputedStyle(core).getPropertyValue('--timer-readout-side-preview').trim() === '1';
      const columnWidth = split ? readoutWrapRef.current?.clientWidth : 0;
      const available = Math.max(0, Math.min(core.clientWidth, columnWidth || Infinity) - 2);
      if (naturalWidth <= 0 || available <= 0) return;
      // Font layout rounds individual glyph/span widths to subpixels. Chasing
      // that noise can alternate fit ratios forever, triggering one observer
      // and layout per frame even for a stopped timer. This tolerance is well
      // inside the two-pixel safety margin and does not hide any digit.
      if (Math.abs(Math.min(naturalWidth, available) - measuredWidth) <= 0.25) return;
      // Retain the host's chosen font/size; shrink only if the complete time
      // would overflow. Undo the previous fit when measuring so the readout
      // can also grow again after rotation or returning to a shorter time.
      const next = Math.floor(Math.min(1, available / naturalWidth) * 1_000_000) / 1_000_000;
      if (Math.abs(next - previous) > 0.000001) readout.style.setProperty('--timer-readout-fit', String(next));
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (frame === null) frame = requestAnimationFrame(fit);
    });
    // Actual width changes (digit count, font loading, viewport) drive fitting,
    // not every timer tick. A same-width 12.34 → 12.35 causes no layout work.
    observer.observe(core);
    observer.observe(readout);
    if (readoutWrapRef.current) observer.observe(readoutWrapRef.current);
    return () => {
      observer.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [scrambleAbove]);
  const preview = cornerSlot && <div className="timing-surface-cube surface-chrome">
    {sharedLayout
      ? <div className="timing-surface-cube-frame"
          style={cornerAspect !== undefined && Number.isFinite(cornerAspect) && cornerAspect > 0
            ? { '--timer-cube-aspect': cornerAspect } as CSSProperties
            : undefined}>{cornerSlot}</div>
      : cornerSlot}
    {cubeFooter}
  </div>;
  return (
    <div
      ref={surfaceRef}
      aria-label={ariaLabel}
      className={`timing-surface${sharedLayout ? ` timing-surface--${layout}` : ''}${scrambleAbove ? ' timing-surface--scramble-above' : ''}${running ? ' surface--running' : ''}${className ? ` ${className}` : ''}`}
      data-timer-pad={interactive ? '' : undefined}
      data-cube-preview={cornerSlot ? '' : undefined}
      onContextMenu={onContextMenu}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      onPointerCancel={onPointerCancel}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
    >
      {scrambleAbove && scrambleSlot && <div className="timing-surface-scramble timing-surface-scramble-top surface-chrome">{scrambleSlot}</div>}
      <div className="timing-surface-core" ref={coreRef}>
        {readoutLabel}
        <div className="timer-display-wrap" ref={readoutWrapRef}>
          <div
            ref={digitsRef}
            className={`timer-display ${colorClass}`}
            style={{ fontSize }}
          >
            <div className="timer-display-value" ref={readoutRef}>{digits}</div>
          </div>
          {digitsCorner && <div className="timer-display-corner surface-chrome">{digitsCorner}</div>}
        </div>
        <div className="timing-surface-sub">
          {children}
          {!scrambleAbove && scrambleSlot && <div className="timing-surface-scramble surface-chrome">{scrambleSlot}</div>}
          {previewDocked && previewHost ? createPortal(preview, previewHost) : preview}
        </div>
      </div>
    </div>
  );
}
