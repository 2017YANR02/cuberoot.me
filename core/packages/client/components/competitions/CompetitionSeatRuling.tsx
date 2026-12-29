import { useRef, useState } from 'react';
import { COMPETITION_STAGE_LIMIT_MS } from '@cuberoot/shared/timer';
import { useT } from '@/hooks/useT';
import { formatWcaResult } from '@/lib/wca-format-result';
import { ruleCompetitionDuelSeat, type CompetitionAttemptResult, type CompetitionRulingAction, type CompetitionSeatRuling as Seat } from '@/lib/online-competition-api';
import { CompetitionEvidenceFiles } from './CompetitionEvidenceFiles';
import { attemptValue } from './competition-results';
import { competitionErrorMessage } from './competition-error';

export function competitionRulingState(seat: Seat | undefined, t: ReturnType<typeof useT>) {
  if (seat?.result) return t('已裁决', 'Ruled');
  if (seat?.claim?.state === 'suspected') return t('待主裁复核', 'Awaiting chief judge');
  if (seat?.claim?.state === 'held') return t('待复核', 'Under review');
  return seat?.claim ? t('待确认', 'Awaiting confirmation') : t('待提交', 'Awaiting submission');
}

type Props = {
  target: string; matchId: string; gameNumber: number; side: 'a' | 'b'; registrationId: string;
  project: string; ordinary: boolean; seat: Seat; connected?: boolean; chief?: boolean; onApplied(): void;
};

