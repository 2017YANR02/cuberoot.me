'use client';
// NOTE: 统计面板 — 均值/标准差/把数/比赛/进步
// 从 viz/index.html L141-162 的 DOM 结构转为 React 组件

import { isFMC, isMBLD } from '../_engine/data_fetch';
import { useVizStore } from '../_stores/viz_store';
import { tr } from '@/i18n/tr';

interface StatsBarProps {
  mean: string;
  std: string;
  syncValue: string;
  compName: string;
  delta: number;
  improved: boolean;
  regressed: boolean;
}

export default function StatsBar(props: StatsBarProps) {
  const eventId = useVizStore(s => s.currentEventId);

  const deltaText = isFMC(eventId) || isMBLD(eventId)
    ? Math.round(Math.abs(props.delta)) + (isMBLD(eventId) ? ' pts' : ' moves')
    : Math.abs(props.delta).toFixed(2) + 's';

  const change = props.improved ? tr({ zh: '进步', en: 'Improved' }) : tr({ zh: '退步', en: 'Regressed' });
  return (
    <div className="stats-bar">
      <div className="viz-metrics">
        <span>{tr({ zh: '均值', en: 'Mean' })}<strong>{props.mean}</strong></span>
        <span>{tr({ zh: '标准差', en: 'Std dev' })}<b>{props.std}</b></span>
        {(props.improved || props.regressed) && (
          <span className={props.improved ? 'improving' : 'regressing'}>{change} {deltaText}</span>
        )}
      </div>
      <div className="viz-context">
        <span title={props.compName}>{props.compName}</span>
        <span>{props.syncValue}</span>
      </div>
    </div>
  );
}
