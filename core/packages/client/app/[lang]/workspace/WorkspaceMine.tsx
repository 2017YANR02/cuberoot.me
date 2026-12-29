'use client';
import { loadReportHours } from './report-hours';
import { ProfileShortcut } from './EmployeeProfile';

import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  GitBranch,
  GitCommitHorizontal,
  Link2,
  MessageSquarePlus,
  PenLine,
} from '@app-foundation/icons/lucide';
import {
  ErrorNotice,
  Field,
  Form,
  ReportEditor,
  useResource,
  useWorkspace,
  value,
  type StaffActor,
  type WorkReport,
} from '@app-foundation/workspace-ui';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import {
  planningDate,
  planningDay,
  type MyOverviewRange,
  type WorkspaceGitCommitDigest,
  type WorkspaceMyOverview,
} from '@cuberoot/shared/workspace-planning';
import AppLink from '@/components/AppLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { Tooltip } from '@/components/Tooltip';
import { CONTRACT_LIST_HREF } from '@/lib/contract-reader-route';
import { useT } from '@/hooks/useT';
import { WorkspaceButton as Button, WorkspaceDialog } from './WorkspaceControls';
import { WorkspaceRoleBadge, type WorkspaceRole } from './WorkspaceIdentity';
import { progressFirstLinePlainText, progressToPlainText } from './report-progress-markdown';
import './workspace-mine.css';

type MineProps = {
  actor: StaffActor;
  employee: StaffActor;
  workspaceRole: WorkspaceRole | null;
  userId?: number;
  wcaId?: string | null;
};

type HeatmapCell = {
  date: string;
  inGrid: boolean;
  report?: WorkspaceMyOverview['reports']['daily'][string];
  commits: number;
  level: 0 | 1 | 2 | 3 | 4;
};

type ReportModalState =
  | { mode: 'new'; prefill?: string }
  | { mode: 'edit'; report: WorkReport };

