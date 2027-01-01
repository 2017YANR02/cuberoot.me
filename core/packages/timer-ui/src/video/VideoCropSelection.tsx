'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { videoCropBounds } from './crop-bounds';
import { untransformVideoPoint, type VideoImageTransform } from './VideoImageTools';
import './video-tools.css';

type Point = { x: number; y: number };
type Bounds = ReturnType<typeof videoCropBounds>;

function selectionPoint(event: PointerEvent<HTMLDivElement>, transform?: VideoImageTransform): Point {
  const rect = event.currentTarget.getBoundingClientRect();
  const [x, y] = untransformVideoPoint((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height, transform);
  return { x, y };
}

export function VideoCropSelection({ onSelect, onCancel, hint, transform }: {
  hint: string;
  /** Use only when the selection layer itself shares the video's CSS transform. */
  transform?: VideoImageTransform;
  onSelect: (bounds: Bounds) => void;
  onCancel: () => void;
}) {
  const start = useRef<Point | null>(null);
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

  return <div className="video-crop-overlay" role="group" aria-label={hint}
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0) return;
      start.current = selectionPoint(event, transform);
      event.currentTarget.setPointerCapture(event.pointerId);
      event.preventDefault();
    }}
    onPointerMove={event => {
      if (event.isPrimary && start.current) setBounds(videoCropBounds(start.current, selectionPoint(event, transform)));
    }}
    onPointerUp={event => {
      if (!event.isPrimary || !start.current) return;
      const next = videoCropBounds(start.current, selectionPoint(event, transform));
      clearSelection();
      if (next.right - next.left >= 0.01 && next.bottom - next.top >= 0.01) onSelect(next);
    }}
    onLostPointerCapture={clearSelection}>
    {bounds && <div className="video-crop-selection" style={{
      top: `${bounds.top * 100}%`, left: `${bounds.left * 100}%`,
      right: `${(1 - bounds.right) * 100}%`, bottom: `${(1 - bounds.bottom) * 100}%`,
    }} />}
  </div>;
}
