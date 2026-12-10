'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import type { TeacherMediaPosition } from '@cuberoot/shared/platform';
import { useT } from '@/hooks/useT';
import { teacherMediaRatio } from '@/lib/teacher-bento-media';

export function TeacherMediaSeparator({ onChange, mediaPosition, mediaRatio }: {
  onChange: (ratio?: number) => void; mediaPosition?: TeacherMediaPosition; mediaRatio?: number;
}) {
  const t = useT();
  const separator = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ pointer: number; ratio: number; moved: boolean }>(null);
  const [position, setPosition] = useState<TeacherMediaPosition>('top');
  const [ratio, setRatio] = useState(.5);
  const [dragging, setDragging] = useState(false);
  const horizontal = position === 'top' || position === 'bottom';
  const reversed = position === 'bottom' || position === 'right';

  useLayoutEffect(() => {
    const handle = separator.current;
    const card = handle?.parentElement;
    const media = card?.querySelector('.teacher-card-media');
    if (!handle || !card || !media) return;
    const measure = () => {
      if (card.closest('[data-measuring]')) return;
      const side = getComputedStyle(card).getPropertyValue('--card-slot-position').trim() as TeacherMediaPosition;
      const bounds = card.getBoundingClientRect();
      const image = media.getBoundingClientRect();
      const stacked = side === 'top' || side === 'bottom';
      const length = stacked ? bounds.height : bounds.width;
      if (!length || !side) return;
      const boundary = side === 'top' ? image.bottom - bounds.top : side === 'bottom' ? image.top - bounds.top
        : side === 'left' ? image.right - bounds.left : image.left - bounds.left;
      handle.style.setProperty('--slot-boundary', `${boundary / length * 100}%`);
      setPosition(side);
      if (!gesture.current) {
        // A narrow column may visually cap the media without changing its saved preference.
        setRatio(mediaRatio ?? teacherMediaRatio((stacked ? image.height : image.width) / length));
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    observer.observe(media);
    return () => observer.disconnect();
  }, [mediaPosition, mediaRatio]);

  const finish = (card: HTMLElement | null, commit: boolean) => {
    const current = gesture.current;
    if (!current) return;
    gesture.current = null;
    card?.style.removeProperty('--card-media-live-ratio');
    setDragging(false);
    if (commit && current.moved) onChange(current.ratio);
  };
  const percentage = Math.round(ratio * 100);
  return <div ref={separator} className="teacher-media-separator" role="separator" tabIndex={0}
    aria-label={t('图片占比', 'Image proportion')} aria-orientation={horizontal ? 'horizontal' : 'vertical'}
    aria-valuemin={25} aria-valuemax={75} aria-valuenow={percentage} aria-valuetext={`${percentage}%`}
    data-axis={horizontal ? 'block' : 'inline'} data-dragging={dragging || undefined}
    onPointerDown={event => {
      if (event.button !== 0 || gesture.current) return;
      event.preventDefault();
      event.stopPropagation();
      gesture.current = { pointer: event.pointerId, ratio, moved: false };
      event.currentTarget.focus({ preventScroll: true });
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }}
    onPointerMove={event => {
      const current = gesture.current;
      const card = event.currentTarget.parentElement;
      if (!current || current.pointer !== event.pointerId || !card) return;
      event.preventDefault();
      event.stopPropagation();
      const bounds = card.getBoundingClientRect();
      const fraction = horizontal ? (event.clientY - bounds.top) / bounds.height : (event.clientX - bounds.left) / bounds.width;
      current.ratio = teacherMediaRatio(reversed ? 1 - fraction : fraction, true);
      current.moved = true;
      card.style.setProperty('--card-media-live-ratio', `${current.ratio * 100}%`);
      setRatio(current.ratio);
    }}
    onPointerUp={event => {
      if (gesture.current?.pointer !== event.pointerId) return;
      event.preventDefault();
      event.stopPropagation();
      finish(event.currentTarget.parentElement, true);
    }}
    onLostPointerCapture={event => finish(event.currentTarget.parentElement, false)}
    onPointerCancel={event => finish(event.currentTarget.parentElement, false)}
    onDoubleClick={event => { event.preventDefault(); event.stopPropagation(); onChange(undefined); }}
    onKeyDown={event => {
      const before = horizontal ? 'ArrowUp' : 'ArrowLeft';
      const after = horizontal ? 'ArrowDown' : 'ArrowRight';
      if (event.key !== before && event.key !== after && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      event.stopPropagation();
      const next = event.key === 'Home' ? .25 : event.key === 'End' ? .75
        : teacherMediaRatio(ratio + (event.key === after ? .05 : -.05) * (reversed ? -1 : 1));
      if (next !== ratio) { setRatio(next); onChange(next); }
    }}>
    <span aria-hidden /><output aria-hidden>{percentage}%</output>
  </div>;
}
