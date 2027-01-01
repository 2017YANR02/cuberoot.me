'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { X } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';

const FILMSTRIP_DRAG_THRESHOLD_PX = 20;
const DEFAULT_TOOLBAR_HEIGHT = 48;

interface Props {
  position: number;
  total: number;
  buffered: number;
  step: number;
  time: string;
  currentTime: string;
  playButton: ReactNode;
  filmstrip?: ReactNode;
  seekMarkers?: ReactNode;
  trimHandles?: ReactNode;
  renderSeekPreview?: (position: number) => ReactNode;
  children?: ReactNode;
  onSeek: (position: number) => void;
}

export function VideoSeekBar({ position, total, buffered, step, time, currentTime, playButton, filmstrip, seekMarkers, trimHandles, renderSeekPreview, onSeek, children }: Props) {
  const t = useT();
  const range = useRef<HTMLInputElement>(null);
  const toolbarClip = useRef<HTMLDivElement>(null);
  const [toolbarHeight, setToolbarHeight] = useState(DEFAULT_TOOLBAR_HEIGHT);
  const hasFilmstrip = !!filmstrip;
  useLayoutEffect(() => {
    const toolbar = toolbarClip.current?.firstElementChild;
    if (!toolbar || !hasFilmstrip) return;
    const measure = () => {
      const height = toolbar.getBoundingClientRect().height;
      if (height > 0) setToolbarHeight(height);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(toolbar);
    return () => observer.disconnect();
  }, [hasFilmstrip]);

  const drag = useRef<{ id: number; x: number; y: number; threshold?: number; initial: number; reveal: number; last: number; rail: boolean } | null>(null);
  const [reveal, setReveal] = useState(0);
  const [visited, setVisited] = useState(false);
  const value = Math.max(0, Math.min(total, position));

  const [hoverPosition, setHoverPosition] = useState<number | null>(null);
  function positionAt(fraction: number) {
    return fraction === 1 ? total : Math.min(total, Math.round(fraction * total / step) * step);
  }

  function updateHover(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || !total) return;
    if ((seekMarkers && !hasFilmstrip && event.buttons) ||
      (trimHandles && (event.target as Element).closest('.video-timeline-edges'))) {
      setHoverPosition(null);
      return;
    }
    const rail = event.currentTarget;
    const { left, width } = rail.getBoundingClientRect();
    if (width > 0) {
      const fraction = Math.max(0, Math.min(1, (event.clientX - left) / width));
      if (renderSeekPreview) setHoverPosition(positionAt(fraction));
      rail.style.setProperty('--hover-position', `${fraction * 100}%`);
    }
  }

  function track(event: PointerEvent<HTMLElement>) {
    const active = drag.current;
    if (!active || event.pointerId !== active.id) return;
    const bounds = range.current!.getBoundingClientRect();
    if (bounds.width > 0) {
      const fraction = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
      const next = positionAt(fraction);
      if (next !== active.last) {
        active.last = next;
        onSeek(next);
      }
    }
    if (active.rail && filmstrip) {
      const dy = active.y - event.clientY;
      const dx = Math.abs(event.clientX - active.x);
      if (active.threshold === undefined) {
        if (Math.max(dx, Math.abs(dy)) < 3) return;
        active.threshold = dx > Math.abs(dy) ? FILMSTRIP_DRAG_THRESHOLD_PX : 0;
      }
      const beyondThreshold = Math.sign(dy) * Math.max(0, Math.abs(dy) - active.threshold);
      active.reveal = Math.min(1, Math.max(0, active.initial + beyondThreshold / toolbarHeight));
      if (active.reveal > 0) setVisited(true);
      setReveal(active.reveal);
    }
  }

  function start(event: PointerEvent<HTMLElement>, rail: boolean) {
    if (!total || event.button !== 0 || event.isPrimary === false || drag.current) return;
    event.preventDefault();
    event.stopPropagation();
    range.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, initial: reveal, reveal, last: -1, rail };
    track(event);
  }

  function finish(event: PointerEvent<HTMLElement>) {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    if (event.type === 'pointerup') track(event);
    setReveal(event.type === 'pointerup' ? Number(active.reveal >= 0.5) : active.initial);
    drag.current = null;
  }

  function close() {
    setReveal(0);
    range.current?.focus({ preventScroll: true });
  }

  const tracking = { onPointerMove: track, onPointerUp: finish, onPointerCancel: finish, onLostPointerCapture: finish };
  return <>
    <div className="video-scrubber" data-expanded={reveal > 0} data-has-filmstrip={!!filmstrip} style={{
      '--filmstrip-height': `${2 * toolbarHeight}px`,
      '--played': `${total ? value / total * 100 : 0}%`,
      '--buffered': `${total ? Math.min(1, buffered / total) * 100 : 0}%`,
    } as CSSProperties} onKeyDown={event => {
      if (event.key === 'Escape' && reveal > 0) { event.stopPropagation(); close(); }
    }}>
      {reveal === 1 && <div className="video-scrubber-actions">
        {playButton}
        <button type="button" className="lesson-video-button lesson-video-icon"
          aria-label={t('收起缩略图', 'Collapse thumbnails')} onClick={close}><X aria-hidden /></button>
      </div>}
      {hasFilmstrip && reveal === 0 && seekMarkers}
      <div className="lesson-video-progress"
        onPointerEnter={updateHover} onPointerMove={updateHover} onPointerLeave={() => setHoverPosition(null)}>
        {/* Inline editing overlays share the rail's hover position and preview. */}
        {!hasFilmstrip && seekMarkers}
        {trimHandles}
        {reveal === 0 && hoverPosition !== null && renderSeekPreview?.(hoverPosition)}
        <span className="video-progress-preview" aria-hidden />
        {reveal > 0 && <span className="video-scrubber-time lesson-video-time" aria-hidden
          style={{ '--time-width': `${currentTime.length}ch` } as CSSProperties}>{currentTime}</span>}
        <input ref={range} className="lesson-video-range" type="range" aria-label={t('播放进度', 'Playback position')} aria-valuetext={time} aria-keyshortcuts={filmstrip ? 'Enter Escape' : undefined}
          min={0} max={total || 1} step={step} value={value} disabled={!total}
          onChange={event => onSeek(event.currentTarget.valueAsNumber)} onPointerDown={event => start(event, true)} {...tracking}
          onKeyDown={event => {
            if (filmstrip && event.key === 'Enter') {
              event.preventDefault();
              event.stopPropagation();
              setVisited(true);
              setReveal(reveal ? 0 : 1);
            }
          }} />
      </div>
      {filmstrip && visited && <div className="video-scrubber-reveal" inert={reveal === 0}
        style={{ gridTemplateRows: `${reveal}fr`, opacity: reveal }}>
        <div className="video-scrubber-clip">
          <div className="video-scrubber-frames" onPointerDown={event => {
            if (!(event.target as Element).closest('.video-timeline-trimmer,button')) start(event, false);
          }} {...tracking}>
            {filmstrip}
          </div>
        </div>
      </div>}
    </div>
    {children && <div className="video-toolbar-reveal" style={{ gridTemplateRows: `${1 - reveal}fr` }} inert={reveal === 1}>
      <div ref={toolbarClip} className="video-toolbar-clip">{children}</div>
    </div>}
  </>;
}
