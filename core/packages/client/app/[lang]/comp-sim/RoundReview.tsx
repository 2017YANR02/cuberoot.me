import { CUBING_TERMS } from '@cuberoot/shared/site-directory';
import MoreToggle from '@/components/MoreToggle';
import { Target } from '@app-foundation/icons/lucide';
import { roundResult, formatMs, inspectionPenalty } from '@cuberoot/shared/timer';
import { formatWcaResult } from '@/lib/wca-format-result';
import {
  PRACTICE_ISSUES,
  practiceTargetDelta,
  type PracticeRecord,
  type PracticeIssue,
} from '@/lib/comp-sim';
import { tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';

export function displayMs(ms: number | null, event: string, average = false): string {
  return (
    formatWcaResult(
      ms === null ? 0 : Number.isFinite(ms) ? Math.round(ms / 10) : -1,
      event,
      average ? 'average' : 'single',
      { zero: 'empty' },
    ) || '—'
  );
}
export function targetLabel(
  record: Pick<PracticeRecord, 'solves' | 'config' | 'targetMs' | 'eventId'>,
): string {
  if (record.targetMs === null) return tr({ zh: '未设置目标', en: 'No target set' });
  const delta = practiceTargetDelta(record.solves, record.config, record.targetMs);
  if (delta === null) return tr({ zh: '本轮没有可比较的有效成绩', en: 'No valid round result to compare' });
  if (delta === 0) return tr({ zh: '达到目标', en: 'Target reached' });
  const gap = displayMs(Math.abs(delta), record.eventId, true);
  return delta < 0
    ? tr({ zh: `比目标快 ${gap}`, en: `${gap} faster than target` })
    : tr({ zh: `距目标还差 ${gap}`, en: `${gap} above target` });
}

// Page-local review: all arithmetic comes from the shared round engine.
export function RoundReview({
  record,
  onAttempt,
}: {
  record: PracticeRecord;
  onAttempt?: (index: number) => void;
}) {
  const result = roundResult(record.solves, record.config);
  const average = record.config.format === 'ao5' || record.config.format === 'mo3';
  const finite = result.list.flatMap((attempt) =>
    attempt.ms !== null && Number.isFinite(attempt.ms) ? [attempt.ms] : [],
  );
  const longest = Math.max(1, ...finite);
  const t = useT();
  const issues = Object.keys(PRACTICE_ISSUES).filter(
    (issue) => issue !== 'none' && record.issues.includes(issue as PracticeIssue),
  ) as PracticeIssue[];
  const count = (issue: PracticeIssue) => record.issues.filter((item) => item === issue).length;
  const mainIssue = issues.toSorted((a, b) => count(b) - count(a))[0];
  const penalties = record.solves.filter((solve) => solve.penalty !== 'ok').length;
  const overInspection = record.solves.filter((solve) => inspectionPenalty(solve.inspectionMs ?? 0, 15) !== 'ok').length;
  function focus() {
    if (overInspection)
      return t(
        `${overInspection} 把观察超时。下一轮打开报秒，听到 12 秒就收手准备起表。`,
        `Inspection ran over on ${overInspection} attempts. Enable voice cues and get ready to start at 12 seconds.`,
      );
    if (result.endedBy === 'cutoff')
      return t(
        '下一轮先练过线。前几把选熟悉的还原方案，先拿到一次有效成绩。',
        'Prioritize the cutoff. Use familiar solutions for a safe opening result.',
      );
    if (mainIssue === 'pause')
      return t(
        '下一轮放慢转速，在当前步骤结束前找到下一步要用的块。',
        'Slow your turns and locate the next pieces before finishing each step.',
      );
    if (mainIssue === 'turning')
      return t(
        '展开出错那把的打乱，慢速重做一次，找出容易卡住的转动。',
        'Repeat the scramble slowly and isolate the turn that caught.',
      );
    if (mainIssue === 'inspection')
      return t(
        '下一轮在观察时先想好开局，起表后尝试连续完成这几步。',
        'Plan the opening during inspection and execute it without a pause.',
      );
    if (penalties || result.list.some((item) => item.overLimit))
      return t(
        '下一轮先争取每把都有效，停表前确认魔方已还原。',
        'Aim for a clean round. Check the puzzle before stopping the timer.',
      );
    if (finite.length > 1)
      return t(
        `最快和最慢相差 ${formatMs(longest - Math.min(...finite))}。重做最慢一把，看看能否减少停顿。`,
        `Your singles span ${formatMs(longest - Math.min(...finite))}. Repeat the slowest scramble and look for pauses.`,
      );
    return t('换一组打乱，再试一次。', 'Try a fresh set of scrambles.');
  }
  return (
    <div className="practice-review">
      <div className="practice-metrics">
        <div>
          <span>
            {average
              ? tr({ zh: '本轮平均', en: 'Round average' })
              : tr({ zh: '本轮成绩', en: 'Round result' })}
          </span>
          <strong>{displayMs(result.official, record.eventId, average)}</strong>
        </div>
        <div>
          <span>{tr({ zh: '最佳单次', en: 'Best attempt' })}</span>
          <strong>{displayMs(result.best, record.eventId)}</strong>
        </div>
        <div>
          <span>{tr({ zh: '目标成绩', en: 'Target result' })}</span>
          <strong>{displayMs(record.targetMs, record.eventId, average)}</strong>
        </div>
      </div>
      <p className="practice-target-message">
        <Target size={18} aria-hidden="true" />
        {targetLabel(record)}
      </p>
      {result.endedBy === 'cutoff' && (
        <p role="status">
          {tr({
            zh: '本轮未达到及格线，已按轮次规则结束；未进行的单次不计为 DNS。',
            en: 'The cutoff was missed, so this round ended early. Unattempted solves do not count as DNS.',
          })}
        </p>
      )}
      {result.endedBy === 'limit' && (
        <p role="status">
          {tr({
            zh: '本轮已达到累计时限，后续单次按轮次规则处理。',
            en: 'The cumulative time limit ended this round. Remaining attempts follow the round rules.',
          })}
        </p>
      )}
      <h3>{tr({ zh: '逐把记录', en: 'Attempt breakdown' })}</h3>
      <ol className="practice-attempts">
        {result.list
          .filter((item) => item.state !== 'ineligible')
          .map((attempt, index) => (
            <li key={index}>
              <div className="practice-attempt-row">
                {onAttempt && attempt.solve && (
                  <button className="practice-secondary" onClick={() => onAttempt(index)}>
                    {t('备注', 'Notes')}
                  </button>
                )}
                <span className="practice-attempt-number">{index + 1}</span>
                <span className="practice-bar-track" aria-hidden="true">
                  <span
                    style={{
                      width: `${attempt.ms !== null && Number.isFinite(attempt.ms) ? (attempt.ms / longest) * 100 : 0}%`,
                    }}
                  />
                </span>
                <strong>{attempt.state === 'dns' ? 'DNS' : displayMs(attempt.ms, record.eventId)}</strong>
                {attempt.solve?.inspectionMs != null && (
                  <small>
                    {t(CUBING_TERMS.inspection.zh, CUBING_TERMS.inspection.en)} {formatMs(attempt.solve.inspectionMs, 1)}s
                  </small>
                )}
                {attempt.solve?.penalty === '+2' && <span className="practice-penalty">+2</span>}
              </div>
              {attempt.overLimit && <p>{tr({ zh: '超过时限', en: 'Time limit exceeded' })}</p>}
              {record.issues[index] && record.issues[index] !== 'none' && (
                <p>{tr(PRACTICE_ISSUES[record.issues[index]])}</p>
              )}
              {attempt.solve?.comment && <p className="practice-note">{attempt.solve.comment}</p>}
              {attempt.solve && (
                <details>
                  <MoreToggle as="summary">{tr({ zh: '查看本把打乱', en: 'View scramble' })}</MoreToggle>
                  <p className="practice-scramble-small">{attempt.solve.scramble}</p>
                </details>
              )}
            </li>
          ))}
      </ol>
      <h3>{tr({ zh: '下次关注', en: 'Focus for next time' })}</h3>
      {issues.length > 0 && (
        <ul className="practice-focus-list">
          {issues.map((issue) => (
            <li key={issue}>
              {tr(PRACTICE_ISSUES[issue])}
              <strong>
                {count(issue)} / {record.solves.length}
              </strong>
            </li>
          ))}
        </ul>
      )}
      <p className="practice-focus">{focus()}</p>
    </div>
  );
}
