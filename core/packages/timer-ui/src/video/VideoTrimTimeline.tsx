'use client';

import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './trim-timeline.css';

export type VideoTimelineEdge = 'left' | 'right' | 'seek';
type Drag = { side: VideoTimelineEdge; startX: number; startVal: number };

type TrimProps = {
  total: number;
  start: number;
  end: number;
  step?: number;
  onTrim: (edge: 'left' | 'right', value: number) => void;
  onTrimDragChange?: (dragging: boolean) => void;
  labels: { start: string; end: string };
} & ({
  // Only the two boundaries are interactive here. The player owns seeking.
  rail: true;
  times: { start: string; end: string };
} | {
  rail?: false;
  labels: { start: string; end: string; seek: string };
  position: number;
  timeLabel: string;
  thumbnails: ReactNode;
  children?: ReactNode;
  trackRef?: RefObject<HTMLDivElement | null>;
  playheadRef?: RefObject<HTMLDivElement | null>;
  tooltipRef?: RefObject<HTMLSpanElement | null>;
  onSeek: (value: number) => void;
  onDragStart?: (drag: Drag) => void;
});

export function VideoTrimTimeline(props: TrimProps) {
  const { total, start, end, onTrim, labels, step = 1 } = props;
  const fallbackRef = useRef<HTMLDivElement>(null);
  const track = props.rail ? fallbackRef : props.trackRef ?? fallbackRef;
  const drag = useRef<(Drag & { pointer: number; onTrimDragChange?: TrimProps['onTrimDragChange'] }) | null>(null);
  // A handle removed during a drag won't receive lostpointercapture.
  useEffect(() => () => drag.current?.onTrimDragChange?.(false), []);
  const percentage = (value: number) => total > 0 ? value * 100 / total : 0;
  const clamp = (value: number, from: number, to: number) => Math.min(to, Math.max(from, value));
  const snap = (value: number) => Math.round(value / step) * step;

  function setValue(side: VideoTimelineEdge, value: number) {
    if (side === 'seek') {
      if (!props.rail) props.onSeek(clamp(value, start, end));
    } else onTrim(side, clamp(value, 0, total));
  }

  function begin(event: PointerEvent<HTMLDivElement>, side: VideoTimelineEdge, startVal: number) {
    const bounds = track.current?.getBoundingClientRect();
    if (!total || !bounds?.width || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    event.stopPropagation();
    const { clientX, pointerId } = event;
    // The transparent handle hit areas overlap for very short selections.
    // Pick the nearest boundary, independent of which handle stacks on top.
    if (side !== 'seek') {
      side = (clientX - bounds.left) / bounds.width * total <= (start + end) / 2 ? 'left' : 'right';
      startVal = side === 'left' ? start : end;
    }
    const value = side === 'seek' ? clamp(snap((clientX - bounds.left) / bounds.width * total), start, end) : startVal;
    if (side === 'seek') setValue(side, value);
    else if (props.rail) onTrim(side, value);
    const next = { side, startX: clientX, startVal: value };
    if (!props.rail && props.onDragStart) props.onDragStart(next);
    else {
      const onTrimDragChange = side === 'seek' ? undefined : props.onTrimDragChange;
      drag.current = { ...next, pointer: pointerId, onTrimDragChange };
      event.currentTarget.setPointerCapture(pointerId);
      onTrimDragChange?.(true);
    }
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    const bounds = track.current?.getBoundingClientRect();
    if (!active || active.pointer !== event.pointerId || !bounds?.width) return;
    const value = active.side === 'seek' ? (event.clientX - bounds.left) * total / bounds.width
      : active.startVal + (event.clientX - active.startX) * total / bounds.width;
    setValue(active.side, snap(value));
  }

  function control(side: VideoTimelineEdge, value: number, label: string, min: number, max: number) {
    return {
      role: 'slider',
      tabIndex: total > 0 ? 0 : -1,
      'aria-label': label,
      'aria-valuemin': min,
      'aria-valuemax': max,
      'aria-valuenow': value,
      'aria-disabled': total <= 0,
      onPointerDown: (event: PointerEvent<HTMLDivElement>) => begin(event, side, value),
      onPointerMove: move,
      onLostPointerCapture: (event: PointerEvent<HTMLDivElement>) => {
        if (drag.current?.pointer !== event.pointerId) return;
        drag.current.onTrimDragChange?.(false);
        drag.current = null;
      },
      onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (!total) return;
        const next = { ArrowLeft: value - step, ArrowDown: value - step, ArrowRight: value + step,
          ArrowUp: value + step, Home: min, End: max }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        setValue(side, clamp(next, min, max));
      },
    };
  }

  if (props.rail) {
    const edgeStyle = (frame: number) => ({
      left: `${percentage(frame)}%`, '--time-label-shift': `${-percentage(frame)}%`,
    } as CSSProperties);
    return <div className="video-timeline-edges" ref={track}>
      <div {...control('left', start, labels.start, 0, Math.max(0, end - step))}
        style={edgeStyle(start)} aria-valuetext={props.times.start} />
      <div {...control('right', end, labels.end, Math.min(total, start + step), total)}
        style={edgeStyle(end)} aria-valuetext={props.times.end} />
    </div>;
  }

  const { position, timeLabel, thumbnails, children, playheadRef, tooltipRef } = props;
  const playhead = clamp(position, start, end);
  return <div className="video-timeline-trimmer" ref={track}>
    <div className="video-timeline-filmstrip" aria-hidden="true">{thumbnails}</div>
    <div className="video-timeline-dim video-timeline-dim-left" style={{ width: `${percentage(start)}%` }} />
    <div className="video-timeline-dim video-timeline-dim-right" style={{ width: `${percentage(total - end)}%` }} />
    <div className="video-timeline-border" style={{ left: `${percentage(start)}%`, width: `${percentage(end - start)}%` }} />
    <div className="video-timeline-handle video-timeline-handle-left" style={{ left: `calc(${percentage(start)}% - 14px)` }}
      {...control('left', start, labels.start, 0, end)}><ChevronLeft size={14} aria-hidden /></div>
    <div className="video-timeline-handle video-timeline-handle-right" style={{ left: `calc(${total ? percentage(end) : 100}% - 30px)` }}
      {...control('right', end, labels.end, start, total)}><ChevronRight size={14} aria-hidden /></div>
    {total > 0 && <div ref={playheadRef} className="video-timeline-playhead" style={{
      left: `${percentage(playhead)}%`, '--time-label-shift': `${-percentage(playhead)}%`,
    } as CSSProperties}>
      <span ref={tooltipRef} className="video-timeline-time">{timeLabel}</span>
    </div>}
    <div className="video-timeline-seek-area" {...control('seek', playhead, props.labels.seek, start, end)} aria-valuetext={timeLabel} />
    {children}
  </div>;
}
