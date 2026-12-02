import type { TimerSettingCopy } from '@cuberoot/shared/timer';
import './timer-live-move-metrics.css';

export function TimerLiveMoveMetrics({ count, tps, localize }: {
  count: number;
  tps: number;
  localize: (copy: TimerSettingCopy) => string;
}) {
  return <div className="timer-live-move-metrics">
    <span>{localize({ zh: `${count} 步`, en: `${count} ${count === 1 ? 'move' : 'moves'}` })}</span>
    <span>{tps.toFixed(2)} TPS</span>
  </div>;
}
