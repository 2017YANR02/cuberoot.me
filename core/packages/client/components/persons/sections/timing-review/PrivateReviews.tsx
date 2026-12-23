'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { reviewKey, type TimingReview } from '@cuberoot/shared/timing-review';
import type { WcaCompetition } from '@/lib/wca-person-api';
import { localizeCompName } from '@/lib/comp-localize';
import { useFlagData } from '@/hooks/useFlagData';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import BoolToggle from '@/components/BoolToggle';
import { ReviewContext, ReviewToolsContext } from './context';
import { newEntry, load, type CompetitionName } from './review';
import Editor from './Editor';
import FrameSession from './FrameSession';
import Overview from './Overview';
import AutoReport from './AutoReport';
import './review.css';

export default function PrivateReviews({ person, personName, overview, children, onResults, comps, liveComps }: {
  personName: string; comps: WcaCompetition[] | null; liveComps?: WcaCompetition[] | null;
  person: string; overview: boolean; children: ReactNode; onResults: () => void;
}) {
  const t = useT();
  const [enabled, setEnabled] = useState(false);
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [records, setRecords] = useState<TimingReview[] | null>(null);
  const [editor, edit] = useState<TimingReview | null>(null);
  const [frame, count] = useState<TimingReview | null>(null);
  const active = overview || enabled;
  const isZh = useLang() === 'zh';
  useFlagData(active ? 'names' : false);
  const names = useMemo(() => new Map([...(liveComps ?? []), ...(comps ?? [])].map(c => [c.id, c.name])), [comps, liveComps]);
  const competitionName: CompetitionName = ({ compId, date }) =>
    localizeCompName(compId, names.get(compId) || compId, isZh, { date });
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    setFailed(false);
    setRecords(null);
    load(person, controller.signal).then(rows => {
      if (!controller.signal.aborted) setRecords(rows);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [person, active, retry]);
  const rows = useMemo(() => records && new Map(records.map(r => [reviewKey(r), r])), [records]);
  const context = useMemo(() => enabled ? {
    person, rows, open(a: Parameters<typeof newEntry>[0]) {
      if (!rows) return;
      const existing = rows.get(reviewKey(a));
      if (existing) edit(existing);
      else count(newEntry(a));
    },
  } : null, [enabled, person, rows]);
  function update(r: TimingReview, deleted = false) {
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
        <button type="button" className="btn-secondary" onClick={() => { setEnabled(true); onResults(); }}>
          {t('从成绩选择一把', 'Select an attempt from results')}</button>
        {feedback}
      </div>
      {records && <AutoReport person={person} name={personName} competitionName={competitionName} records={records} />}
      {records && <Overview person={person} competitionName={competitionName} records={records} edit={edit} />}
    </> : <ReviewToolsContext.Provider value={
      <div className="trv-bar trv-tools">
        {enabled && feedback}
        <BoolToggle value={enabled} onChange={setEnabled} label={t('数帧', 'Frame count')} />
      </div>
    }>
      <ReviewContext.Provider value={context}>{children}</ReviewContext.Provider>
    </ReviewToolsContext.Provider>}
    {editor && <Editor person={person} competitionName={competitionName} initial={editor} close={() => edit(null)} update={update}
      count={() => { count(editor); edit(null); }} />}
    {frame && <FrameSession person={person} competitionName={competitionName} row={frame} close={() => count(null)}
      details={() => { edit(frame); count(null); }}
      saved={row => { update(row); edit(row); }} />}
  </>;
}
