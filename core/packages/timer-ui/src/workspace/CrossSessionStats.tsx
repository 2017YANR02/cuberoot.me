'use client';

import { Select } from '@app-foundation/ui-controls/glisse';
import { useContext, useMemo, useState } from 'react';
import type { EventId } from '@cuberoot/shared/timer';
import {
  timerPracticeLabels, TIMER_COMPARISON_METRICS, timerSessionComparison, type TimerComparisonMetric, type TimerStatsSession,
} from '@cuberoot/shared/timer/practice-stats';
import { TimerWorkspaceLanguage, useWorkspaceText } from './localization';
import './cross_session.css';

interface Props {
  event: EventId;
  isZh: boolean;
  data: TimerStatsSession[];
  activeId: string;
}

export default function CrossSessionStats({ event, data, activeId }: Props) {
  const tr = useWorkspaceText();
  const copy = timerPracticeLabels(tr);
  const language = useContext(TimerWorkspaceLanguage);
  const [choice, setChoice] = useState<TimerComparisonMetric>('best');
  const metric = event === '333mbld' ? 'best' : choice;
  const { rows, count, result, relative } = useMemo(
    () => timerSessionComparison(data, event, activeId, metric, copy => copy[language]),
    [data, event, activeId, metric, language],
  );
  const metricLabel = tr(TIMER_COMPARISON_METRICS[metric]);
  return (
    <section className="xsess">
      <div className="xsess-heading">
        <span>{relative
          ? copy.relative
          : copy.sameEvent}</span>
        {event === '333mbld' ? metricLabel : (
          <Select size="sm" aria-label={copy.metric}
            value={metric} onValueChange={value => setChoice(value as TimerComparisonMetric)}
            items={Object.entries(TIMER_COMPARISON_METRICS).map(([value, copy]) => ({ value, label: tr(copy) }))} />
        )}
      </div>
      {rows.length > 0 && (
        <table className="xsess-table">
          <thead>
            <tr>
              <th scope="col">{copy.group}</th>
              <th scope="col">{copy.count}</th>
              <th scope="col">{metricLabel}</th>
            </tr>
          </thead>
          <tbody key={metric} className="practice-reveal">
            {rows.map(row => (
              <tr key={row.id}>
                <th scope="row">
                  {row.name}
                  {row.active && <span className="xsess-current">{row.difference}</span>}
                </th>
                <td>{row.count}</td>
                <td>
                  {row.result}
                  {!row.active && row.difference && (
                    <span className="xsess-diff" data-faster={row.faster || undefined}>{row.difference}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          {rows.length > 1 && (
            <tfoot><tr>
              <th scope="row">{copy.all}</th>
              <td>{count}</td>
              <td>{result}</td>
            </tr></tfoot>
          )}
        </table>
      )}
      {rows.length < 2 && <p className="xsess-hint">{copy.hint}</p>}
    </section>
  );
}
