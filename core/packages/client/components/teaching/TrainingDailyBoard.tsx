'use client';
import { titleIncludesRules } from '@/lib/teaching/smart-cube-label';
import MoreToggle from '@/components/MoreToggle';
import TrainingWindow from './TrainingWindow';
import { schoolZoneLabel } from '@/lib/teaching/lesson-time';
import { useCopy } from '@/hooks/useCopy';
import { useEffect, useState, type ReactNode } from 'react';
import { parseAsInteger, parseAsString, useQueryState } from 'nuqs';
import AppLink from '@/components/AppLink';
import { DateInput } from '@/components/DateInput';
import WcaEventSelector from '@/components/WcaEventSelector';
import { useT } from '@/hooks/useT';
import { useOwnerKey } from '@/lib/auth-store';
import { getTeachingDailyBoard, type TeachingDailyBoard } from '@/lib/teaching-saas-api';
import { trainingSourceLabel, trainingToolHref, formatTrainingGoal } from '@/lib/teaching-training';
import { flushTrainingEvidenceOutbox, getTrainingEvidenceOutbox } from '@/lib/training-evidence';
import { eventDisplayName, isWcaEvent } from '@/lib/wca-events';
import { teachingErrorMessage } from './TeachingUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

export default function TrainingDailyBoard({
  orgSlug, assignmentId, learner = false, allowShare = false, review, refreshReview,
}: {
  orgSlug: string;
  assignmentId: string;
  learner?: boolean;
  review?: ReactNode;
  refreshReview?: () => void;
  allowShare?: boolean;
}) {
  const t = useT();
  const [date, setDate] = useQueryState('trainingDate', parseAsString);
  const [page, setPage] = useQueryState('trainingPage', parseAsInteger.withDefault(1));
  const [rankEvent, setRankEvent] = useQueryState('trainingRankEvent', parseAsString);
  const { copied, copy, feedback } = useCopy({ persist: 'all' });
  const [board, setBoard] = useState<TeachingDailyBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(0);
  const owner = useOwnerKey();
  const classroom = board && 'speedTrack' in board.templateVersion.toolConfig;
  const smart = board && 'smartCubeTask' in board.templateVersion.toolConfig;
  const selectedEvent = classroom ? null : rankEvent;
  const reload = () => setRevision(value => value + 1);
  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError('');
    void (async () => {
      if (learner) {
        await flushTrainingEvidenceOutbox();
        if (!cancelled) setPending(getTrainingEvidenceOutbox().filter(item => item.destination.organizationSlug === orgSlug && item.destination.assignmentId === assignmentId
          && item.ownerKey === owner).length);
      }
      return getTeachingDailyBoard(orgSlug, assignmentId, learner, date, Math.max(1, page), selectedEvent);
    })()
      .then(result => { if (!cancelled) setBoard(result); })
      .catch(reason => { if (!cancelled) setError(teachingErrorMessage(reason, t)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [orgSlug, assignmentId, learner, date, page, selectedEvent, revision, t, owner]);
  const isZh = t('zh', 'en') === 'zh';
  const resultLabel = classroom ? t('独立做对', 'Independent solves') : t('最佳 / 平均', 'Best / mean');
  const countLabel = smart ? t('达标把数', 'Qualifying solves') : t('次数', 'Attempts');
  const seconds = (value: number | null) => value === null ? '—' : t(`${(value / 1000).toFixed(3)} 秒`, `${(value / 1000).toFixed(3)} s`);
  async function copyRoom() {
    const url = new URL(`${isZh ? '/zh' : ''}/training/${encodeURIComponent(orgSlug)}`, window.location.origin);
    url.searchParams.set('assignment', assignmentId);
    await copy(url.href);
  }
  return <section className="org-section training-daily-board" data-speed={classroom || undefined}>
    <h2>{t('每日打卡', 'Daily check-ins')}</h2>
    <div className="org-form-actions">
      <DateInput value={date || board?.date || ''} onChange={value => { void setDate(value || null); void setPage(1); void setRankEvent(null); }} />
      {!classroom && <WcaEventSelector availableEvents={new Set(board?.events ?? [])} selectedEvent={rankEvent ?? ''} onSelect={event => { void setRankEvent(event || null); void setPage(1); }} isZh={isZh} onlyAvailable allowAll allLabel={smart ? t('按达标把数排名', 'Rank by qualifying solves') : t('按练习次数排名', 'Rank by attempts')} appendEvents={(board?.events ?? []).filter(event => !isWcaEvent(event)).map(event => ({ id: event, iconClass: '', textLabel: eventDisplayName(event, isZh) }))} />}
      <button type="button" className="btn-secondary" onClick={() => { void setDate(null); void setPage(1); reload(); }}>{t('今天', 'Today')}</button>
      <button type="button" className="btn-secondary" onClick={refreshReview ?? reload}>{t('刷新', 'Refresh')}</button>
      {!learner && allowShare && !loading && !error && board?.assignment.status === 'published' &&
        <button type="button" className="btn-secondary" onClick={() => void copyRoom()}>{copied ? t('已复制打卡链接', 'Room link copied') : t('复制打卡链接', 'Copy room link')}</button>}
    </div>
    {feedback?.copied === false && <p role="alert">{t('复制失败，请重试。', 'Copy failed. Please retry.')}</p>}
    {loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p> : error ? <p role="alert">{error}</p> : board && <>
      {learner && <div className="daily-assignment"><h3>{board.assignment.title}</h3>
        {smart && !titleIncludesRules(board.assignment.title, board.templateVersion.toolConfig, isZh ? 'zh' : 'en') && <p>{trainingSourceLabel(board.templateVersion.source, isZh ? 'zh' : 'en', board.templateVersion.toolConfig)}</p>}{board.assignment.instructions && <p>{board.assignment.instructions}</p>}{review}</div>}
      {!learner && allowShare && board.assignment.status === 'published' && <p className="org-help">{t('只有收到这份作业并绑定了账号的学员才能使用此链接。请先邀请新学员加入。', 'The link works for assigned learners with linked accounts. Invite new students separately.')}</p>}
      {!!pending && <p role="status">{t(`还有 ${pending} 条练习记录等待发送。联网后请稍等，再刷新进度。如果仍未收到，请联系老师。`, `${pending} training records have not synced. Refresh when online; if this persists, ask your teacher to check your account and assignment.`)}</p>}
      {learner && !!board.goals.length && <p className="training-goals">{board.goals.map(goal =>
        <span key={goal.metricKey}>{formatTrainingGoal(goal, isZh ? 'zh' : 'en', board.templateVersion.toolConfig)}</span>)}</p>}
      <div className="daily-tally">
      <p className="teaching-row-meta"><time dateTime={board.date}>{board.date}</time> {schoolZoneLabel(board.timezone, t)}</p>
      <p>{smart ? t(`当日完成 ${board.completedTotal} / ${board.total} 人，每人需达标 ${board.assignment.expectedCount} 把`,
        `${board.completedTotal} / ${board.total} completed for this date. Daily target per learner: ${board.assignment.expectedCount} qualifying solves.`)
        : t(`完成 ${board.completedTotal} / ${board.total} 人，每人目标 ${board.assignment.expectedCount} 次`, `${board.completedTotal} / ${board.total} completed; ${board.assignment.expectedCount} attempts per learner`)}</p>
      {!!board.total && <progress aria-label={t('打卡人数', 'Students checked in')} value={board.completedTotal} max={board.total} />}
      </div>
      <details><MoreToggle as="summary">{t('排名规则', 'Ranking rules')}</MoreToggle>
      <p className="org-help">{smart ? t(
        '系统根据智能魔方的转动记录判断是否达标。默认按当天达标把数排名，选择项目后按最佳成绩排名。',
        'Only verified solves meeting the goal on this date count. Ranked by qualifying solves, or by best time when an event is selected.',
      ) : classroom ? t(
        '按当天练习次数排名。重复练习也算次数，没看提示就答对才算独立做对。',
        'Ranked by daily attempts, including retries. Only correct answers without hints count as independent solves.',
      ) : t('默认按当天练习次数排名。选择项目后按当天最佳成绩排名，同成绩并列。均值只计成功还原的成绩。成绩由学员自行记录。', 'Rank by attempt count, or select an event to rank by its daily best result, with ties. Means include successful solves only. Records are self-reported.')}</p></details>
      {learner && board.assignment.status === 'published' && <div className="org-form-actions"><TrainingWindow assignment={board.assignment}><AppLink className="btn-primary" href={trainingToolHref(board.templateVersion.source, orgSlug, assignmentId, board.templateVersion.toolConfig)} prefetch={false}>{board.rows.some(row => row.studentId === board.selfId && row.completed) && !date
        ? t('再练一次', 'Practise again') : t('开始今日训练', 'Start today’s training')}</AppLink></TrainingWindow></div>}
      {!learner && board.assignment.status === 'closed' && <p>{t('作业已结束，仍可查看往日排名。', 'This assignment is closed. Historical records remain available.')}</p>}
      <div className="sticky-scroll org-table-wrap">
        <table className="sticky-thead org-table">
          <thead><tr>
            <th>{t('排名', 'Rank')}</th><th>{t('学员', 'Learner')}</th><th>{countLabel}</th>
            <th>{t('完成情况', 'Completion')}</th><th>{t('用时', 'Time')}</th><th>{resultLabel}</th>
          </tr></thead>
          <tbody>
            {board.rows.map(row => <tr key={row.studentId} data-self={row.studentId === board.selfId || undefined}>
              <td>{row.rank ?? '—'}</td>
              <td>{learner ? row.name : <AppLink href={`/org/${orgSlug}/training/assignments/${assignmentId}/students/${row.studentId}`} prefetch={false}>{row.name}</AppLink>}
                {row.studentId === board.selfId && t('（我）', ' (me)')}
              </td>
              <td><span className="daily-label" aria-hidden>{countLabel}</span>{row.count}</td>
              <td>{row.completed ? t('已完成', 'Completed') : row.count ? t('进行中', 'In progress') : smart ? t('暂无达标记录', 'No qualifying solves') : t('未开始', 'Not started')}</td>
              <td><span className="daily-label" aria-hidden>{t('用时', 'Time')}</span>
                {!row.count && !row.durationMs ? '—' : row.durationMs < 60_000
                  ? seconds(row.durationMs)
                  : t(`${(row.durationMs / 60_000).toFixed(1)} 分钟`, `${(row.durationMs / 60_000).toFixed(1)} min`)}
              </td>
              <td><span className="daily-label" aria-hidden>{resultLabel}</span>
                {classroom ? (!learner || row.studentId === board.selfId ? row.successes : '—')
                  : !row.results.length ? '—' : row.results.map(result => <div key={result.event}>
                    {eventDisplayName(result.event, isZh)} {seconds(result.bestMs)} / {seconds(result.meanMs)}
                  </div>)}
              </td>
            </tr>)}
      </tbody></table></div>
      {!board.rows.length && <p>{t('没有可显示的学员。', 'No learners to display.')}</p>}
      {(page > 1 || board.total > board.pageSize) && <div className="org-form-actions">
        <button type="button" className="btn-secondary" disabled={page <= 1} onClick={() => void setPage(page - 1)}>{t('上一页', 'Previous')}</button>
        <button type="button" className="btn-secondary" disabled={page * board.pageSize >= board.total} onClick={() => void setPage(page + 1)}>{t('下一页', 'Next')}</button>
      </div>}
    </>}
  </section>;
}
