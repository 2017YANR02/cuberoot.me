'use client';

import { useCallback, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import './video-recon-progress.css';

export function VideoFrameProgressRing({ progress, label, runner }: {
  progress: number; label: string; runner?: ReactNode;
}) {
  const ring = useRef<HTMLSpanElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  const percent = Math.max(0, Math.min(100, progress));

  const measureSweep = useCallback(() => {
    const frame = ring.current;
    const last = end.current;
    if (!frame || !last || !CSS.supports('offset-path', 'inset(0)')) return;
    // Read the endpoint of the browser's native curve only when progress or size changes.
    const bounds = frame.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const halfWidth = bounds.width / 2;
    const halfHeight = bounds.height / 2;
    // CSS box motion paths start at the left end of the top straight edge.
    const radius = Math.min(parseFloat(getComputedStyle(frame).borderTopLeftRadius), halfWidth, halfHeight);
    const origin = Math.atan2(radius - halfWidth, halfHeight) * 180 / Math.PI;
    const point = last.getBoundingClientRect();
    const angle = Math.atan2(point.x + point.width / 2 - bounds.x - halfWidth,
      bounds.y + halfHeight - point.y - point.height / 2) * 180 / Math.PI;
    frame.style.setProperty('--ring-start', origin + 'deg');
    frame.style.setProperty('--ring-sweep', (angle - origin + 360) % 360 + 'deg');
  }, []);

  useLayoutEffect(() => {
    const frame = ring.current;
    if (!frame) return;
    const observer = new ResizeObserver(measureSweep);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [measureSweep]);
  useLayoutEffect(measureSweep, [percent, measureSweep]);

  return <span ref={ring} className="video-frame-progress-ring" role="progressbar" aria-label={label}
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
    style={{ '--ring-progress': percent + '%' } as CSSProperties}>
    <span aria-hidden="true" ref={end} className="video-ring-end" />
    {runner && <span aria-hidden="true" className="video-analysis-runner">{runner}</span>}
  </span>;
}
