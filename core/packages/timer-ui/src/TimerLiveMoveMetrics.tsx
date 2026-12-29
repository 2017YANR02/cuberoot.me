'use client';

import { useSyncExternalStore } from 'react';
import type { SmartCubeAttemptProducer } from '@cuberoot/shared/timer/smart-cube-attempt';
import { timerLiveMoveText } from '@cuberoot/shared/timer/smart-cube-move-recorder';
import type { TimerSettingCopy } from '@cuberoot/shared/timer';
import './timer-live-move-metrics.css';

type Localize = (copy: TimerSettingCopy) => string;

// Subscribe only the readout, independently of the optional live solution panel.
export function TimerAttemptMoveMetrics({ producer, localize }: {
  producer: SmartCubeAttemptProducer;
  localize: Localize;
}) {
  const metrics = useSyncExternalStore(producer.subscribeLiveMetrics, producer.getLiveMetrics, () => null);
  return metrics && <TimerLiveMoveMetrics {...metrics} localize={localize} />;
}

export function TimerLiveMoveMetrics({ count, tps, localize }: {
  count: number;
  tps: number;
  localize: Localize;
}) {
  const text = timerLiveMoveText(count, tps);
  return <div className="timer-live-move-metrics">
    <span><b>{count}</b> <small>{localize(text.unit)}</small></span>
    <span><b>{text.tps}</b> <small>TPS</small></span>
  </div>;
}
