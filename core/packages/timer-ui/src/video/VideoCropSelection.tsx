'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { videoCropBounds } from './crop-bounds';
import { untransformVideoPoint, type NormalizedRect, type VideoImageTransform } from './VideoImageTools';
import './video-tools.css';

type Point = { x: number; y: number };
type Bounds = ReturnType<typeof videoCropBounds>;

function selectionPoint(event: PointerEvent<HTMLDivElement>, transform?: VideoImageTransform): Point {
  const rect = event.currentTarget.getBoundingClientRect();
  const [x, y] = untransformVideoPoint((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height, transform);
  return { x, y };
}

function place(x: number, y: number, width: number, height: number): Bounds {
  const left = Math.min(1 - width, Math.max(0, x));
  const top = Math.min(1 - height, Math.max(0, y));
  return { left, top, right: left + width, bottom: top + height };
}

export function VideoCropSelection({ onSelect, onCancel, hint, transform, selection, onPick, onAdjust }: {
  selection?: NormalizedRect;
  onPick?: (x: number, y: number) => void;
  onAdjust?: (rect: NormalizedRect) => void;
  hint: string;
  /** Use only when the selection layer itself shares the video's CSS transform. */
  transform?: VideoImageTransform;
  onSelect: (bounds: Bounds) => void;
  onCancel: () => void;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  const start = useRef<{ point: Point; handle?: string; move: boolean } | null>(null);
  const current = selection && place(selection.x, selection.y, selection.width, selection.height);
  useEffect(() => {
    const element = overlay.current;
    if (!element || !selection || !onAdjust) return;
    function zoom(event: WheelEvent) {
      if (!selection || !onAdjust || start.current) return;
      event.preventDefault();
      event.stopPropagation();
      const { x, y, width, height } = selection;
      const scale = Math.min(1 / Math.max(width, height), Math.max(.01 / Math.min(width, height),
        Math.exp(Math.max(-100, Math.min(100, event.deltaY)) * .003)));
      const { left, top } = place(x + width * (1 - scale) / 2, y + height * (1 - scale) / 2, width * scale, height * scale);
      onAdjust({ x: left, y: top, width: width * scale, height: height * scale });
    }
    element.addEventListener('wheel', zoom, { passive: false });
    return () => element.removeEventListener('wheel', zoom);
  }, [selection, onAdjust]);
  function dragBounds(drag: NonNullable<typeof start.current>, point: Point) {
    if (current && drag.handle) {
      return videoCropBounds({ x: drag.handle.includes('w') ? current.right : current.left,
        y: drag.handle.includes('n') ? current.bottom : current.top }, point);
    }
    if (selection && drag.move) {
      return place(selection.x + point.x - drag.point.x, selection.y + point.y - drag.point.y,
        selection.width, selection.height);
    }
    return videoCropBounds(drag.point, point);
  }
  const [bounds, setBounds] = useState<Bounds | null>(null);
  useEffect(() => {
    function cancelWithEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      // Consume Escape before a containing review dialog handles it on window.
      event.preventDefault();
      onCancel();
    }
    document.addEventListener('keydown', cancelWithEscape);
    return () => document.removeEventListener('keydown', cancelWithEscape);
  }, [onCancel]);

  function clearSelection() {
    start.current = null;
    setBounds(null);
  }

  const display = bounds ?? current;
  return <div ref={overlay} className="video-crop-overlay" role="group" aria-label={hint}
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0) return;
      const point = selectionPoint(event, transform);
      start.current = { point, handle: (event.target as HTMLElement).dataset.handle,
        move: !!current && point.x >= current.left && point.x <= current.right && point.y >= current.top && point.y <= current.bottom };
      event.currentTarget.setPointerCapture(event.pointerId);
      event.preventDefault();
    }}
    onPointerMove={event => {
      if (event.isPrimary && start.current) setBounds(dragBounds(start.current, selectionPoint(event, transform)));
    }}
    onPointerUp={event => {
      if (!event.isPrimary || !start.current) return;
      const point = selectionPoint(event, transform);
      const drag = start.current;
      const next = dragBounds(drag, point);
      clearSelection();
      if (onPick && Math.hypot((point.x - drag.point.x) * event.currentTarget.clientWidth,
        (point.y - drag.point.y) * event.currentTarget.clientHeight) < 5) {
        if (!drag.handle) onPick(point.x, point.y);
        return;
      }
      if (next.right - next.left >= 0.01 && next.bottom - next.top >= 0.01) onSelect(next);
    }}
    onLostPointerCapture={clearSelection}>
    {display && <div className="video-crop-selection" data-adjustable={!!selection || undefined} style={{
      top: `${display.top * 100}%`, left: `${display.left * 100}%`,
      right: `${(1 - display.right) * 100}%`, bottom: `${(1 - display.bottom) * 100}%`,
    }}>
      {selection && ['nw', 'ne', 'sw', 'se'].map(handle => <span key={handle} data-handle={handle}
        style={{ left: handle.includes('w') ? 0 : '100%', top: handle.includes('n') ? 0 : '100%', cursor: handle + '-resize' }} />)}
    </div>}
  </div>;
}
