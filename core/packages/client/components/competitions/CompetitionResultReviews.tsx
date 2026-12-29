import { pollWhileVisible } from './competition-polling';
import { useEffect, useId, useRef, useState } from 'react';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { displayCuberName } from '@/lib/cuber-name-display';
import { formatWcaResult } from '@/lib/wca-format-result';
import { timerEventIdFromSelector } from '@cuberoot/shared/timer';
import { listCompetitionDuelReviews, reviewCompetitionSelfAttempt, type CompetitionDuelReview, type CompetitionRegistration } from '@/lib/online-competition-api';
import { getWeeklyArenaReviews, ruleWeeklyArenaReview, type WeeklyArenaReview } from '@/lib/weekly-arena-api';
import { CompetitionWorkspaceSplit } from './CompetitionWorkspaceSplit';
import { competitionRulingState, CompetitionSeatRuling } from './CompetitionSeatRuling';
import { CompetitionEvidenceFiles } from './CompetitionEvidenceFiles';
import { CompetitionReplayButton, replaySolve } from './CompetitionReconstruction';
import { attemptValue } from './competition-results';
import { CompetitionLoadError } from './CompetitionLoadError';
import { competitionErrorMessage } from './competition-error';

const duelKey = (item: CompetitionDuelReview) => `${item.matchId}:${item.gameNumber}:${item.side}`;

export function CompetitionDuelReviews({ competitionId, tableLabel, onSaved }: {
  competitionId: string; tableLabel(id: string): string; onSaved(): void;
}) {
  const t = useT();
  const lang = useLang();
  const [rows, setRows] = useState<CompetitionDuelReview[]>([]);
  const [selection, setSelection] = useState('');
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    let pending: symbol | null = null;
    const load = async (urgent: boolean) => {
      if (pending && !urgent) return;
      const request = pending = Symbol();
      try {
        const { reviews } = await listCompetitionDuelReviews(competitionId);
        if (active && request === pending) { setRows(reviews); setError(false); }
      } catch {
        if (active && request === pending) setError(true);
      } finally {
        if (request === pending) pending = null;
      }
    };
    const stop = pollWhileVisible(load, 8000);
    return () => { active = false; stop(); };
  }, [competitionId, revision]);
  const current = rows.find(item => duelKey(item) === selection) ?? rows[0];
  const target = (item: CompetitionDuelReview) => {
    const name = displayCuberName(item.name, lang === 'zh');
    return t(`${tableLabel(item.matchId)} 第 ${item.gameNumber} 局 ${item.side.toUpperCase()} 席 ${name}`,
      `${tableLabel(item.matchId)} Game ${item.gameNumber} Seat ${item.side.toUpperCase()} ${name}`);
  };
  return <section>
    <h3>{t('双败复核', 'Duel reviews')}</h3>
    {error && <p role="alert">{t('复核队列暂不可用。', 'The review queue is temporarily unavailable.')}</p>}
    {current ? <CompetitionWorkspaceSplit kind="review" label={t('调整复核队列宽度', 'Resize review queue')}
      primary={<div>{rows.map(item => <button type="button" className="competition-queue-entry competition-review-entry" key={duelKey(item)}
        aria-pressed={item === current} onClick={() => setSelection(duelKey(item))}>
        <strong>{target(item)}</strong><small>{competitionRulingState({ claim: item.claim, result: null }, t)}</small>
      </button>)}</div>}
      secondary={<CompetitionSeatRuling key={`${duelKey(current)}:${current.claim.revision}`} target={target(current)} matchId={current.matchId}
        gameNumber={current.gameNumber} side={current.side} registrationId={current.registrationId} project={current.project}
        ordinary={current.device === 'ordinary'} seat={{ claim: current.claim, result: null }} chief
        onApplied={() => { setRevision(value => value + 1); onSaved(); }} />} /> : !error &&
        <p className="competition-muted">{t('暂无暂挂成绩或作弊复核。', 'No held results or integrity cases.')}</p>}
  </section>;
}