function formatSyncedAt(epochSeconds: number | null): string {
  if (!epochSeconds) return '';
  const date = new Date(epochSeconds * 1000);
  if (Number.isNaN(date.getTime())) return '';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${toLocalIsoDate(date)} ${hh}:${mm}`;
}

function formatCommitPrefill(commits: readonly WorkspaceGitCommitDigest[]): string {
  return commits.map(item => `- ${item.title}`).join('\n');
}

function buildHeatmap(
  today: string,
  reports: WorkspaceMyOverview['reports']['daily'],
  commits: Record<string, number>,
): { weeks: HeatmapCell[][]; monthLabels: { weekIndex: number; label: string }[] } {
  const todayDay = planningDay(today);
  // Align grid to 13 full weeks ending on the week containing today (Mon=0 .. Sun=6).
  const todayWeekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const startDay = todayDay - todayWeekday - 12 * 7;
  const weeks: HeatmapCell[][] = [];
  const monthLabels: { weekIndex: number; label: string }[] = [];
  let lastMonth = '';

  for (let w = 0; w < 13; w++) {
    const col: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const dayIndex = startDay + w * 7 + d;
      const date = planningDate(dayIndex);
      const inGrid = dayIndex <= todayDay;
      const report = inGrid ? reports[date] : undefined;
      const commitCount = inGrid ? (commits[date] ?? 0) : 0;
      const score = (report?.status === 'submitted' ? 2 : report ? 1 : 0)
        + (report?.hours && report.hours >= 6 ? 1 : 0)
        + (commitCount >= 8 ? 3 : commitCount >= 3 ? 2 : commitCount > 0 ? 1 : 0);
      const level: 0 | 1 | 2 | 3 | 4 = !inGrid || score === 0 ? 0 : score === 1 ? 1 : score <= 3 ? 2 : score <= 5 ? 3 : 4;
      col.push({ date, inGrid, report, commits: commitCount, level });
    }
    const firstValid = col.find(cell => cell.inGrid);
    if (firstValid) {
      const month = firstValid.date.slice(0, 7);
      if (month !== lastMonth) {
        if (monthLabels.length === 0 || w - monthLabels[monthLabels.length - 1].weekIndex >= 2) {
          monthLabels.push({ weekIndex: w, label: month });
        }
        lastMonth = month;
      }
    }
    weeks.push(col);
  }
  return { weeks, monthLabels };
}

function GitAuthorDialog({
  currentAuthor,
  suggestedAuthor,
  knownAuthors,
  onClose,
  onSaved,
}: {
  currentAuthor: string;
  suggestedAuthor: string | null;
  knownAuthors: WorkspaceMyOverview['git']['knownAuthors'];
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useT();
  const { api } = useWorkspace();
  const [selected, setSelected] = useState(currentAuthor || suggestedAuthor || '');

  return <WorkspaceDialog title={t('绑定 Git 作者', 'Bind Git author')} onClose={onClose}>
    <Form submit={async (data, action) => {
      const gitAuthor = action === 'clear' ? '' : value(data, 'gitAuthor').trim();
      await api('git-author', { gitAuthor });
      onSaved();
    }}>
      {knownAuthors.length > 0 && <div className="mine-git-choices" role="group" aria-label={t('仓库中的近期作者', 'Recent repository authors')}>
        <span className="mine-git-choices-label">{t('从已同步的仓库作者中选择', 'Pick from synced repository authors')}</span>
        <div className="mine-git-choice-list">
          {knownAuthors.map(item => {
            const active = selected.trim() === item.author;
            return <button
              key={item.author}
              type="button"
              className={`mine-git-choice${active ? ' is-selected' : ''}`}
              aria-pressed={active}
              onClick={() => setSelected(item.author)}>
              <span className="mine-git-choice-name">{item.author}</span>
              <span className="mine-git-choice-meta">{t(`${item.total90d} 次`, `${item.total90d}`)}</span>
              {active && <Check size={14} aria-hidden="true" />}
            </button>;
          })}
        </div>
      </div>}
      <Field label={t('Git 署名（git log author）', 'Git author name (git log author)')} width="wide">
        <input
          name="gitAuthor"
          autoComplete="off"
          maxLength={80}
          value={selected}
          onChange={event => setSelected(event.target.value)}
          placeholder={t('例如 Ruimin Yan 或 huizhiLLL', 'e.g. Ruimin Yan or huizhiLLL')}
        />
      </Field>
      <div className="staff-actions staff-form-actions">
        {currentAuthor && <Button type="submit" value="clear" variant="secondary">{t('解除绑定', 'Unbind')}</Button>}
        <Button type="submit" action="save" iconOnly={false}>{t('保存', 'Save')}</Button>
      </div>
    </Form>
  </WorkspaceDialog>;
}

export default function WorkspaceMine({ actor, employee, workspaceRole, userId, wcaId }: MineProps) {
  const t = useT();
  const { formatName = name => name } = useWorkspace();
  const today = useMemo(() => toLocalIsoDate(), []);
  const [range, setRange] = useState<MyOverviewRange>('30');
  const [gitDialogOpen, setGitDialogOpen] = useState(false);
  const [reportModal, setReportModal] = useState<ReportModalState | null>(null);
  const resource = useResource<WorkspaceMyOverview>(`my-overview?range=${range}&today=${today}`);
  const data = resource.data;

  const heatmap = useMemo(
    () => buildHeatmap(data?.today ?? today, data?.reports.daily ?? {}, data?.git.dailyCounts ?? {}),
    [data?.today, data?.reports.daily, data?.git.dailyCounts, today],
  );

  const openTodayEditor = (prefillCommits = false) => {
    if (data?.reports.todayReport) {
      const r = data.reports.todayReport;
      setReportModal({
        mode: 'edit',
        report: {
          id: r.id,
          memberId: employee.id,
          name: employee.name,
          workDate: r.workDate,
          status: r.status,
          visibility: r.visibility,
          version: r.version,
          progress: r.progress,
          resultUrl: r.resultUrl,
          help: r.help,
          next: r.next,
          startHour: r.startHour,
          endHour: r.endHour,
          createdAt: 0,
          updatedAt: 0,
        },
      });
      return;
    }
    const prefill = prefillCommits && data?.git.todayCommits.length
      ? formatCommitPrefill(data.git.todayCommits)
      : undefined;
    setReportModal({ mode: 'new', prefill });
  };

  const gitTypeTotal = data
    ? data.git.typeCounts.feature + data.git.typeCounts.fix + data.git.typeCounts.docs + data.git.typeCounts.other
    : 0;
  const gitSharePct = data && data.git.teamTotalInRange > 0 && data.git.totalInRange > 0
    ? Math.round((data.git.totalInRange / data.git.teamTotalInRange) * 100)
    : null;
  const hasFocusItems = Boolean(data && (data.schedules.length > 0 || data.collaboration.openHelp.length > 0));
  const syncedLabel = formatSyncedAt(data?.git.syncedAt ?? null);
  const weekdayLabels = [t('一', 'Mon'), '', t('三', 'Wed'), '', t('五', 'Fri'), '', t('日', 'Sun')];

  return <div className="mine-page">
    <header className="mine-header">
      <div className="mine-identity">
        <div className="mine-identity-title">
          <h2>{formatName(employee.name)}</h2>
          {workspaceRole && <WorkspaceRoleBadge role={workspaceRole} />}
        </div>
        <div className="mine-identity-meta">
          {userId != null && <span>CubeRoot ID {userId}</span>}
          {wcaId && <span>{wcaId}</span>}
          <button type="button" className="mine-meta-action" onClick={() => setGitDialogOpen(true)}>
            <GitBranch size={14} aria-hidden="true" />
            {data?.git.boundAuthor
              ? <span>{data.git.boundAuthor}</span>
              : <span>{data?.git.suggestedAuthor
                ? t(`绑定 Git：${data.git.suggestedAuthor}`, `Bind Git: ${data.git.suggestedAuthor}`)
                : t('绑定 Git 作者', 'Bind Git author')}</span>}
          </button>
          {data?.profile.developmentHosts.map(host => (
            <a key={host} className="mine-meta-link" href={`https://${host}`} target="_blank" rel="noreferrer">
              <Link2 size={14} aria-hidden="true" />
              <span>{host}</span>
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
      <nav className="mine-header-links" aria-label={t('个人入口', 'Personal shortcuts')}>
        <ProfileShortcut />
        <AppLink href={CONTRACT_LIST_HREF} prefetch={false}>{t('合同', 'Contracts')}</AppLink>
        <AppLink href="/account" prefetch={false}>{t('账号设置', 'Account settings')}</AppLink>
      </nav>
    </header>

    <ErrorNotice error={resource.error} retry={resource.reload} />
    {resource.loading && !data && <ClientLoadStatus />}

    {data && <>
      <section className="mine-today" aria-label={t('今日状态', 'Today')}>
        <div className="mine-today-main">
          <time className="mine-today-date" dateTime={data.today}>{data.today}</time>
          {data.reports.todayReport ? <p className="mine-today-summary">
            <span className="mine-today-badge">
              {data.reports.todayReport.status === 'draft'
                ? t('草稿', 'Draft')
                : data.reports.todayReport.hours != null
                  ? t(`已记录 ${data.reports.todayReport.hours}h`, `Logged ${data.reports.todayReport.hours}h`)
                  : t('已记录', 'Logged')}
            </span>
            <span>{progressFirstLinePlainText(data.reports.todayReport.progress)}</span>
          </p> : <p className="mine-today-summary is-muted">
            {data.collaboration.todayGoal
              ? <>{t('今日目标：', 'Today’s goal: ')}{data.collaboration.todayGoal.body}</>
              : t('今日进展尚未记录', 'Today’s progress is not logged yet')}
          </p>}
        </div>
        <div className="mine-today-actions">
          {!data.reports.todayReport && data.git.todayCommits.length > 0 && (
            <button type="button" className="mine-subtle-btn" onClick={() => openTodayEditor(true)}>
              <GitCommitHorizontal size={15} aria-hidden="true" />
              <span>{t(`按今日 ${data.git.todayCommits.length} 条提交预填`, `Prefill from ${data.git.todayCommits.length} commits`)}</span>
            </button>
          )}
          <button type="button" className="mine-action-btn" onClick={() => openTodayEditor(false)}>
            <PenLine size={15} aria-hidden="true" />
            <span>{data.reports.todayReport ? t('编辑今日进展', 'Edit today’s progress') : t('记录今日进展', 'Log today’s progress')}</span>
          </button>
        </div>
      </section>

      <section className="mine-section" aria-labelledby="mine-rhythm-heading">
        <div className="mine-section-head">
          <h3 id="mine-rhythm-heading">{t('工作节奏', 'Work rhythm')}</h3>
          <LiquidGlassChips
            ariaLabel={t('统计范围', 'Statistics range')}
            value={range}
            items={[
              { value: '7', label: t('近 7 天', '7d') },
              { value: '30', label: t('近 30 天', '30d') },
              { value: '90', label: t('近 90 天', '90d') },
              { value: 'all', label: t('全部', 'All') },
            ]}
            onChange={next => setRange(next as MyOverviewRange)}
          />
        </div>

        <dl className="mine-metrics">
          <div className="mine-metric">
            <dt>{t('进展天数', 'Progress days')}</dt>
            <dd>
              <strong>{data.reports.daysInRange}</strong>
              <span className="mine-metric-unit">{t('天', 'd')}</span>
            </dd>
            <span className="mine-metric-sub">{t(`累计 ${data.reports.allTimeDays} 天`, `${data.reports.allTimeDays} total`)}</span>
          </div>
          <div className="mine-metric">
            <dt>{t('连续记录', 'Current streak')}</dt>
            <dd>
              <strong>{data.reports.streakDays}</strong>
              <span className="mine-metric-unit">{t('天', 'd')}</span>
            </dd>
            <span className="mine-metric-sub">
              {data.reports.deliveryCount > 0
                ? t(`${data.reports.deliveryCount} 次交付链接`, `${data.reports.deliveryCount} delivery link${data.reports.deliveryCount === 1 ? '' : 's'}`)
                : t('按提交日期连续计算', 'Consecutive report days')}
            </span>
          </div>
          <div className="mine-metric">
            <dt>{t('记录工时', 'Logged hours')}</dt>
            <dd>
              <strong>{data.reports.hoursDays > 0 ? data.reports.totalHours : '—'}</strong>
              {data.reports.hoursDays > 0 && <span className="mine-metric-unit">h</span>}
            </dd>
            <span className="mine-metric-sub">
              {data.reports.avgHours != null
                ? t(`日均 ${data.reports.avgHours}h`, `Avg ${data.reports.avgHours}h / day`)
                : t('填写时段后自动统计', 'Logged when hours are set')}
            </span>
          </div>
          <div className="mine-metric">
            <dt>{t('代码提交', 'Git commits')}</dt>
            {data.git.boundAuthor ? <>
              <dd><strong>{data.git.syncedAt ? data.git.totalInRange : '—'}</strong></dd>
              <span className="mine-metric-sub">
                {data.git.syncedAt
                  ? gitSharePct != null
                    ? t(`占团队 ${gitSharePct}%`, `${gitSharePct}% of team`)
                    : t('来自 Dev App 同步', 'Synced from Dev App')
                  : t('打开 Dev App 自动同步', 'Syncs via Dev App')}
              </span>
            </> : <>
              <dd>
                <button type="button" className="mine-metric-bind" onClick={() => setGitDialogOpen(true)}>
                  {t('去绑定', 'Bind')}
                </button>
              </dd>
              <span className="mine-metric-sub">
                {data.git.knownAuthors.length > 0
                  ? t(`已同步 ${data.git.knownAuthors.length} 位作者`, `${data.git.knownAuthors.length} authors synced`)
                  : t('关联本机提交记录', 'Link local commits')}
              </span>
            </>}
          </div>
        </dl>

        <div className="mine-heatmap-wrap">
          <div className="mine-heatmap-months" aria-hidden="true">
            <span className="mine-heatmap-axis-spacer" />
            <div className="mine-heatmap-month-track">
              {heatmap.monthLabels.map(item => (
                <span key={item.label} style={{ gridColumnStart: item.weekIndex + 1 }}>{item.label}</span>
              ))}
            </div>
          </div>
          <div className="mine-heatmap-body">
            <div className="mine-heatmap-weekdays" aria-hidden="true">
              {weekdayLabels.map((label, index) => <span key={index}>{label}</span>)}
            </div>
            <div className="mine-heatmap-grid" role="grid" aria-label={t('近 90 天工作与提交轨迹', '90-day progress and commit activity')}>
              {heatmap.weeks.flatMap(week => week.map(cell => {
                if (!cell.inGrid) return <span key={cell.date} className="mine-heat-cell is-future" aria-hidden="true" />;
                const parts: string[] = [cell.date];
                if (cell.report) {
                  parts.push(cell.report.hours != null
                    ? t(`进展 ${cell.report.hours}h`, `Progress ${cell.report.hours}h`)
                    : cell.report.status === 'draft' ? t('进展草稿', 'Draft progress') : t('已记进展', 'Progress logged'));
                }
                if (cell.commits > 0) parts.push(t(`${cell.commits} 次提交`, `${cell.commits} commits`));
                const snippet = cell.report?.snippet ? progressToPlainText(cell.report.snippet) : '';
                const tip = snippet
                  ? `${parts.join(' ')}\n${snippet}`
                  : parts.length > 1 ? parts.join(' ') : `${cell.date} ${t('无记录', 'No activity')}`;
                const cellClass = `mine-heat-cell level-${cell.level}`;
                return <Tooltip key={cell.date} content={tip}>
                  {tipProps => cell.report ? (
                    <AppLink
                      {...tipProps}
                      href={`/admin/team?section=detail&id=${encodeURIComponent(cell.report.reportId)}`}
                      prefetch={false}
                      className={cellClass}
                      aria-label={parts.join(' ')}
                    />
                  ) : (
                    <span {...tipProps} tabIndex={0} className={cellClass} aria-label={parts.join(' ')} />
                  )}
                </Tooltip>;
              }))}
            </div>
          </div>
          <div className="mine-heatmap-foot">
            <span className="mine-heatmap-sync">
              {syncedLabel
                ? t(`Dev App 同步于 ${syncedLabel}`, `Dev App synced ${syncedLabel}`)
                : t('近 13 周进展与提交分布', 'Activity over the past 13 weeks')}
            </span>
            <span className="mine-heatmap-legend" aria-hidden="true">
              <span>{t('少', 'Less')}</span>
              <i className="mine-heat-cell level-0" />
              <i className="mine-heat-cell level-1" />
              <i className="mine-heat-cell level-2" />
              <i className="mine-heat-cell level-3" />
              <i className="mine-heat-cell level-4" />
              <span>{t('多', 'More')}</span>
            </span>
          </div>
        </div>

        {data.git.boundAuthor && gitTypeTotal > 0 && <div className="mine-commit-mix">
          <div className="mine-commit-bar" aria-hidden="true">
            {([
              ['feature', data.git.typeCounts.feature],
              ['fix', data.git.typeCounts.fix],
              ['docs', data.git.typeCounts.docs],
              ['other', data.git.typeCounts.other],
            ] as const).filter(([, count]) => count > 0).map(([kind, count]) => (
              <span key={kind} className={`mine-commit-seg is-${kind}`} style={{ flexGrow: count }} />
            ))}
          </div>
          <div className="mine-commit-legend">
            <span>{t('近 90 天提交结构', '90-day commit mix')}</span>
            {([
              ['feature', t('功能', 'feat'), data.git.typeCounts.feature],
              ['fix', t('修复', 'fix'), data.git.typeCounts.fix],
              ['docs', t('文档', 'docs'), data.git.typeCounts.docs],
              ['other', t('其他', 'other'), data.git.typeCounts.other],
            ] as const).filter(([, , count]) => count > 0).map(([kind, label, count]) => (
              <span key={kind} className="mine-commit-legend-item">
                <i className={`mine-commit-dot is-${kind}`} aria-hidden="true" />
                <span>{label} {Math.round((count / gitTypeTotal) * 100)}%</span>
              </span>
            ))}
          </div>
        </div>}
      </section>

      <div className={`mine-lower${hasFocusItems ? '' : ' is-single'}`}>
        <section className="mine-section" aria-labelledby="mine-recent-heading">
          <div className="mine-section-head">
            <h3 id="mine-recent-heading">{t('最近进展', 'Recent progress')}</h3>
            <AppLink className="mine-section-link" href="/admin/team?section=communication" prefetch={false}>
              {t('协作动态', 'Collaboration')}
              <ArrowUpRight size={14} aria-hidden="true" />
            </AppLink>
          </div>
          {data.reports.recent.length === 0 ? (
            <p className="mine-empty">{t('暂无进展记录', 'No progress reports yet')}</p>
          ) : (
            <ol className="mine-list">
              {data.reports.recent.map(item => (
                <li key={item.id} className="mine-report-row">
                  <AppLink href={`/admin/team?section=detail&id=${encodeURIComponent(item.id)}`} prefetch={false} className="mine-report-link">
                    <div className="mine-report-meta">
                      <time dateTime={item.workDate}>{item.workDate}</time>
                      {item.hours != null && <span className="mine-report-hours">{item.hours}h</span>}
                      {item.status === 'draft' && <span className="mine-report-draft">{t('草稿', 'Draft')}</span>}
                      {item.resultUrl && <Link2 size={13} className="mine-report-link-icon" aria-hidden="true" />}
                    </div>
                    <p className="mine-report-excerpt">{progressToPlainText(item.progress) || t('（未填写内容）', '(No notes)')}</p>
                  </AppLink>
                </li>
              ))}
            </ol>
          )}
        </section>

        {hasFocusItems && <section className="mine-section" aria-labelledby="mine-focus-heading">
          <div className="mine-section-head">
            <h3 id="mine-focus-heading">{t('手上的事', 'Current focus')}</h3>
          </div>

          {data.schedules.length > 0 && <div className="mine-focus-group">
            <div className="mine-focus-subhead">
              <span><CalendarDays size={14} aria-hidden="true" />{t('我负责的排期', 'Owned schedule items')}</span>
              <AppLink className="mine-section-link" href="/admin/team?section=schedule" prefetch={false}>
                {t('总排期', 'Schedule')}
                <ArrowUpRight size={14} aria-hidden="true" />
              </AppLink>
            </div>
            <ul className="mine-list">
              {data.schedules.map(task => (
                <li key={`${task.scheduleId}:${task.id}`} className="mine-focus-row">
                  <div className="mine-focus-top">
                    <span className="mine-focus-title">{task.name}</span>
                    <time className="mine-focus-date" dateTime={task.end}>{task.end}</time>
                  </div>
                  <div className="mine-focus-bottom">
                    <span className="mine-focus-group-label">{task.group}</span>
                    <span className="mine-progress-track" aria-hidden="true">
                      <span className="mine-progress-fill" style={{ width: `${task.progress}%` }} />
                    </span>
                    <span className="mine-focus-pct">{task.progress}%</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>}

          {data.collaboration.openHelp.length > 0 && <div className="mine-focus-group">
            <div className="mine-focus-subhead">
              <span><MessageSquarePlus size={14} aria-hidden="true" />{t('待跟进问题反馈', 'Open issue reports')}</span>
              <AppLink className="mine-section-link" href="/admin/team?section=communication" prefetch={false}>
                {t('协作', 'Collaboration')}
                <ArrowUpRight size={14} aria-hidden="true" />
              </AppLink>
            </div>
            <ul className="mine-list">
              {data.collaboration.openHelp.map(post => (
                <li key={post.id} className="mine-focus-row">
                  <AppLink href="/admin/team?section=communication" prefetch={false} className="mine-help-link">
                    <span className="mine-focus-title">{post.title}</span>
                    <span className="mine-focus-date">
                      {post.replyCount > 0 ? t(`${post.replyCount} 回复`, `${post.replyCount} replies`) : t('待回复', 'No replies')}
                    </span>
                  </AppLink>
                </li>
              ))}
            </ul>
          </div>}
        </section>}
      </div>
    </>}

    {gitDialogOpen && data && <GitAuthorDialog
      currentAuthor={data.git.boundAuthor}
      suggestedAuthor={data.git.suggestedAuthor}
      knownAuthors={data.git.knownAuthors}
      onClose={() => setGitDialogOpen(false)}
      onSaved={() => {
        setGitDialogOpen(false);
        resource.reload();
      }}
    />}

    {reportModal && <WorkspaceDialog
      wide
      title={reportModal.mode === 'edit' ? t('编辑今日进展', 'Edit today’s progress') : t('记录今日进展', 'Log today’s progress')}
      onClose={() => setReportModal(null)}>
      <div className="communication-progress-editor">
        <ReportEditor
          actor={actor}
          loadHours={actor.kind === 'admin' && reportModal.mode === 'new' ? loadReportHours : undefined}
          report={reportModal.mode === 'edit'
            ? reportModal.report
            : reportModal.prefill
              ? {
                id: crypto.randomUUID(),
                memberId: employee.id,
                name: employee.name,
                workDate: today,
                status: 'draft',
                visibility: 'company',
                version: 0,
                progress: reportModal.prefill,
                resultUrl: '',
                help: '',
                next: '',
                startHour: null,
                endHour: null,
                createdAt: 0,
                updatedAt: 0,
              }
              : undefined}
          onSaved={() => {
            setReportModal(null);
            resource.reload();
          }}
        />
      </div>
    </WorkspaceDialog>}
  </div>;
}
