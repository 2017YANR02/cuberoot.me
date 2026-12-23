'use client';
import { useEffect, useRef, useState } from 'react';
import { REVIEW_ISSUES, REVIEW_STATES, reviewKey, type TimingReview } from '@cuberoot/shared/timing-review';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { issueLabel } from './judging';
import { type CompetitionName, label, issues, states, eventName } from './review';

export default function Overview({ person, records, edit, competitionName }: { competitionName: CompetitionName; person: string; records: TimingReview[]; edit: (row: TimingReview) => void }) {
  const t = useT();
  const [state, setState] = useState('');
  const [search, setSearch] = useState('');
  const [issue, setIssue] = useState('');
  const [event, setEvent] = useState('');
  const [submission, setSubmission] = useState('');
  const [selected, setSelected] = useState(new Set<string>());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const filtered = records.filter(r => (!state || r.state === state) && (!event || event === r.eventId)
    && (!issue || r.issues.some(i => i === issue)) && (!submission || (submission === 'sent') === r.submitted)
    && [r.date, r.compId, label(r, competitionName), r.notes, r.rules, r.recommendation].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const subset = filtered.filter(r => selected.has(reviewKey(r)));
  const exportRows = selected.size ? subset : filtered;
  async function download(format: 'md' | 'xlsx' | 'pdf') {
    setBusy(true);
    setError(false);
    const { signal } = controller.current = new AbortController();
    try {
      const { exportReviews } = await import('./export');
      await exportReviews(format, person, exportRows, signal, competitionName);
    } catch { if (!signal.aborted) setError(true); }
    finally { setBusy(false); }
  }
  if (!records.length) return <p>{t('还没有数帧记录。在成绩中选择一把即可开始数帧。', 'No frame counts yet. Select an attempt to start counting frames.')}</p>;
  return <div className="trv">
    <div className="trv-bar">
      <button className="btn-secondary" aria-pressed={!state} onClick={() => setState('')}>{t('全部', 'All')} {records.length}</button>
      {REVIEW_STATES.map(s => <button className="btn-secondary" key={s} aria-pressed={state === s} onClick={() => setState(state === s ? '' : s)}>
        {tr(states[s])} {records.filter(r => r.state === s).length}</button>)}
    </div>
    <div className="trv-bar">
      <input type="search" placeholder={t('比赛、日期、条款或备注', 'Competition, date, rule or notes')} value={search} onChange={e => setSearch(e.target.value)} />
      <select aria-label={t('项目', 'Event')} value={event} onChange={e => setEvent(e.target.value)}>
        <option value="">{t('所有项目', 'All events')}</option>
        {[...new Set(records.map(r => r.eventId))].map(e => <option key={e} value={e}>{eventName(e)}</option>)}
      </select>
      <select aria-label={t('判罚项目', 'Issue')} value={issue} onChange={e => setIssue(e.target.value)}>
        <option value="">{t('全部判罚项目', 'All issues')}</option>
        {REVIEW_ISSUES.map(i => <option key={i} value={i}>{tr(issues[i])}</option>)}
      </select>
      <select aria-label={t('提交状态', 'Submission')} value={submission} onChange={e => setSubmission(e.target.value)}>
        <option value="">{t('全部提交状态', 'All submissions')}</option>
        <option value="sent">{t('已提交', 'Submitted')}</option><option value="new">{t('未提交', 'Not submitted')}</option>
      </select>
    </div>
    <div className="trv-list">{filtered.map(row => {
      const key = reviewKey(row);
      return <div key={key} className="trv-item">
        {/* allow-checkbox: 批量选择本次导出记录 */}
        <input type="checkbox" aria-label={t('选择', 'Select') + ' ' + label(row, competitionName)} checked={selected.has(key)} onChange={() => {
          const next = new Set(selected);
          if (!next.delete(key)) next.add(key);
          setSelected(next);
        }} />
        <button className="trv-open" onClick={() => edit(row)}><small>{row.date}</small><strong>{label(row, competitionName)}</strong>
          <span>{tr(states[row.state])}</span><span>{row.issues.map(i => tr(issueLabel(row, i))).join(', ')}</span>
          {row.start != null && <small>#{row.start} – #{row.end}</small>}
          <small>{t('附件', 'Files')} {row.files.length}</small>
          <small>{row.submitted ? t('已提交', 'Submitted') : t('未提交', 'Not submitted')}</small>
        </button>
      </div>;
    })}</div>
    <div className="trv-bar">
      <strong>{t('导出当前列表中的记录', 'Export visible reviews')} ({exportRows.length})</strong>
      {!!selected.size && <button className="btn-secondary" onClick={() => setSelected(new Set())}>{t('清除选择', 'Clear selection')}</button>}
      {(['md','xlsx','pdf'] as const).map(f => <button className="btn-secondary" disabled={busy || !exportRows.length} key={f} onClick={() => download(f)}>
        {f === 'pdf' ? t('打印 / PDF（含截图）', 'Print / PDF with images') : f.toUpperCase()}</button>)}
    </div>
    <small>{t('请妥善保管导出的记录和附件。', 'Keep exported records and attachments secure.')}</small>
    {error && <span role="alert">{t('导出失败，请重试', 'Export failed. Try again.')}</span>}
  </div>;
}
