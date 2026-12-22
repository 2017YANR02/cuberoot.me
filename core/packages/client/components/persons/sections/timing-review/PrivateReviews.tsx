'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { reviewKey, type TimingReview } from '@cuberoot/shared/timing-review';
import { useT } from '@/hooks/useT';
import BoolToggle from '@/components/BoolToggle';
import { ReviewContext } from './context';
import { newEntry, load } from './review';
import Editor from './Editor';
import FrameSession from './FrameSession';
import Overview from './Overview';
import './review.css';

export default function PrivateReviews({ person, overview, children, onResults }: {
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
  return <>
    <div className="trv trv-bar">
      {overview ? <button type="button" className="btn-secondary" onClick={() => { setEnabled(true); onResults(); }}>
        {t('从成绩选择一把', 'Select an attempt from results')}</button>
        : <BoolToggle value={enabled} onChange={setEnabled} label={t('私密数帧', 'Private frame review')} />}
      {active && (failed ? <>
        <span role="alert">{t('无法读取私密记录，请检查登录状态和服务连接', 'Private reviews unavailable. Check your session and connection.')}</span>
        <button type="button" className="btn-secondary" onClick={() => setRetry(n => n + 1)}>{t('重试', 'Retry')}</button>
      </> : !records ? t('正在读取…', 'Loading…') : !overview &&
        t('点成绩开始数帧，点已标记的成绩查看记录', 'Select a time to count frames or a marked time to view its review'))}
    </div>
    {overview && records && <Overview person={person} records={records} edit={edit} />}
    {!overview && <ReviewContext.Provider value={context}>{children}</ReviewContext.Provider>}
    {editor && <Editor person={person} initial={editor} close={() => edit(null)} update={update}
      count={() => { count(editor); edit(null); }} />}
    {frame && <FrameSession person={person} row={frame} close={() => count(null)}
      details={() => { edit(frame); count(null); }}
      saved={row => { update(row); edit(row); }} />}
  </>;
}
