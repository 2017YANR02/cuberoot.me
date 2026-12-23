'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { reviewKey, type ReportLine, type TimingReview } from '@cuberoot/shared/timing-review';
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
import AutoReport from './AutoReport';
import './review.css';

export default function PersonReviews({ canEdit, person, personName, overview, children, onResults, comps, liveComps }: {
  canEdit: boolean; personName: string; comps: WcaCompetition[] | null; liveComps?: WcaCompetition[] | null;
  person: string; overview: boolean; children: ReactNode; onResults: () => void;
}) {
  const t = useT();
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [images] = useState(() => new ReviewImages());
  const [records, setRecords] = useState<TimingReview[] | null>(null);
  const [editor, edit] = useState<TimingReview | null>(null);
  const [frame, count] = useState<TimingReview | null>(null);
  const isZh = useLang() === 'zh';
  useFlagData(overview || editor || frame ? 'names' : false);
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
  // One summary request for the entire table. Attachments and notes stay lazy.
  const [report, setReport] = useState<ReportLine[]>([]);
  useEffect(() => {
    if (overview) return;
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
  }, [person, overview, canEdit]);
  const markers = useMemo(() => {
    const labels = new Map<string, ReviewMarker>();
    const rows = records ? [...records, ...report.filter(r => r.state === 'published')] : report;
    for (const row of rows) {
      const key = reviewKey(row);
      if (row.state === 'inconclusive' && !row.issues.length && canEdit) {
        labels.set(key, { ...labels.get(key), unknown: t('未知', 'Unknown') });
        continue;
      }
      if (row.state === 'clear') {
        if (canEdit && row.start != null && row.end != null && row.end > row.start) {
          labels.set(key, { ...labels.get(key), clear: t('已数帧，未见异常', 'Frame count checked, no issues found') });
        }
        continue;
      }
      if (!row.issues.length) continue;
      const { rules, recommendation } = summarizeIssues(row);
      const source = row.state === 'published' ? t('用户举报', 'User report') : t('判罚建议', 'Suggested penalty');
      const label = `${source}: ${recommendation || t('待定', 'TBD')}${rules ? ` (${rules})` : ''}`;
      const previous = labels.get(key);
      labels.set(key, { ...previous, issue: [previous?.issue, label].filter(Boolean).join(' / ') });
    }
    return labels;
  }, [records, report, canEdit, t]);
  const context = useMemo(() => ({
    markers,
    person,
    open: !canEdit ? undefined : async (attempt: Parameters<typeof newEntry>[0], signal: AbortSignal) => {
      // Reading ordinary results should never fetch the user's private archive.
      const rows = records ?? await load(person, signal);
      if (signal.aborted) return;
      if (!records) setRecords(rows);
      const key = reviewKey(attempt);
      const existing = rows.find(row => reviewKey(row) === key);
      if (existing) edit(existing);
      else count(newEntry(attempt));
    },
  }), [person, records, markers, canEdit]);
  function update(r: TimingReview, deleted = false) {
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
      {(!canEdit || records) && <AutoReport person={person} name={personName} competitionName={competitionName} records={records ?? undefined} />}
      {!canEdit && <ReviewAccess />}
      {records && <Overview person={person} competitionName={competitionName} records={records} edit={edit} />}
    </> : <ReviewContext.Provider value={context}>{children}</ReviewContext.Provider>}
    {editor && <Editor imageCache={images} person={person} competitionName={competitionName} initial={editor} close={() => edit(null)} update={update}
      count={() => { count(editor); edit(null); }} />}
    {frame && <FrameSession imageCache={images} person={person} competitionName={competitionName} row={frame} close={() => count(null)}
      details={() => { edit(frame); count(null); }}
      saved={row => { update(row); if (row.state !== 'clear' && row.state !== 'inconclusive') edit(row); }} />}
  </>;
}
