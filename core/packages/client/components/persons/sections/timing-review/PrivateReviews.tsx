'use client';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { reviewKey, type CountedAttempt, type ReportLine, type TimingReview } from '@cuberoot/shared/timing-review';
import type { WcaCompetition } from '@/lib/wca-person-api';
import { localizeCompName } from '@/lib/comp-localize';
import { useFlagData } from '@/hooks/useFlagData';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { ReviewContext, type ResolvedAttempt, type ReviewMarker } from './context';
import { summarizeIssues } from './judging';
import { newEntry, load, loadReport, ReviewImages, type CompetitionName } from './review';
import ReviewAccess, { useReviewAccount } from './ReviewAccess';
import Editor from './Editor';
import FrameSession from './FrameSession';
import { AttemptDetails, useCountedAttempts } from './CountedAttempts';
import AutoReport from './AutoReport';
import './review.css';

type ReviewProps = {
  person: string;
  children: ReactNode;
  comps: Pick<WcaCompetition, 'id' | 'name' | 'country_iso2' | 'start_date'>[] | null;
  liveComps?: WcaCompetition[] | null;
  onSessionClose?: () => void;
  personName?: string;
  overview?: boolean;
  onResults?: () => void;
};

export default function PersonReviews(props: ReviewProps) {
  const user = useReviewAccount();
  const key = user ? [user.uid, user.wcaId, props.person].join('/') : props.person;
  return <ReviewSession key={key} {...props} canEdit={!!user} />;
}

function ReviewSession({ canEdit, person, personName = '', overview, children, comps, liveComps, onSessionClose }: ReviewProps & { canEdit: boolean }) {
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
  const compsById = useMemo(() => new Map([...(liveComps ?? []), ...(comps ?? [])].map(c => [c.id, c])), [comps, liveComps]);
  const competitionName: CompetitionName = ({ compId, date }) =>
    localizeCompName(compId, compsById.get(compId)?.name || compId, isZh, { date: date || compsById.get(compId)?.start_date || null });
  useEffect(() => {
    if (!canEdit || onSessionClose) return;
    const controller = new AbortController();
    setFailed(false);
    load(person, controller.signal).then(rows => {
      if (!controller.signal.aborted) setRecords(current => overview ? rows : (current ?? rows));
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [person, overview, onSessionClose, retry, canEdit]);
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
      if (row.state === 'clear') mark.clear = t('已数帧，正常', 'Frame count checked, normal');
      else if (row.state === 'inconclusive') mark.unknown = t('未知', 'Unknown');
      else if (row.issues?.length) {
        const { rules, recommendation } = summarizeIssues(row);
        mark.issue = t('判罚建议', 'Suggested penalty') + ': ' + (recommendation || t('待定', 'TBD')) + (rules ? ' (' + rules + ')' : '');
      }
      labels.set(key, mark);
    }
    // The shared attempts list omits normal decisions saved without frame marks.
    for (const row of records ?? []) {
      if (row.state !== 'clear' || row.issues.length || row.start != null || row.end != null) continue;
      const key = reviewKey(row);
      if (!labels.has(key)) labels.set(key, { clear: t('正常', 'Normal') });
    }
    return labels;
  }, [counted.attempts, records, report, needReport, t]);
  const update = useCallback((r: TimingReview, deleted = false) => {
    setRevision(n => n + 1);
    const previous = records?.find(o => reviewKey(o) === reviewKey(r)) ?? editor ?? frame;
    for (const f of previous?.files ?? []) {
      if (deleted || !r.files.some(next => next.id === f.id)) images.forget(f.id);
    }
    setRecords(old => [...(deleted ? [] : [r]), ...(old ?? []).filter(o => reviewKey(o) !== reviewKey(r))]);
    edit(null);
    count(null);
  }, [records, editor, frame, images]);
  const competitionFor = useCallback((compId: string) => compsById.get(compId), [compsById]);
  const context = useMemo(() => ({
    markers,
    person,
    canEdit,
    images,
    competitionFor,
    update,
    startFrameCount: (row: TimingReview, closePopover: () => void) => {
      count(row);
      if (!onSessionClose) closePopover();
    },
    resolveAttempt: async (attempt: Parameters<typeof newEntry>[0], signal: AbortSignal): Promise<ResolvedAttempt> => {
      const key = reviewKey(attempt);
      const summary = markers.get(key)?.counted;
      if (!canEdit) {
        if (summary) return { kind: 'details', row: summary };
        return { kind: 'new' };
      }
      const rows = records ?? await load(person, signal).catch(error => {
        if (!summary) throw error;
        return null;
      });
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
      if (!rows) {
        if (summary) return { kind: 'details', row: summary };
        return { kind: 'new' };
      }
      if (!records) setRecords(rows);
      const existing = rows.find(row => reviewKey(row) === key);
      if (existing) return { kind: 'editor', row: existing };
      if (summary) return { kind: 'details', row: summary };
      return { kind: 'new' };
    },
  }), [person, records, markers, canEdit, images, competitionFor, update, onSessionClose]);
  const feedback = failed ? <>
    <span role="alert">{t('无法读取数帧记录，请检查登录状态和服务连接', 'Frame counts unavailable. Check your session and connection.')}</span>
    <button type="button" className="btn-secondary" onClick={() => setRetry(n => n + 1)}>{t('重试', 'Retry')}</button>
  </> : !records ? t('正在读取…', 'Loading…') : null;
  return <>
    {overview ? <>
      {canEdit && feedback && <div className="trv trv-bar">{feedback}</div>}
      {(!canEdit || records || failed) && <AutoReport person={person} name={personName} competitionName={competitionName} records={records ?? undefined} />}
      {!canEdit && <ReviewAccess />}
    </> : <ReviewContext.Provider value={context}>{!(onSessionClose && (frame || editor)) && children}</ReviewContext.Provider>}
    {details && <AttemptDetails person={person} row={details} competition={compsById.get(details.compId)} close={() => view(null)}
      start={canEdit && records && !records.some(r => reviewKey(r) === reviewKey(details)) ? () => {
        view(null);
        count(newEntry(details));
      } : undefined} />}
    {editor && <Editor imageCache={images} person={person} competition={compsById.get(editor.compId)} initial={editor} close={() => { edit(null); onSessionClose?.(); }} update={(row, deleted) => { update(row, deleted); onSessionClose?.(); }}
      count={() => { count(editor); edit(null); }} />}
    {frame && <FrameSession imageCache={images} person={person} competition={compsById.get(frame.compId)} competitionName={competitionName} row={frame} close={() => { count(null); onSessionClose?.(); }}
      saved={row => { update(row); if (row.state !== 'clear' && row.state !== 'inconclusive') edit(row); else onSessionClose?.(); }} />}
  </>;
}
