'use client';

import { useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReconTextLine, ReconstructionType } from '@cuberoot/shared/timer/reconstruct/recon-text';
import type { SolveMove } from '@cuberoot/shared/timer/reconstruct/stage-segments';
import { useReconstructHost } from './ReconstructHost';
import { reconstructionTimeline, timelineExecutionAt, timelineTooltipOffset } from './timeline-model';
import { replayRing, ringAngle, ringFraction, ringSector } from './replay-ring';

export interface SolveTimelineHandle {
  setPlayhead(ms: number | null): void;
}

export interface SolveTimelineProps {
  method?: ReconstructionType;
  moves: SolveMove[];
  totalMs: number;
  lines: ReconTextLine[];
  currentIdx: number;
  onSeek: (idx: number, atMs?: number) => void;
  ref?: React.Ref<SolveTimelineHandle>;
}

export default function SolveTimeline({
  method = 'cfop', moves, totalMs, lines, currentIdx, onSeek, ref,
}: SolveTimelineProps) {
  const { localize: tr } = useReconstructHost();
  const span = Math.max(1, totalMs);
  const id = useId().replace(/:/g, '');
  const cursor = useRef<SVGGElement>(null);
  const mask = useRef<SVGPathElement>(null);
  const clock = useRef<number | null>(null);
  const drag = useRef<{ id: number; fraction: number } | null>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const { segs, stages } = useMemo(() => reconstructionTimeline(lines, moves, method, tr), [lines, moves, method, tr]);
  const hovered = hover === null ? undefined : timelineExecutionAt(segs, hover);

  const played = useRef<SVGGElement>(null);
  const lastFraction = useRef(0);
  const ring = useMemo(() => replayRing(stages.map(s => ({ ...s, kind: s.color })), moves, span, method === 'cfop'),
    [stages, moves, span, method]);
  const artwork = useMemo(() => {
    return <>
      <defs>
        <clipPath id={id + '-played'}><path ref={mask} /></clipPath>
      </defs>
      <path d={ring.rails.join(' ')} fill="currentColor" opacity=".42" />
      <g stroke="currentColor" strokeOpacity=".28" strokeWidth=".65">
        <g opacity=".5">
          {ring.paths.map(({ preview, fill }, i) => <path key={i} d={preview} fill={fill} />)}
        </g>
        <g ref={played} clipPath={`url(#${id}-played)`}>
          {ring.paths.map(({ d, fill }, i) => <path key={i} style={{ transformOrigin: 'center' }} d={d} fill={fill} />)}
        </g>
      </g>
      {ring.labels.map(({ text, transform, pause }, i) =>
        <text key={i} transform={transform} fill="currentColor" opacity={pause ? .75 : 1}
          fontSize={pause ? 12 : 13} fontWeight={pause ? 400 : 550} textAnchor="middle" dy=".34em">{text}</text>)}
    </>;
  }, [id, ring]);

  // Keep frame updates off React's render path, including time between turns.
  function place(ms: number | null) {
    const t = Math.max(0, Math.min(1, (ms ?? moves[currentIdx - 1]?.ts ?? 0) / span));
    const from = lastFraction.current;
    lastFraction.current = t;
    if (t > from && played.current && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      // Skip stale bars on long seeks. Both halves of a pair lift together.
      const children = played.current.children;
      const threshold = Math.max(from, t - .015);
      ring.paths.forEach(({ start }, i) => {
        if (start < threshold || start >= t) return;
        children[i]?.animate?.([
          { transform: 'scale(.94)', opacity: .45 },
          { transform: 'scale(1.024)', opacity: 1, offset: .55 },
          { transform: 'scale(1)' },
        ], { duration: 165, easing: 'ease-out' });
      });
    }
    cursor.current?.setAttribute('transform', `rotate(${ringAngle(t)})`);
    mask.current?.setAttribute('d', t ? ringSector(0, t, 140, 200) : '');
  }
  useImperativeHandle(ref, () => ({ setPlayhead(ms) { clock.current = ms; place(ms); } }));
  useLayoutEffect(() => { place(clock.current); });
  useLayoutEffect(() => {
    const el = tooltip.current;
    if (!el) return;
    const reposition = () => {
      el.style.transform = 'translateX(-50%)';
      const rect = el.getBoundingClientRect();
      const offset = timelineTooltipOffset(rect.left, rect.right, window.innerWidth);
      el.style.transform = `translateX(calc(-50% + ${offset}px))`;
    };
    reposition();
    window.addEventListener('resize', reposition);
    return () => window.removeEventListener('resize', reposition);
  }, [hovered]);

  function position(e: React.PointerEvent<SVGSVGElement>, previous?: number) {
    const rect = e.currentTarget.getBoundingClientRect();
    return ringFraction(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2, previous);
  }
  function seek(fraction: number) {
    const at = fraction * span;
    let index = 0;
    while (index < moves.length && moves[index].ts <= at) index++;
    onSeek(index, at);
  }
  if (!moves.length) return null;
  return <>
    <svg className="stl-track" viewBox="-200 -200 400 400" role="slider" tabIndex={0}
      aria-valuemin={0} aria-valuemax={moves.length} aria-valuenow={currentIdx}
      aria-label={tr({ zh: '跳到时间轴上的某一手', en: 'Seek on the timeline' })}
      onPointerDown={e => {
        if (drag.current || e.button !== 0) return;
        drag.current = { id: e.pointerId, fraction: position(e) };
        e.currentTarget.setPointerCapture(e.pointerId);
        setHover(null);
        seek(drag.current.fraction);
        e.preventDefault();
      }}
      onPointerMove={e => {
        const active = drag.current;
        if (!active) {
          if (e.pointerType === 'mouse') setHover(position(e) * span);
        } else if (active.id === e.pointerId) {
          active.fraction = position(e, active.fraction);
          seek(active.fraction);
        }
      }}
      onPointerUp={e => {
        if (drag.current?.id !== e.pointerId) return;
        seek(position(e, drag.current.fraction));
        drag.current = null;
        e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onPointerCancel={e => { if (drag.current?.id === e.pointerId) drag.current = null; }}
      onLostPointerCapture={e => { if (drag.current?.id === e.pointerId) drag.current = null; }}
      onPointerLeave={() => setHover(null)}
      onKeyDown={e => {
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? moves.length
          : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? Math.max(0, currentIdx - 1)
          : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? Math.min(moves.length, currentIdx + 1) : null;
        if (next === null) return;
        e.preventDefault();
        e.stopPropagation();
        onSeek(next);
      }}>
      {artwork}
      <g ref={cursor} className="stl-cursor" fill="currentColor" stroke="currentColor">
        <path d="M0 -144V-196" strokeWidth="3" strokeLinecap="round" />
        <circle cy="-144" r="4" />
      </g>
      <circle className="stl-hit" r="159" fill="none" stroke="transparent" strokeWidth="82" />
    </svg>
    {hovered && <div ref={tooltip} className="stl-tooltip" role="tooltip">
      <span>{hovered.label}</span><span className="stl-tooltip-moves">{hovered.moves || '—'}</span>
    </div>}
  </>;
}
