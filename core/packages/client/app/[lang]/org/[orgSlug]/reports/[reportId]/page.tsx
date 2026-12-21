'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import MoreToggle from '@/components/MoreToggle';
import { teachingDateTime } from '@/components/teaching/TeachingUi';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import {
  TEACHING_WEEKLY_REPORT_VISIBILITIES,
  hasTeachingPermission,
  type TeachingOrganizationRole,
  type TeachingWeeklyReport,
  type TeachingWeeklyReportVisibility,
} from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import WeeklyReportSections, { teachingVisibilityLabel } from '@/components/teaching/WeeklyReportSections';
import { useT } from '@/hooks/useT';
import { getTeachingWeeklyReport, publishTeachingWeeklyReport } from '@/lib/teaching-saas-api';
import OrgWorkspace from '../../../_components/OrgWorkspace';
import {
  entityStatusLabel,
  schoolZoneLabel,
  MutationMessage,
  teachingErrorMessage,
  teachingRoleLabel,
  useOperationKey,
} from '../../../_components/OrgUi';

export default function WeeklyReportPage() {
  const params = useParams<{ orgSlug: string; reportId: string }>();
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => (
        <ReportContent key={params.reportId} orgSlug={params.orgSlug} reportId={params.reportId} role={organization.role} writable={organization.status === 'active'} />
      )}
    </OrgWorkspace>
  );
}

