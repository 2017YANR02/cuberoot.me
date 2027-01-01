import { useLayoutEffect, type ReactNode } from 'react';
import { tr } from './messages';
import './practice-progress.css';

export type PracticeProgressValue = { completed: number; total: number | null };
export type ReportPracticeProgress = (progress: PracticeProgressValue) => void;

// 记忆和分屏各自维护动态队列。顶部圆环跟随同一组计数，包括撤销、重练和轮末。
export function useReportPracticeProgress(report: ReportPracticeProgress | undefined, completed: number, total: number | null) {
  useLayoutEffect(() => {
    report?.({ completed, total });
  }, [report, completed, total]);
}

export function PracticeProgress({ completed, total, children }: { completed: number; total: number; children?: ReactNode }) {
  return (
    <div className="practice-progress">
      <span className="srs-session-count" aria-hidden>{completed}<i>/</i>{total}</span>
      <div className="practice-progress-bar" role="progressbar"
        aria-label={tr({ zh: '训练进度', en: 'Training progress' })}
        aria-valuenow={completed} aria-valuemin={0} aria-valuemax={total}
        aria-valuetext={tr({ zh: `已完成 ${completed}，共 ${total}`, en: `${completed} of ${total} complete` })}>
        <span style={{ width: `${total > 0 ? completed / total * 100 : 0}%` }} />
      </div>
      {children}
    </div>
  );
}
