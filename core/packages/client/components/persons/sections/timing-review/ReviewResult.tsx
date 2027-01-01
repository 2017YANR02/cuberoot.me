import { Film } from '@app-foundation/icons/lucide';
import { states } from './context';
import type { A6cPenalty, CountedAttempt, ReportFacts, ReportLine } from '@cuberoot/shared/timing-review';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import PenaltySelect from './PenaltySelect';
import { generalIssues, issuePhases, issues, rulesFor, summarizeIssues, type ReviewSelection } from './judging';

export { AttemptHeading } from './AttemptHeading';

type VerdictRow = ReportLine & { recommendation?: string };

export function VerdictBadge({ row }: { row: VerdictRow }) {
  const t = useT();
  if (!row.issues.length) return null;
  const recommendation = row.recommendation || summarizeIssues(row).recommendation;
  return (
    <span className="trv-verdict-badge" role="status" aria-atomic="true"
      data-severity={recommendation === 'DNF' ? 'dnf' : recommendation ? 'penalty' : 'tbd'}>
      <span>{t('建议判罚', 'Suggested penalty')}</span>
      <strong>{recommendation || t('待定', 'TBD')}</strong>
    </span>
  );
}

export function ReviewSummary({ row }: { row: VerdictRow }) {
  const t = useT();
  return (
    <MoreToggle as="summary" className="att-action">
      <Film size={19} aria-hidden />
      <span>{t('数帧', 'Frame count')}</span>
      <small>{row.state === 'published' ? t('用户举报', 'User report')
        : row.issues.length ? <VerdictBadge row={row} />
        : row.state === 'suspected' ? t('待定', 'TBD') : tr(states[row.state])}</small>
    </MoreToggle>
  );
}

export function Measurement({ row, showState = true }: { row: CountedAttempt; showState?: boolean }) {
  const t = useT();
  return <>
    {showState && row.state === 'inconclusive' && <strong>{t('? 未知', '? Unknown')}</strong>}
    {row.start != null && row.end != null && <div className="trv-bar">
      {showState && row.state === 'clear' && <strong className="trv-clear-label">{t('✓ 正常', '✓ Normal')}</strong>}
      <span>{t('起表', 'Start')} #{row.start}</span><span>{t('拍表', 'Stop')} #{row.end}</span>
      <span>{row.end - row.start} {t('帧', 'frames')}</span>{row.fps != null && <span>{row.fps.toFixed(2)} fps</span>}
      {row.seconds && <span>{row.seconds}s</span>}{row.method === 'timestamp' && <span>{t('时间戳', 'Timestamp')}</span>}
    </div>}
  </>;
}

export function PenaltyGuide({ date = '' }: { date?: string }) {
  const t = useT();
  const table = rulesFor(date);
  const release = table.earlyStop;
  return (
    <details className="trv-guide">
      <MoreToggle as="summary">{t('判罚说明', 'Penalty guide')}</MoreToggle>
      <div>
        {issuePhases.map(({ label, items }) => (
          <section key={label.en}>
            <strong>{tr(label)}</strong>
            {items.map(issue => {
              const { code, penalty, detail } = table[issue];
              return <p key={issue}><strong>{code} {issue === 'earlyStop' ? release.penalty + ' / ' + release.exception : penalty} {tr(issues[issue])}</strong> {tr(detail)}</p>;
            })}
          </section>
        ))}
        <p><strong>A6b1 / A6b2 {t('跳停', 'Timer stops early')}</strong> {t(
          '还原完成前跳停，读数小于 0.06 秒时应给予额外尝试。若 WCA 代表认定是故意停表或操作异常所致，则无需给予。读数大于或等于 0.06 秒时判 DNF，若代表认为计时器可能故障且选手并非故意停表，可给予额外尝试。',
          'Before the puzzle is solved, a stop below 0.06 s requires an extra attempt unless the WCA Delegate finds a deliberate stop or unusual timer use. At 0.06 s or above, the result is DNF unless the Delegate grants an extra attempt for a possible malfunction without a deliberate stop.')}</p>
        <p><strong>11f {t('视频证据', 'Video evidence')}</strong> {t(
          '原则上按原速查看。慢放或逐帧分析须符合 11f1。11f2b 仅允许据此追加 A3c1、A4b 或 A4b1 的判罚，不能仅凭逐帧画面追加停表罚时。',
          'Review at normal speed unless 11f1 allows slower playback. Under 11f2b, only A3c1, A4b and A4b1 penalties may be added from slow motion or frame analysis alone.')}</p>
      </div>
    </details>
  );
}

export function Judgment({ row, onChange }: {
  row: ReportFacts & { state?: ReviewSelection['state'] | 'published'; rules?: string; recommendation?: string };
  onChange?: (selection: ReviewSelection) => void;
}) {
  const t = useT();
  const summary = summarizeIssues(row);
  const rules = row.rules ?? summary.rules;
  const recommendation = row.recommendation ?? summary.recommendation;
  const table = rulesFor(row.date);
  const undecided = t('待定', 'TBD');
  const release = table.earlyStop;
  function issueButton(issue: ReportFacts['issues'][number], choice?: A6cPenalty) {
    const { code, penalty } = table[issue];
    const checked = row.issues.includes(issue) && (!choice || (row.a6cPenalty ?? release.penalty) === choice);
    const exception = choice === release.exception;
    const content = <>{code && <span>{code}</span>}<b>{choice ?? penalty ?? undecided}</b>
      {tr(exception ? release.exceptionLabel : issues[issue])}</>;
    return <span key={issue + (choice ?? '')} className="trv-choice" data-selected={checked}>{content}</span>;
  }
  return <>
    {!onChange ? <>
      {issuePhases.map(({ label, items }) => (
        <div className="trv-phase" key={label.en} role="group" aria-label={tr(label)}>
          <strong>{tr(label)}</strong>
          <div className="trv-issues">
            {items.map(issue => issue === 'earlyStop'
              ? [issueButton(issue, release.penalty), issueButton(issue, release.exception)]
              : issueButton(issue))}
          </div>
          {items.includes('earlyStop') && <small>
            {t('A6c 二选一。', 'Choose one A6c outcome. ')}{tr(release.condition)}
          </small>}
        </div>
      ))}
      <div className="trv-bar">
        <div className="trv-issues">{generalIssues.map(issue => issueButton(issue))}</div>
        {row.issues.length > 0 && (
          <div className="trv-verdict" role="status" aria-atomic="true">
            <span>{t('相关规则', 'Regulations')} <strong>{rules || '—'}</strong></span>
            <span>{t('建议判罚', 'Suggested penalty')} <strong>{recommendation || undecided}</strong></span>
          </div>
        )}
      </div>
    </> : (
      <div className="trv-bar trv-penalty-row">
        <PenaltySelect
          value={{
            date: row.date,
            state: row.state && row.state !== 'published' ? row.state : (row.issues.length ? 'suspected' : 'pending'),
            issues: row.issues,
            a6cPenalty: row.a6cPenalty,
          }}
          onChange={onChange}
        />
      </div>
    )}
    <PenaltyGuide date={row.date} />
  </>;
}