export function CompetitionSeatRuling({ target, matchId, gameNumber, side, registrationId, project, ordinary, seat, connected, chief, onApplied }: Props) {
  const t = useT();
  const [action, setAction] = useState<CompetitionRulingAction | null>(null);
  const [note, setNote] = useState('');
  const [corrected, setCorrected] = useState('');
  const [evidenceId, setEvidenceId] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean }>();
  const retry = useRef<{ body: string; key: string } | null>(null);
  const claim = seat.claim;
  const prior = claim?.result;
  const escalated = claim?.state === 'held' || claim?.state === 'suspected';
  const canRule = !seat.result && (chief || !!connected) && (chief || claim?.state !== 'suspected');
  const choices: Array<CompetitionRulingAction> = [];
  if (canRule) {
    if (prior) choices.push('confirm');
    if (ordinary && prior?.centiseconds) choices.push('correct');
    if (prior?.penalty === 'none') choices.push('+2');
    choices.push('DNF');
    if (chief && claim?.state === 'suspected') choices.push('disqualify');
  }
  if (!seat.result && !chief && !escalated) choices.push('hold', 'suspected');
  if (!seat.result && !chief && claim?.state === 'held') choices.push('suspected');
  const labels: Record<CompetitionRulingAction, string> = {
    confirm: t('确认成绩', 'Confirm result'), correct: t('更正用时', 'Correct time'),
    '+2': t('罚 +2 秒', 'Apply +2 seconds'), DNF: t('判本局 DNF', 'Rule this game DNF'),
    hold: t('暂挂待复核', 'Hold for review'), suspected: t('标记疑似作弊', 'Flag suspected cheating'),
    disqualify: t('判定作弊并取消本组资格', 'Disqualify from this division for cheating'),
  };
  const display = (value: CompetitionAttemptResult) => formatWcaResult(attemptValue(value), project, 'single');
  const rawSeconds = /^(?:[0-9]+)(?:\.[0-9]{1,2})?$/.test(corrected.trim()) ? Number(corrected) : 0;
  const limit = COMPETITION_STAGE_LIMIT_MS / 1000;
  const overLimit = rawSeconds > limit;
  const requiresEvidence = escalated && action !== 'suspected' && action !== 'hold' && !(chief && action === 'DNF');
  const valid = !!action && (action === 'confirm' || !!note.trim()) && (!requiresEvidence || !!evidenceId)
    && (action !== 'correct' || (rawSeconds >= 0.01 && !overLimit));
  const preview = action === '+2' && prior ? display({ ...prior, penalty: '+2' }) : action === 'DNF' ? 'DNF'
    : action === 'correct' && prior && rawSeconds && !overLimit ? display({ ...prior, centiseconds: Math.round(rawSeconds * 100) }) : undefined;

  async function apply() {
    if (!valid || !action || busy) return;
    const body = { action, gameNumber, side, revision: claim?.revision, note: note.trim(), evidenceId,
      ...(action === 'correct' ? { centiseconds: Math.round(rawSeconds * 100) } : {}) };
    const fingerprint = JSON.stringify(body);
    if (retry.current?.body !== fingerprint) retry.current = { body: fingerprint, key: crypto.randomUUID() };
    setBusy(true);
    setFeedback(undefined);
    try {
      await ruleCompetitionDuelSeat(matchId, body, retry.current.key);
      setFeedback({ message: t(`已记录 ${target}`, `Recorded ${target}`) });
      setAction(null);
      onApplied();
    } catch (error) {
      setFeedback({ error: true, message: competitionErrorMessage(error, t('裁决未保存。请核对当前席位后重试。', 'Ruling was not saved. Check the current seat and retry.')) });
      onApplied();
    } finally { setBusy(false); }
  }

  return <section className="competition-seat-ruling" aria-label={t('单席裁决', 'Seat ruling')}>
    <header><strong>{target}</strong><span className="competition-muted">{competitionRulingState(seat, t)}</span></header>
    {(claim?.reported || prior) && <dl>
      <div><dt>{t('原始申报', 'Submitted')}</dt><dd>{display((claim?.reported ?? prior)!)}</dd></div>
      {prior && claim?.reported && (claim.reported.penalty !== prior.penalty || claim.reported.centiseconds !== prior.centiseconds) &&
        <div><dt>{t('按计时规则校验后', 'After timing checks')}</dt><dd>{display(prior)}</dd></div>}
    </dl>}
    {seat.result && <div>{t('正式成绩', 'Official result')} <strong>{display(seat.result)}</strong></div>}
    {claim?.reason && <p className="competition-muted">{claim.reason}</p>}
    {escalated && (chief || claim?.state === 'held') && <CompetitionEvidenceFiles key={`${matchId}:${gameNumber}:${side}`}
      registrationId={registrationId} canUpload={false} game={{ matchId, gameNumber }} selectedId={evidenceId} onSelected={setEvidenceId} />}
    {!action && choices.length > 0 && <div className="competition-toolbar">
      {choices.map(choice => <button type="button" key={choice} className={choice === 'confirm' ? 'competition-primary' : 'competition-secondary'}
        onClick={() => { setAction(choice); setNote(''); setCorrected(prior?.centiseconds ? (prior.centiseconds / 100).toFixed(2) : ''); setFeedback(undefined); }}>
        {labels[choice]}
      </button>)}
    </div>}
    {action && <form className="competition-ruling-form" onSubmit={event => { event.preventDefault(); void apply(); }}>
      <strong>{labels[action]}&ensp;{target}</strong>
      {action === 'correct' && <label className="competition-field">{t('核实后的原始用时（秒）', 'Verified raw time (seconds)')}
        <input className="platform-field-control" inputMode="decimal" aria-invalid={overLimit} required value={corrected} onChange={event => setCorrected(event.target.value)} />
      </label>}
      {action === 'correct' && overLimit && <p role="alert" className="competition-error">
        {t(`用时不能超过 ${limit} 秒。`, `Time must not exceed ${limit} seconds.`)}
      </p>}
      {preview && <p>{prior ? `${display(prior)} → ` : ''}<strong>{preview}</strong></p>}
      {action === 'disqualify' && <p className="competition-error">{t('对手获胜，此选手不进入后续签表或榜单。', 'The opponent wins. This entrant is removed from the remaining bracket and standings.')}</p>}
      {action === 'suspected' && <p className="competition-muted">{t('暂挂本局成绩，交主裁复核。', 'Hold this result for the chief judge.')}</p>}
      {action !== 'confirm' && <label className="competition-field">{t('裁决理由', 'Ruling reason')}
        <textarea className="platform-field-control competition-ruling-note" required maxLength={1000} value={note} onChange={event => setNote(event.target.value)} />
      </label>}
      {requiresEvidence && !evidenceId && <p className="competition-muted">{t('请选定本局录像作为裁决证据。', 'Select a recording from this game as evidence.')}</p>}
      <div className="competition-toolbar">
        <button type="submit" className="competition-primary" disabled={!valid || busy}>{labels[action]}</button>
        <button type="button" className="competition-secondary" disabled={busy} onClick={() => setAction(null)}>{t('取消', 'Cancel')}</button>
      </div>
    </form>}
    {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
  </section>;
}
