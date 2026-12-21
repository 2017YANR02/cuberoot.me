'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { teachingDateTime } from '@/components/teaching/TeachingUi';
import { useCallback, useContext, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import {
  hasTeachingPermission,
  type TeachingOperationsOverview,
  type TeachingOrganizationRole,
} from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { OperationsMetrics } from '../../_components/OrgMetrics';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import { useHashHighlight } from '@/hooks/useHashHighlight';
import { getTeachingOperationsOverview, listTeachingCreditAdjustments } from '@/lib/teaching-saas-api';
import OrgWorkspace, { OrgSectionTitle } from '../../_components/OrgWorkspace';
import {
  creditLedgerEntryLabel,
  TeachingPagination,
  teachingErrorMessage,
  useTeachingPage,
  schoolZoneLabel,
} from '../../_components/OrgUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

const PAGE_SIZE = 25;

function MetricRow({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return (
    <div className="org-row">
      <div className="org-row-main">
        <strong className="org-row-title">{label}</strong>
        {detail ? <span className="org-row-meta">{detail}</span> : null}
      </div>
      <strong>{value}</strong>
    </div>
  );
}

export default function OrganizationOperationsPage() {
  const params = useParams<{ orgSlug: string }>();
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => <OperationsContent orgSlug={params.orgSlug} role={organization.role} page={page} />}
    </OrgWorkspace>
  );
}

