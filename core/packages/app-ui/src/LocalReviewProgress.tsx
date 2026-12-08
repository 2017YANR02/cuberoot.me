import { useEffect, useState, type RefObject } from 'react';
import { VideoFrameProgressRing } from '@cuberoot/timer-ui/video/review-progress';

/** Native callbacks cover frame analysis, then search and notation, with gaps between them. */
export function LocalReviewProgress({ reported, duration, label }: {
  reported: RefObject<number>; duration: number; label: string;
}) {
  const [percent, setPercent] = useState(0);
  useEffect(() => {
    let shown = 0;
    const timer = window.setInterval(() => {
      const target = reported.current;
      const checkpoint = target < 60 ? 60 : target < 94 ? 94 : 100;
      const seconds = target < 60 ? Math.max(7, duration * 1.5) : 8;
      const drift = Math.min(0.6, (100 - shown) / Math.max(12, seconds));
      const estimatedRate = Math.max((checkpoint - shown) / seconds, drift);
      const rate = Math.max(estimatedRate, (target - shown) * 2);
      // Advance at most one percentage point per tick, even on returning from the background.
      shown = Math.min(99.9, shown + Math.min(1, rate * 0.05));
      setPercent(Math.floor(shown * 10) / 10);
    }, 50);
    return () => window.clearInterval(timer);
  }, [reported, duration]);

  return <VideoFrameProgressRing label={label} progress={percent}
    runner={<img src={new URL('../../client/public/deskpet/rootbeast-run.svg', import.meta.url).href}
      width="48" height="48" alt="" draggable={false} />} />;
}