export function CompetitionAo5Reviews({ entries, onSaved }: { entries: CompetitionRegistration[]; onSaved(): void }) {
  const t = useT();
  const lang = useLang();
  const rows = entries.flatMap(entry => (entry.reviewAttempts ?? []).map(attempt => ({ entry, attempt, id: `${entry.id}:${attempt.attemptNumber}` })));
  const [selected, setSelected] = useState('');
  const current = rows.find(row => row.id === selected) ?? rows[0];
  if (!current) return null;
  return <section>
    <h3>{t('Ao5 成绩复核', 'Ao5 result reviews')}</h3>
    <CompetitionWorkspaceSplit kind="review" label={t('调整复核队列宽度', 'Resize review queue')}
      primary={<div>{rows.map(row => <button type="button" className="competition-queue-entry competition-review-entry" key={row.id}
        aria-pressed={row === current} onClick={() => setSelected(row.id)}>
        <strong>{displayCuberName(row.entry.displayName, lang === 'zh')}</strong>
        <small>{t(`第 ${row.attempt.attemptNumber} 把`, `Attempt ${row.attempt.attemptNumber}`)}&ensp;{formatWcaResult(attemptValue(row.attempt), row.entry.project, 'single')}</small>
      </button>)}</div>}
      secondary={<Ao5Review key={current.id} {...current} onSaved={onSaved} />} />
  </section>;
}

function Ao5Review({ entry, attempt, onSaved }: {
  entry: CompetitionRegistration; attempt: NonNullable<CompetitionRegistration['reviewAttempts']>[number]; onSaved(): void;
}) {
  const t = useT();
  const lang = useLang();
  const [evidence, setEvidence] = useState<string>();
  const target = `${displayCuberName(entry.displayName, lang === 'zh')} ${t(`第 ${attempt.attemptNumber} 把`, `Attempt ${attempt.attemptNumber}`)}`;
  return <div className="competition-seat-ruling">
    <strong>{target}&ensp;{formatWcaResult(attemptValue(attempt), entry.project, 'single')}</strong>
    <CompetitionEvidenceFiles registrationId={entry.id} canUpload={false} attemptNumber={attempt.attemptNumber}
      onSelected={setEvidence} selectedId={evidence} />
    <ReviewDecision target={target} approveEnabled={attempt.centiseconds === null || !!evidence}
      approveLabel={t('核验通过', 'Verify result')} rejectLabel={t('判本把 DNF', 'Rule this attempt DNF')}
      apply={(approve, note) => reviewCompetitionSelfAttempt(entry.id, attempt.attemptNumber, approve ? 'approve' : 'DNF', note, evidence)}
      onSaved={onSaved} />
  </div>;
}

