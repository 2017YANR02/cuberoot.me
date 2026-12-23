'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { reviewKey, type CountedAttempt, type ReportLine, type TimingReview } from '@cuberoot/shared/timing-review';
import type { WcaCompetition } from '@/lib/wca-person-api';
import { localizeCompName } from '@/lib/comp-localize';
import { useFlagData } from '@/hooks/useFlagData';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { ReviewContext, type ReviewMarker } from './context';
import { summarizeIssues } from './judging';
import { newEntry, load, loadReport, ReviewImages, type CompetitionName } from './review';
import ReviewAccess from './ReviewAccess';
import PhotoSharing from './PhotoSharing';
import Editor from './Editor';
import FrameSession from './FrameSession';
import Overview from './Overview';
import CountedAttempts, { AttemptDetails, useCountedAttempts } from './CountedAttempts';
import AutoReport from './AutoReport';
import './review.css';

export default function PersonReviews({ canEdit, person, personName, overview, children, onResults, comps, liveComps }: {
  canEdit: boolean; personName: string; comps: WcaCompetition[] | null; liveComps?: WcaCompetition[] | null;
  person: string; overview: boolean; children: ReactNode; onResults: () => void;
}) {
  const t = useT();
  const [revision, setRevision] = useState(0);
  const counted = useCountedAttempts(person, revision);
  const [details, view] = useState<CountedAttempt | null>(null);
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [images] = useState(() => new ReviewImages());
  const [records, setRecords] = useState<TimingReview[] | null>(null);
  const [editor, edit] = useState<TimingReview | null>(null);
  const [frame, count] = useState<TimingReview | null>(null);
  const isZh = useLang() === 'zh';
  useFlagData(overview || details || editor || frame ? 'names' : false);
  const names = useMemo(() => new Map([...(liveComps ?? []), ...(comps ?? [])].map(c => [c.id, c.name])), [comps, liveComps]);
  const competitionName: CompetitionName = ({ compId, date }) =>
    localizeCompName(compId, names.get(compId) || compId, isZh, { date });
  useEffect(() => {
    if (!overview || !canEdit) return;
    const controller = new AbortController();
    setFailed(false);
    setRecords(null);
    load(person, controller.signal).then(rows => {
      if (!controller.signal.aborted) setRecords(rows);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [person, overview, retry, canEdit]);
  // Fall back to the report while the new list API rolls out.
  const [report, setReport] = useState<ReportLine[]>([]);
  const needReport = counted.failed;
  useEffect(() => {
    if (overview || !needReport) return;
    let request: AbortController | undefined;
    function refresh() {
      request?.abort();
      const { signal } = request = new AbortController();
      loadReport(person, signal, canEdit ? 'markers' : 'public').then(rows => {
        if (!signal.aborted) setReport(rows);
      }).catch(() => { if (!signal.aborted) setReport([]); });
    }
    refresh();
    window.addEventListener('focus', refresh);
    return () => { request?.abort(); window.removeEventListener('focus', refresh); };
  }, [person, overview, canEdit, needReport]);
  const markers = useMemo(() => {
    const labels = new Map<string, ReviewMarker>();
    const rows = needReport ? (records ?? report) : counted.attempts ?? [];
    for (const row of rows) {
      const key = reviewKey(row);
      if (labels.has(key)) continue;
      const mark: ReviewMarker = { counted: row };
      if (row.state === 'clear') mark.clear = t('已数帧，未见异常', 'Frame count checked, no issues found');
      else if (row.state === 'inconclusive') mark.unknown = t('未知', 'Unknown');
      else if (row.issues?.length) {
        const { rules, recommendation } = summarizeIssues(row);
        mark.issue = t('判罚建议', 'Suggested penalty') + ': ' + (recommendation || t('待定', 'TBD')) + (rules ? ' (' + rules + ')' : '');
      }
      labels.set(key, mark);
    }
    return labels;
  }, [counted.attempts, records, report, needReport, t]);
  const context = useMemo(() => ({
    markers,
    person,
    canEdit,
    open: async (attempt: Parameters<typeof newEntry>[0], signal: AbortSignal) => {
      const key = reviewKey(attempt);
      const summary = markers.get(key)?.counted;
      if (!canEdit) {
        if (summary) view(summary);
        return;
      }
      const rows = records ?? await load(person, signal).catch(error => {
        if (!summary) throw error;
        return null;
      });
      if (signal.aborted) return;
      if (!rows) {
        if (summary) view(summary);
        return;
      }
      if (!records) setRecords(rows);
      const existing = rows.find(row => reviewKey(row) === key);
      if (existing) edit(existing);
      else if (summary) view(summary);
      else count(newEntry(attempt));
    },
  }), [person, records, markers, canEdit]);
  function update(r: TimingReview, deleted = false) {
    setRevision(n => n + 1);
    const previous = editor ?? frame;
    for (const f of previous?.files ?? []) {
      if (deleted || !r.files.some(next => next.id === f.id)) images.forget(f.id);
    }
    setRecords(old => [...(deleted ? [] : [r]), ...(old ?? []).filter(o => reviewKey(o) !== reviewKey(r))]);
    edit(null);
    count(null);
  }
  const feedback = failed ? <>
    <span role="alert">{t('无法读取数帧记录，请检查登录状态和服务连接', 'Frame counts unavailable. Check your session and connection.')}</span>
    <button type="button" className="btn-secondary" onClick={() => setRetry(n => n + 1)}>{t('重试', 'Retry')}</button>
  </> : !records ? t('正在读取…', 'Loading…') : null;
  return <>
    {overview ? <>
      <div className="trv trv-bar">
        <button type="button" className="btn-secondary" onClick={onResults}>
          {t('从成绩选择一把', 'Select an attempt from results')}</button>
        <PhotoSharing canEdit={canEdit} competitionName={competitionName} />
        {canEdit && feedback}
      </div>
      <CountedAttempts {...counted} competitionName={competitionName} view={view} />
      {(!canEdit || records || failed) && <AutoReport person={person} name={personName} competitionName={competitionName} records={records ?? undefined} />}
      {!canEdit && <ReviewAccess />}
      {!!records?.length && <section className="trv">
        <strong>{t('我的记录', 'My reviews')}</strong>
        <Overview person={person} competitionName={competitionName} records={records} edit={edit} />
      </section>}
    </> : <ReviewContext.Provider value={context}>{children}</ReviewContext.Provider>}
    {details && <AttemptDetails person={person} row={details} competitionName={competitionName} close={() => view(null)}
      start={canEdit && records && !records.some(r => reviewKey(r) === reviewKey(details)) ? () => {
        view(null);
        count(newEntry(details));
      } : undefined} />}
    {editor && <Editor imageCache={images} person={person} competitionName={competitionName} initial={editor} close={() => edit(null)} update={update}
      count={() => { count(editor); edit(null); }} />}
    {frame && <FrameSession imageCache={images} person={person} competitionName={competitionName} row={frame} close={() => count(null)}
      details={() => { edit(frame); count(null); }}
      saved={row => { update(row); if (row.state !== 'clear' && row.state !== 'inconclusive') edit(row); }} />}
  </>;
}