function ReportContent({ orgSlug, reportId, role, writable }: {
  orgSlug: string;
  reportId: string;
  role: TeachingOrganizationRole;
  writable: boolean;
}) {
  const t = useT();
  const operationKey = useOperationKey();
  const [report, setReport] = useState<TeachingWeeklyReport | null>(null);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [mutationError, setMutationError] = useState('');
  const [audience, setAudience] = useState<TeachingWeeklyReportVisibility>();
  const canManage = writable && hasTeachingPermission(role, 'report:manage');

  const loadReport = useCallback(async () => {
    try {
      setReport(await getTeachingWeeklyReport(orgSlug, reportId));
      setLoadError('');
    } catch (reason) {
      setLoadError(teachingErrorMessage(reason, t));
    }
  }, [orgSlug, reportId, t]);

  useEffect(() => { void loadReport(); }, [loadReport]);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage || submitting || report?.status !== 'draft') return;
    const data = new FormData(event.currentTarget);
    const teacherSummary = String(data.get('teacherSummary') ?? '').trim();
    const nextWeekPlan = String(data.get('nextWeekPlan') ?? '').trim();
    const rawVisibility = String(data.get('visibility') ?? '');
    if (teacherSummary.length < 1 || teacherSummary.length > 5_000
      || nextWeekPlan.length < 1 || nextWeekPlan.length > 5_000) {
      setMutationError(t('本周总结和下周计划都需填写，且各不超过 5000 字。', 'Complete both fields with no more than 5,000 characters each.'));
      return;
    }
    if (!(TEACHING_WEEKLY_REPORT_VISIBILITIES as readonly string[]).includes(rawVisibility)) {
      setMutationError(t('请选择有效的发布范围。', 'Select a valid publication audience.'));
      return;
    }
    const visibility = rawVisibility as TeachingWeeklyReportVisibility;
    setSubmitting(true);
    setMessage('');
    setMutationError('');
    try {
      const published = await publishTeachingWeeklyReport(
        orgSlug,
        reportId,
        { teacherSummary, nextWeekPlan, visibility },
        operationKey.get(),
      );
      setReport(published);
      operationKey.reset();
      setMessage(t('每周报告已发布。', 'Weekly report published.'));
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) return <MutationMessage message={loadError} error retry={loadReport} />;
  if (!report) return <ClientLoadStatus label={{ zh: '正在加载每周报告…', en: 'Loading weekly report…' }} />;

  const selected = audience ?? report.visibility;
  return (
    <div className="school-week-page">
      <AppLink className="school-list-return" href={`/org/${orgSlug}/reports`} prefetch={false}>{t('每周报告列表', 'Weekly report list')}</AppLink>
      <div className="school-week-heading">
        <h2>{report.studentDisplayNameSnapshot}</h2>
        <span data-state={report.status}>{entityStatusLabel(report.status, t)}</span>
      </div>
      <div className="work-facts">
        <span>{report.weekStart} – {report.weekEnd}</span>
        {report.status === 'published' && <span>{teachingVisibilityLabel(report.visibility, t)}</span>}
        {canManage && report.status === 'draft' && <a className="btn-secondary" href="#report-comments">{t('填写评语', 'Add comments')}</a>}
      </div>


      <WeeklyReportSections
        aggregate={report.aggregate}
        teacherSummary={report.teacherSummary}
        nextWeekPlan={report.nextWeekPlan}
        assignmentHref={(assignmentId) => `/org/${orgSlug}/training/assignments/${assignmentId}`}
      />

      {canManage && report.status === 'draft' && (
        <section className="org-section" id="report-comments">
          <h2>{t('老师评语', 'Teacher comments')}</h2>
          <form className="org-form" onSubmit={publish} onChange={() => { operationKey.reset(); setMessage(''); }}>
            <fieldset disabled={submitting}>
              <label className="report-comment">{t('本周总结', 'Weekly summary')}
                <textarea autoComplete="off" className="org-form-control org-form-textarea" name="teacherSummary" required minLength={1} maxLength={5_000} defaultValue={report.teacherSummary} />
              </label>
              <label className="report-comment">{t('下周计划', 'Next week plan')}
                <textarea autoComplete="off" className="org-form-control org-form-textarea" name="nextWeekPlan" required minLength={1} maxLength={5_000} defaultValue={report.nextWeekPlan} />
              </label>
              <label className="org-field-wide report-audience">{t('发布范围', 'Publication audience')}
                <select className="org-form-control" name="visibility" value={selected} onChange={event => setAudience(event.target.value as TeachingWeeklyReportVisibility)}>
                  {TEACHING_WEEKLY_REPORT_VISIBILITIES.map((visibility) => (
                    <option value={visibility} key={visibility}>{teachingVisibilityLabel(visibility, t)}</option>
                  ))}
                </select>
                <small className="org-help">{selected === 'staff_only' ? t('发布后仅教职员工可见，学生和家长看不到。', 'Staff only. Students and guardians will not see this report.')
                  : selected === 'student' ? t('已关联账号的学生本人可见，家长看不到。', 'The linked student can view this report. Guardians cannot.')
                    : t('已关联账号的学生和监护人都能看到本周总结与下周计划。', 'The linked student and guardians can read your summary and next steps.')}</small>
              </label>
              <div className="org-form-actions">
                <button className="btn-primary" type="submit">{submitting ? t('发布中…', 'Publishing…') : selected === 'staff_only'
                    ? t('仅向教职员工发布', 'Publish for staff only')
                    : t(`发布给${teachingVisibilityLabel(selected, t)}`, `Publish (${teachingVisibilityLabel(selected, t)})`)}</button>
              </div>
            </fieldset>
          </form>
        </section>
      )}
      <MutationMessage message={mutationError || message} error={!!mutationError} />
      <details className="school-week-info">
        <MoreToggle as="summary">{t('版本与发布信息', 'Revision and publication details')}</MoreToggle>
        <dl className="school-week-facts">
          <div><dt>{t('版本', 'Revision')}</dt><dd>{report.revision}</dd></div>
          {report.status === 'published' && <div><dt>{t('发布范围', 'Publication audience')}</dt><dd>{teachingVisibilityLabel(report.visibility, t)}</dd></div>}
          <div><dt>{t('生成人', 'Generated by')}</dt><dd>{report.generatedByDisplayNameSnapshot}　{teachingRoleLabel(report.generatedByRoleSnapshot, t)}</dd></div>
          <div><dt>{t('生成时间', 'Generated at')}</dt><dd>{teachingDateTime(report.generatedAt)}</dd></div>
          {report.publishedByDisplayNameSnapshot && <div><dt>{t('发布人', 'Published by')}</dt><dd>{report.publishedByDisplayNameSnapshot}</dd></div>}
          {report.publishedAt && <div><dt>{t('发布时间', 'Published at')}</dt><dd>{teachingDateTime(report.publishedAt)}</dd></div>}
        </dl>
        {report.timezoneSnapshot && <p>{schoolZoneLabel(report.timezoneSnapshot, t)}</p>}
      </details>
    </div>
  );
}
