'use client';

import { useEffect, useState } from 'react';
import { REVIEW_ISSUES, REVIEW_STATES, reviewKey, type MyTimingReview } from '@cuberoot/shared/timing-review';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import { localizeCompName } from '@/lib/comp-localize';
import { displayCuberName } from '@/lib/cuber-name-display';
import { AttemptHeading } from './AttemptHeading';
import { issueLabel } from './judging';
import { eventName, issues, loadMine, ReviewError, states } from './review';
import './review.css';

export default function MyReviewsPanel() {
  const t = useT();
  const isZh = useLang() === 'zh';
  const [rows, setRows] = useState<MyTimingReview[] | null>(null);
  const [error, setError] = useState<'not-deployed' | 'failed' | null>(null);
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState('');
  const [search, setSearch] = useState('');
  const [event, setEvent] = useState('');
  const [issue, setIssue] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setRows(null);
    setError(null);
    loadMine(controller.signal).then(data => {
      if (!controller.signal.aborted) setRows(data);
    }).catch(err => {
      if (controller.signal.aborted) return;
      setError(err instanceof ReviewError && err.status === 404 ? 'not-deployed' : 'failed');
    });
    return () => controller.abort();
  }, [retry]);

  if (error === 'not-deployed') {
    return (
      <div className="trv">
        <p role="alert">{t('数帧汇总接口尚未部署，请先前往各选手主页查看。', 'The frame-count summary API is not deployed yet. View each competitor\'s profile instead.')}</p>
      </div>
    );
  }

  if (error === 'failed') {
    return (
      <div className="trv trv-bar">
        <span role="alert">{t('无法读取数帧记录，请检查登录状态和服务连接', 'Frame counts unavailable. Check your session and connection.')}</span>
        <button type="button" className="btn-secondary" onClick={() => setRetry(n => n + 1)}>{t('重试', 'Retry')}</button>
      </div>
    );
  }

  if (!rows) {
    return <div className="trv">{t('正在读取…', 'Loading…')}</div>;
  }

  if (!rows.length) {
    return <div className="trv">{t('暂无记录。', 'No reviews yet.')}</div>;
  }

  const query = search.trim().toLowerCase();
  const filtered = rows.filter(r => {
    if (state && r.state !== state) return false;
    if (event && r.eventId !== event) return false;
    if (issue && !r.issues.some(i => i === issue)) return false;
    if (!query) return true;
    const subject = r.subjectName ? displayCuberName(r.subjectName, isZh) : r.subjectId;
    const comp = localizeCompName(r.compId, r.compId, isZh, { date: r.date || null });
    return [subject, r.subjectName ?? '', r.subjectId, r.date, r.compId, comp, r.notes, r.rules, r.recommendation]
      .join(' ')
      .toLowerCase()
      .includes(query);
  });

  return (
    <div className="trv">
      <div className="trv-bar">
        <button type="button" className="btn-secondary" aria-pressed={!state} onClick={() => setState('')}>
          {t('全部', 'All')} {rows.length}
        </button>
        {REVIEW_STATES.map(s => (
          <button type="button" className="btn-secondary" key={s} aria-pressed={state === s} onClick={() => setState(state === s ? '' : s)}>
            {tr(states[s])} {rows.filter(r => r.state === s).length}
          </button>
        ))}
      </div>
      <div className="trv-bar">
        <input
          type="search"
          placeholder={t('选手、比赛、日期、规则或备注', 'Competitor, competition, date, rule or notes')}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select aria-label={t('项目', 'Event')} value={event} onChange={e => setEvent(e.target.value)}>
          <option value="">{t('所有项目', 'All events')}</option>
          {[...new Set(rows.map(r => r.eventId))].map(e => <option key={e} value={e}>{eventName(e)}</option>)}
        </select>
        <select aria-label={t('判罚项目', 'Issue')} value={issue} onChange={e => setIssue(e.target.value)}>
          <option value="">{t('全部判罚项目', 'All issues')}</option>
          {REVIEW_ISSUES.map(i => <option key={i} value={i}>{tr(issues[i])}</option>)}
        </select>
      </div>
      <div className="trv-list">
        {filtered.map(row => {
          const subject = row.subjectName ? displayCuberName(row.subjectName, isZh) : row.subjectId;
          return (
            <div key={`${row.subjectId}:${reviewKey(row)}`} className="trv-item">
              <AppLink className="trv-open" href={`/wca/persons/${row.subjectId}`} prefetch={false}>
                <span className="trv-my-subject">{subject}</span>
                <AttemptHeading row={row} />
                <span>{tr(states[row.state])}</span>
                {row.issues.length > 0 && <span>{row.issues.map(i => tr(issueLabel(row, i))).join(', ')}</span>}
                {row.start != null && <small>#{row.start} – #{row.end}</small>}
                <small>{t('附件', 'Files')} {row.files.length}</small>
              </AppLink>
            </div>
          );
        })}
      </div>
    </div>
  );
}