export function CompetitionWeeklyReviews() {
  const t = useT();
  const lang = useLang();
  const [rows, setRows] = useState<WeeklyArenaReview[]>();
  const [selected, setSelected] = useState('');
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    setError(false);
    void getWeeklyArenaReviews().then(({ reviews }) => { if (active) setRows(reviews); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [revision]);
  const current = rows?.find(row => row.id === selected) ?? rows?.[0];
  const target = (row: WeeklyArenaReview) => `${displayCuberName(row.name, lang === 'zh')} ${row.week} ${t(`第 ${row.attemptNumber} 把`, `Attempt ${row.attemptNumber}`)}`;
  if (error) return <CompetitionLoadError message={t('周赛复核队列暂不可用。', 'The weekly review queue is temporarily unavailable.')}
    retry={() => setRevision(value => value + 1)} />;
  if (!current) return <p role="status">{rows ? t('暂无待复核的周赛成绩。', 'No weekly results awaiting review.') : t('正在加载…', 'Loading…')}</p>;
  const replay = replaySolve(current.id, current.replay);
  return <CompetitionWorkspaceSplit kind="review" label={t('调整周赛复核队列宽度', 'Resize weekly review queue')}
    primary={<div>{rows!.map(row => <button type="button" className="competition-queue-entry competition-review-entry" key={row.id}
      aria-pressed={row === current} onClick={() => setSelected(row.id)}>{target(row)}</button>)}</div>}
    secondary={<div className="competition-seat-ruling" key={current.id}>
      <strong>{target(current)}&ensp;{formatWcaResult(current.centiseconds, current.project, 'single')}</strong>
      {replay && <CompetitionReplayButton registrationId="" number={current.attemptNumber} localReplay={{ ...replay, event: timerEventIdFromSelector(current.project) ?? '333' }}>
        {t('查看动作记录', 'Inspect move record')}
      </CompetitionReplayButton>}
      <ReviewDecision target={target(current)} approveEnabled requireEvidenceNote
        approveLabel={t('计入周赛成绩', 'Count this solve')} rejectLabel={t('剔除这一把', 'Invalidate this solve')}
        apply={(approve, note, key) => ruleWeeklyArenaReview(current.id, approve ? 'approve' : 'invalidate', note, key)}
        onSaved={() => { setRows(previous => previous?.filter(row => row.id !== current.id)); setRevision(value => value + 1); }} />
    </div>} />;
}

function ReviewDecision({ target, approveLabel, rejectLabel, approveEnabled, requireEvidenceNote, apply, onSaved }: {
  target: string; approveLabel: string; rejectLabel: string; approveEnabled: boolean; requireEvidenceNote?: boolean;
  apply(approve: boolean, note: string, key: string): Promise<unknown>; onSaved(): void;
}) {
  const t = useT();
  const noteId = useId();
  const [decision, setDecision] = useState<boolean>();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const retry = useRef<{ fingerprint: string; key: string } | null>(null);
  const requiresNote = decision === false || requireEvidenceNote;
  async function submit() {
    if (decision === undefined || busy || (decision && !approveEnabled) || (requiresNote && !note.trim())) return;
    const fingerprint = JSON.stringify([decision, note.trim()]);
    if (retry.current?.fingerprint !== fingerprint) retry.current = { fingerprint, key: crypto.randomUUID() };
    setBusy(true); setError('');
    try { await apply(decision, note.trim(), retry.current.key); setDecision(undefined); onSaved(); }
    catch (cause) { setError(competitionErrorMessage(cause, t('复核未保存，请核对后重试。', 'Review was not saved. Check the result and retry.'))); }
    finally { setBusy(false); }
  }
  return <>
    {decision === undefined ? <div className="competition-toolbar">
      <button type="button" className="competition-primary" disabled={!approveEnabled} onClick={() => setDecision(true)}>{approveLabel}</button>
      <button type="button" className="competition-secondary" onClick={() => setDecision(false)}>{rejectLabel}</button>
    </div> : <form className="competition-ruling-form" onSubmit={event => { event.preventDefault(); void submit(); }}>
      <strong>{decision ? approveLabel : rejectLabel}&ensp;{target}</strong>
      {requiresNote && <label htmlFor={noteId} className="competition-field">
        {decision ? t('独立核验证据及确认依据', 'Independent evidence and verification notes') : t('裁决理由', 'Ruling reason')}
        <textarea id={noteId} className="platform-field-control" required maxLength={1000} value={note} onChange={event => setNote(event.target.value)} />
      </label>}
      <div className="competition-toolbar">
        <button type="submit" className="competition-primary" disabled={busy || (requiresNote && !note.trim())}>{decision ? approveLabel : rejectLabel}</button>
        <button type="button" className="competition-secondary" disabled={busy} onClick={() => setDecision(undefined)}>{t('取消', 'Cancel')}</button>
      </div>
    </form>}
    {error && <p role="alert" className="competition-error">{error}</p>}
  </>;
}