function OperationsContent({
  orgSlug,
  role,
  page,
}: {
  orgSlug: string;
  role: TeachingOrganizationRole;
  page: number;
}) {
  const t = useT();
  const platform = useContext(PlatformNavigationContext);
  const canReadFinance = hasTeachingPermission(role, 'finance:read');
  const adjustmentLoader = useCallback(
    () => canReadFinance
      ? listTeachingCreditAdjustments(orgSlug, page, PAGE_SIZE)
      : Promise.resolve({ items: [], total: 0, page, pageSize: PAGE_SIZE }),
    [canReadFinance, orgSlug, page],
  );
  const adjustments = useTeachingPage(adjustmentLoader);
  const [overview, setOverview] = useState<TeachingOperationsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useHashHighlight({ block: 'start', linger: 0, deps: [loading, canReadFinance],
    resolve: hash => ['#credit-adjustments', '#package-status', '#session-status'].includes(hash)
      ? document.getElementById(hash.slice(1)) : null });

  useEffect(() => {
    let cancelled = false;
    setOverview(null);
    setError('');
    setLoading(true);
    void getTeachingOperationsOverview(orgSlug).then((result) => {
      if (!cancelled) setOverview(result);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(teachingErrorMessage(reason, t));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [orgSlug, t]);

  if (loading) return <ClientLoadStatus />;
  if (error) return <p role="alert">{error}</p>;
  if (!overview) return <p role="alert">{t('经营概览暂不可用。', 'The operations overview is unavailable.')}</p>;

  const range = <span className="org-operations-range">
    <span><time dateTime={overview.range.fromDate}>{overview.range.fromDate}</time> – <time dateTime={overview.range.throughDate}>{overview.range.throughDate}</time></span>
    {' '}<span>({schoolZoneLabel(overview.range.timezone, t)})</span>
  </span>;

  return (
    <>
      {platform ? <div className="org-home">
        <header className="org-home-heading">
          <OrgSectionTitle>{t('经营概览', 'Operations overview')}</OrgSectionTitle>
          {range}
        </header>
        <OperationsMetrics root={`/org/${orgSlug}`} overview={overview} />
      </div> : <>
        <OrgSectionTitle>{t('经营概览', 'Operations overview')}</OrgSectionTitle>
        <p className="org-lead">{range}</p>
      </>}

      <div className={platform ? 'org-operations-grid' : undefined}>
        <section className="org-section" id="session-status">
          <h2>{t('课次', 'Lessons')}</h2>
          <div className="org-list">
            <MetricRow label={t('待上课', 'Scheduled')} value={overview.sessions.scheduled} />
            <MetricRow label={t('进行中', 'In progress')} value={overview.sessions.inProgress} />
            <MetricRow label={t('已完成', 'Completed')} value={overview.sessions.completed} />
            <MetricRow label={t('已取消', 'Cancelled')} value={overview.sessions.cancelled} />
            <MetricRow label={t('总计', 'Total')} value={overview.sessions.total} />
          </div>
        </section>

        <section className="org-section">
          <h2>{t('出勤', 'Attendance')}</h2>
          <div className="org-list">
            <MetricRow label={t('待确认', 'Expected')} value={overview.attendance.expected} />
            <MetricRow label={t('出席', 'Present')} value={overview.attendance.present} />
            <MetricRow label={t('迟到', 'Late')} value={overview.attendance.late} />
            <MetricRow label={t('缺席', 'Absent')} value={overview.attendance.absent} />
            <MetricRow label={t('请假', 'Excused')} value={overview.attendance.excused} />
            <MetricRow label={t('总计', 'Total')} value={overview.attendance.total} />
          </div>
        </section>

        <section className="org-section">
          <h2>{t('课时消耗', 'Credit consumption')}</h2>
          {overview.creditConsumption.length === 0 ? (
            <p className="org-empty">{t('该时间范围内没有课时消耗。', 'No credits were consumed in this range.')}</p>
          ) : (
            <div className="org-list">
              {overview.creditConsumption.map((credit) => (
                <MetricRow
                  key={`${credit.creditUnit}:${credit.creditType}`}
                  label={credit.creditUnit === 'lesson' ? t('课次', 'Lessons') : t('分钟', 'Minutes')}
                  detail={platform && credit.creditType === 'lesson' ? t('常规课时', 'Standard lessons') : platform && credit.creditType === credit.creditUnit ? undefined : credit.creditType}
                  value={credit.amount}
                />
              ))}
            </div>
          )}
        </section>

        <section className="org-section" id="package-status">
          <h2>{t('学员课包', 'Student packages')}</h2>
          <div className="org-list">
            <MetricRow label={t('有效课包', 'Active packages')} value={overview.packages.active} />
            <MetricRow label={t('余额偏低', 'Low balance')} value={overview.packages.lowBalance} />
            <MetricRow label={t('即将到期', 'Expiring soon')} value={overview.packages.expiringSoon} />
          </div>
        </section>

        <section className="org-section">
          <h2>{t('训练任务', 'Training assignments')}</h2>
          <div className="org-list">
            <MetricRow label={t('任务数', 'Assignments')} value={overview.training.assignments} />
            <MetricRow label={t('学员目标数', 'Student targets')} value={overview.training.studentTargets} />
            <MetricRow label={t('已有训练记录', 'Targets with evidence')} value={overview.training.targetsWithEvidence} />
          </div>
        </section>

        <section className="org-section">
          <h2>{t('老师授课节数', 'Lessons by teacher')}</h2>
          {overview.teacherLoad.length === 0 ? (
            <p className="org-empty">{t('这段时间没有老师授课。', 'No lessons were assigned to teachers in this period.')}</p>
          ) : (
            <div className="org-list">
              {overview.teacherLoad.map((teacher) => (
                <MetricRow
                  key={teacher.displayName}
                  label={teacher.displayName}
                  detail={t(`其中完成 ${teacher.completedSessionCount} 节`, `${teacher.completedSessionCount} completed`)}
                  value={teacher.sessionCount}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {canReadFinance && (
        <section className="org-section" id="credit-adjustments">
          <h2>{t('课时调整记录', 'Credit changes')}</h2>
          <p className="org-lead">{t('这里记录课时调整、退款、到期和撤销的变动。打开学员课包可查看余额。', 'Changes include adjustments, refunds, expired credits and corrections. Open a student’s package to see the balance.')}</p>
          {adjustments.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载明细…', 'Loading history…')}</LoadingIndicator></p> : adjustments.error ? (
            <p role="alert">{adjustments.error}</p>
          ) : !adjustments.result?.items.length ? (
            <p className="org-empty">{t('暂无课时调整。', 'No credit adjustments were found.')}</p>
          ) : (
            <div className="org-list">
              {adjustments.result.items.map((adjustment) => {
                const entry = adjustment.ledgerEntry;
                return (
                  <div className="org-row" key={entry.id}>
                    <div className="org-row-main">
                      <div className="org-row-title">
                        <AppLink
                          href={`/org/${orgSlug}/students/${adjustment.student.id}/packages`}
                          prefetch={false}
                        >
                          {adjustment.student.displayName}
                        </AppLink>
                        {' '}{adjustment.studentPackage.productName}
                      </div>
                      <div className="org-row-meta">
                        {platform && entry.entryType === 'reversal' ? t('撤销变动', 'Correction') : creditLedgerEntryLabel(entry.entryType, t)} / {entry.delta > 0 ? `+${entry.delta}` : entry.delta} {adjustment.studentPackage.creditUnit === 'minute' ? t('分钟', 'minutes') : t('课时', 'lessons')} / {teachingDateTime(entry.createdAt)}
                      </div>
                      <div className="org-row-meta">{entry.reason || t('未填写原因', 'No reason provided')} / {entry.actorDisplayName}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {adjustments.result && (
            <TeachingPagination
              page={adjustments.result.page}
              pageSize={adjustments.result.pageSize}
              total={adjustments.result.total}
              baseHref={`/org/${orgSlug}/operations`}
            />
          )}
        </section>
      )}
    </>
  );
}
