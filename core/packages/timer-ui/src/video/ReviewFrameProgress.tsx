'use client';

import { useCallback, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import './video-recon-progress.css';

function ReviewRunner({ src }: { src: string }) {
  const [motion, setMotion] = useState<'run' | 'brake'>();
  // Follow actual travel, including the last interpolated part of a progress
  // update. A newer sample can replace an in-flight transition without a stop.
  return <span aria-hidden="true" className="video-analysis-runner" data-motion={motion}
    onTransitionRun={() => setMotion('run')}
    onTransitionEnd={() => setMotion('brake')}
    onTransitionCancel={event => {
      if (!event.currentTarget.getAnimations().length) setMotion('brake');
    }}>
    <img src={src} width="48" height="48" alt="" draggable={false} />
  </span>;
}

export function VideoFrameProgressRing({ progress, label, runnerSrc }: {
  progress: number; label: string; runnerSrc?: string;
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
    // Chromium can resolve a path against an empty containing block on mount.
    // Attach it after layout so a paused preview starts at the correct point.
    if (!last.style.offsetPath) {
      last.style.offsetPath = CSS.supports('offset-path', 'border-box') ? 'border-box' : 'inset(0 round var(--ring-radius))';
    }
    const halfWidth = bounds.width / 2;
    const halfHeight = bounds.height / 2;
    // CSS box motion paths start at the left end of the top straight edge.
    const radius = Math.min(parseFloat(getComputedStyle(frame).borderTopLeftRadius), halfWidth, halfHeight);
    const origin = Math.atan2(radius - halfWidth, halfHeight) * 180 / Math.PI;
    const point = last.getBoundingClientRect();
    const angle = Math.atan2(point.x + point.width / 2 - bounds.x - halfWidth,
      bounds.y + halfHeight - point.y - point.height / 2) * 180 / Math.PI;
    frame.style.setProperty('--ring-start', origin + 'deg');
    const sweep = (angle - origin + 360) % 360;
    frame.style.setProperty('--ring-sweep', (frame.getAttribute('aria-valuenow') === '0' ? 0 : sweep) + 'deg');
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
    {runnerSrc && <ReviewRunner src={runnerSrc} />}
  </span>;
}

// Frame analysis is measurable. Move search and notation have no continuous
// progress signal, so reserve time for them instead of chasing their callbacks.
const SEARCH_SECONDS = 8;
const MAX_RATE_CHANGE_PER_SECOND = 0.1;

// Keep a visible gap even if the search runs far beyond its estimate.
const PENDING_LIMIT = 90;
const TICK_MS = 50;
const FINISH_MS = 250;
const FADE_MS = 500; // video-frame-progress-fade in video-recon-progress.css

type ReviewLap = { reviewId?: number; shown: number; speed: number };

type ReviewProgressProps = {
  readFrameFraction: () => number; duration: number; label: string; runnerSrc: string;
  /** Use the recognizer's own progress when it covers all analysis stages. */
  measuredPercent?: number;
};

// The web player swaps from the detector to the original movie while the
// notation is being generated. Carry the lap across that change of player.
export function useReviewProgress({ running, complete, reviewId, ...props }: ReviewProgressProps & {
  running: boolean; complete: boolean; reviewId?: number;
}) {
  const lapRef = useRef<ReviewLap>({ reviewId, shown: 0, speed: 0 });
  const [active, setActive] = useState(false);
  useLayoutEffect(() => {
    if (running) setActive(true);
    else if (!complete) {
      lapRef.current = { reviewId, shown: 0, speed: 0 };
      setActive(false);
    }
  }, [running, complete, reviewId]);
  const dismiss = useCallback(() => setActive(false), []);
  if (!running && !(complete && active)) return null;
  return <TimerReviewProgress key={reviewId} {...props} lapRef={lapRef} reviewId={reviewId} complete={!running} dismiss={dismiss} />;
}

function TimerReviewProgress({ readFrameFraction, duration, label, runnerSrc, measuredPercent, lapRef, reviewId, complete, dismiss }: ReviewProgressProps & {
  lapRef: RefObject<ReviewLap>; reviewId?: number; complete: boolean; dismiss: () => void;
}) {
  const [percent, setPercent] = useState(0);
  const readFrames = useEffectEvent(readFrameFraction);
  useLayoutEffect(() => {
    if (lapRef.current.reviewId !== reviewId) lapRef.current = { reviewId, shown: 0, speed: 0 };
    const lap = lapRef.current;
    const show = (value: number) => setPercent(Math.round(value * 100) / 100);
    if (!complete && measuredPercent !== undefined) {
      lap.shown = Math.max(0, Math.min(99, measuredPercent));
      show(lap.shown);
      return;
    }
    show(lap.shown);
    if (complete) {
      // Finish alongside the actual result, never on a frame or search callback.
      const start = lap.shown;
      const started = performance.now();
      const finish = window.setInterval(() => {
        const elapsed = performance.now() - started;
        show(start + (100 - start) * Math.min(1, elapsed / FINISH_MS));
        if (elapsed >= FINISH_MS + FADE_MS) {
          window.clearInterval(finish);
          dismiss();
        }
      }, TICK_MS);
      return () => window.clearInterval(finish);
    }
    let last = performance.now();
    let elapsed = 0;
    let shown = lap.shown;
    let measured = 0;
    let desired = PENDING_LIMIT / (Math.max(7, duration * 1.5) + SEARCH_SECONDS);
    let speed = lap.speed;
    const timer = window.setInterval(() => {
      const now = performance.now();
      // Use elapsed time on busy devices, but never jump across a background pause.
      const dt = Math.min(0.15, (now - last) / 1000);
      last = now;
      elapsed += dt;

      // Calibrate only during the first half. Keep the current pace once
      // decoding ends, even if the native bridge immediately reports 100%.
      if (shown < 50 && measured < 1) {
        const frames = readFrames();
        if (frames >= 0.05 && frames > measured) {
          measured = frames;
          const remainingSeconds = elapsed * (1 - frames) / frames + SEARCH_SECONDS;
          desired = (PENDING_LIMIT - shown) / remainingSeconds;
        }
        // Reused frames can already be complete on the first tick.
        if (!speed) speed = desired;
        if (measured < 1) {
          const limit = speed * MAX_RATE_CHANGE_PER_SECOND * dt;
          speed += Math.max(-limit, Math.min(limit, desired - speed));
        }
      }
      shown = Math.min(PENDING_LIMIT, shown + speed * dt);
      lap.speed = speed;
      lap.shown = shown;
      show(shown);
      if (shown >= PENDING_LIMIT) window.clearInterval(timer);
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [duration, complete, lapRef, reviewId, dismiss, measuredPercent]);

  return <VideoFrameProgressRing label={label} progress={percent} runnerSrc={runnerSrc} />;
}
