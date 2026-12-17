'use client';

import { useState, type ReactNode } from 'react';
import type { SpeedAssignment, TeachingTrainingEvidence } from '@cuberoot/shared/teaching';
import type { SpeedSummary } from '@/lib/teaching/training';
import { ArrowRight } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import { TRACKS } from '@/lib/speed-training/tracks';
import { QuestionDiagram } from './QuestionDiagram';
import { LESSONS } from './lessons';
import AttemptReview from './AttemptReview';
import './class-review.css';

function toRows(items: TeachingTrainingEvidence[]) {
  return items.flatMap(item => {
    const attempt = item.speedAttempt;
    if (!attempt) return [];
    const q = LESSONS[attempt.speedTrack].find(row => row.id === attempt.questionId);
    return q ? [{ item, attempt, q }] : [];
  });
}

export default function ClassReview({ items, total, summary, config, pagination }: {
  items: TeachingTrainingEvidence[]; total: number; summary?: SpeedSummary; config?: SpeedAssignment; pagination: ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const [filter, setFilter] = useState<'all' | 'retry'>('all');
  const rows = toRows(items);
  if (!rows.length) return <p>{t('题目已更新。', 'Questions have changed.')}</p>;
  const track = rows[0].attempt.speedTrack;
  const successes = summary?.independent ?? rows.filter(row => row.item.success).length;
  const hints = summary?.hints ?? rows.filter(row => row.attempt.hinted).length;
  const blind = summary?.blind ?? rows.filter(row => row.attempt.blind && row.item.success).length;
  const latest = summary ? toRows(summary.latest) : rows;
  const assigned = LESSONS[track].filter(q => !config?.questionIds || config.questionIds.includes(q.id));
  const attempted = new Set(latest.map(row => row.q.id));
  const missing = assigned.filter(q => !attempted.has(q.id));
  const seen = new Set<string>();
  const retry = latest.filter(({ item, attempt }) => {
    const key = attempt.questionId + (attempt.choice === null ? ':turn' : ':plan');
    if (seen.has(key)) return false;
    seen.add(key);
    return !item.success;
  });
  function select(ids: string[], turn: boolean) {
    return '/speed-training?' + new URLSearchParams({
      track, view: 'teacher', list: ids.join(','), ...(turn ? { mode: 'turn' } : {}),
    });
  }
  const plans = retry.filter(row => row.attempt.choice !== null).map(row => row.q.id);
  const turns = retry.filter(row => row.attempt.choice === null).map(row => row.q.id);
  const current = filter === 'retry' ? retry : rows;
  const figures = [
    [summary ? t('总练习次数', 'Total attempts') : t('本页尝试', 'Attempts on this page'), summary ? total : rows.length],
    [t('独立做对', 'Independent'), successes],
    [t('用过提示', 'Used hints'), hints],
    [t('遮住后独立做对', 'Independent blind'), blind],
  ];
  return <div className="sc-staff">
    {summary && config && <div className="sc-coverage">
      <progress max={assigned.length} value={attempted.size} aria-label={t('题目进度', 'Question coverage')} />
      <strong>{t(`练过 ${attempted.size} / ${assigned.length} 题`, `${attempted.size} / ${assigned.length} tried`)}</strong>
      {retry.length > 0 && <span>{t(`待复练 ${retry.length} 项`, `${retry.length} to retry`)}</span>}
      {missing.length > 0 && <AppLink href={select(missing.map(q => q.id), config.speedMode === 'turn')} prefetch={false}>
        {t(`查看未练的 ${missing.length} 题`, `See ${missing.length} untried`)}<ArrowRight size={15} />
      </AppLink>}
    </div>}
    <dl>{figures.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <div className="sc-staff-tools">
      <LiquidGlassChips items={['all', 'retry'] as const} value={filter} onChange={setFilter}
        ariaLabel={t('筛选练习记录', 'Filter attempts')}
        getLabel={v => v === 'all' ? t('全部', 'All') : t('待复练', 'To retry')} />
      <div className="sc-staff-links">
        {plans.length > 0 && <AppLink href={select(plans, false)} prefetch={false}>
          {t('复练看图选', 'Retry choices')}<ArrowRight size={15} />
        </AppLink>}
        {turns.length > 0 && <AppLink href={select(turns, true)} prefetch={false}>
          {t('复练自己拧', 'Retry turns')}<ArrowRight size={15} />
        </AppLink>}
      </div>
    </div>
    <p className="sc-staff-tip">{tr(TRACKS[track].check)}</p>
    {current.map(({ item, attempt, q }) => {
      const { moves, choice, hinted, correct } = attempt;
      const label = item.success ? t('独立做对', 'Independent') : correct
        ? t('提示后做对', 'Solved with help') : t('再练练', 'Try again');
      return <details key={item.id} open={item.id === retry[0]?.item.id}>
        <MoreToggle as="summary">
          <QuestionDiagram q={q} size={64} />
          <span className="sc-staff-title">
            <strong>{tr(q.teacherTitle ?? q.title)}</strong>
            <span>{choice === null ? <code>{moves}</code> : tr(q.answers[choice].label)}</span>
          </span>
          <span className="sc-staff-status" data-result={item.success ? 'pass' : hinted ? 'help' : 'retry'}>
            <strong>{label}</strong>
            <small>{new Date(item.occurredAt).toLocaleString(lang, {
              month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
            })}</small>
          </span>
        </MoreToggle>
        <div className="sc-staff-info">
          <AttemptReview attempt={attempt} />
          <small>{t('学生端记录', 'Student-reported')}{item.durationMs !== null
            && t(`，含观察共 ${(item.durationMs / 1000).toFixed(2)} 秒`, `, ${(item.durationMs / 1000).toFixed(2)} s including inspection`)}</small>
        </div>
      </details>;
    })}
    {!current.length && <p>{summary ? t('这份作业里练过的题都已独立做对。', 'All attempted items in this assignment were solved independently.')
      : t('本页已没有待复练的题。', 'No more retries on this page.')}</p>}
    {(filter === 'all' || !summary) && pagination}
  </div>;
}
