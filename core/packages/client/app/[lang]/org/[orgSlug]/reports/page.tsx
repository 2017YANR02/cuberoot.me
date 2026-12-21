'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import {
  hasTeachingPermission,
  type TeachingOrganizationRole,
  type TeachingWeeklyReport,
} from '@cuberoot/shared/teaching';
import { addDaysToKey, dayKeyIn } from '@/lib/calendar-format';
import AppLink from '@/components/AppLink';
import { StudentSearch } from '../../_components/StudentSearch';
import { DateInput } from '@/components/DateInput';
import { useT } from '@/hooks/useT';
import {
  generateTeachingWeeklyReport,
  listTeachingStudents,
  listTeachingWeeklyReports,
  type TeachingStudent,
} from '@/lib/teaching-saas-api';
import { ChevronRight } from '@app-foundation/icons/lucide';
import { OrgGlyph } from '@/components/platform/OrgGlyph';
import OrgEmpty from '../../_components/OrgEmpty';
import OrgWorkspace from '../../_components/OrgWorkspace';
import { OrgCreationForm, OrgListHeading, useOrgCreation } from '../../_components/OrgCreationDialog';
import {
  entityStatusLabel,
  MutationMessage,
  TeachingPagination,
  teachingErrorMessage,
  useOperationKey,
  useTeachingPage,
  schoolZoneLabel,
} from '../../_components/OrgUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

const PAGE_SIZE = 25;
const STUDENT_OPTION_LIMIT = 25;

function mondayOf(day: string) {
  const weekday = new Date(day + 'T00:00:00Z').getUTCDay();
  return addDaysToKey(day, -((weekday + 6) % 7));
}

function isIsoMonday(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf())
    && date.toISOString().slice(0, 10) === value
    && date.getUTCDay() === 1;
}

export default function OrganizationReportsPage() {
  const params = useParams<{ orgSlug: string }>();
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => <ReportsContent orgSlug={params.orgSlug} page={page} timezone={organization.timezone} role={organization.role} writable={organization.status === 'active'} />}
    </OrgWorkspace>
  );
}

function ReportsContent({ orgSlug, page, timezone, role, writable }: { timezone: string; orgSlug: string; page: number; role: TeachingOrganizationRole; writable: boolean }) {
  const t = useT();
  const operationKey = useOperationKey();
  const loader = useCallback(() => listTeachingWeeklyReports(orgSlug, page, PAGE_SIZE), [orgSlug, page]);
  const reports = useTeachingPage(loader);
  const [students, setStudents] = useState<TeachingStudent[]>([]);
  const [studentTotal, setStudentTotal] = useState(0);
  const [studentPage, setStudentPage] = useState(1);
  const [studentQuery, setStudentQuery] = useState('');
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [generated, setGenerated] = useState<TeachingWeeklyReport | null>(null);
  const [message, setMessage] = useState('');
  const [mutationError, setMutationError] = useState('');
  const creation = useOrgCreation(writable && hasTeachingPermission(role, 'report:manage'), t('生成周报', 'Create report'));
  const [retry, setRetry] = useState(0);
  const [week, setWeek] = useState('');
  useEffect(() => {
    if (creation.visible) setWeek(mondayOf(dayKeyIn(timezone, Date.now())));
  }, [creation.visible, timezone]);
  function chooseWeek(date: string) {
    setWeek(date ? mondayOf(date) : '');
    creation.markDirty();
    operationKey.reset();
    setGenerated(null);
    setMessage('');
    setMutationError('');
  }

  useEffect(() => {
    if (!creation.visible) return;
    let cancelled = false;
    setStudentsLoading(true);
    setStudentsError('');
    void listTeachingStudents(orgSlug, studentPage, STUDENT_OPTION_LIMIT, studentQuery).then((result) => {
      if (cancelled) return;
      setStudents(result.items);
      setStudentTotal(result.total);
    }).catch((reason: unknown) => {
      if (!cancelled) setStudentsError(teachingErrorMessage(reason, t));
    }).finally(() => {
      if (!cancelled) setStudentsLoading(false);
    });
    return () => { cancelled = true; };
  }, [creation.visible, orgSlug, studentPage, studentQuery, retry, t]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (studentsLoading || studentsError || !students.length) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const studentId = String(data.get('studentId') ?? '').trim();
    const weekStart = String(data.get('weekStart') ?? '').trim();
    if (!studentId) {
      setMutationError(t('请选择学员。', 'Select a student.'));
      return;
    }
    if (!isIsoMonday(weekStart)) {
      setMutationError(t('周开始日期必须是有效的周一日期。', 'The week start must be a valid Monday date.'));
      return;
    }
    setSubmitting(true);
    setGenerated(null);
    setMessage('');
    setMutationError('');
    try {
      const report = await generateTeachingWeeklyReport(orgSlug, { studentId, weekStart }, operationKey.get(JSON.stringify([studentId, weekStart])));
      setGenerated(report);
      operationKey.reset();
      reports.reload();
      if (creation.platform) { creation.close(); setStudentPage(1); setStudentQuery(''); }
      setMessage(t('每周报告已生成。', 'Weekly report generated.'));
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <OrgListHeading creation={creation} title={t('教学周报', 'Weekly reports')}
        legacyTitle={t('每周教学报告', 'Weekly teaching reports')} message={message} lead={t('汇总课次、出勤、反馈和练习记录。草稿仅供教职员工查看，发布时可选择学生和家长。', 'Summarize lessons, attendance, feedback and practice. Drafts are for staff. Choose who can read the report when publishing.')} />
      {generated && creation.platform && <div className="org-row-action"><AppLink className="btn-secondary" href={`/org/${orgSlug}/reports/${generated.id}`} prefetch={false}>
        {t('打开刚生成的报告', 'Open the generated report')}
      </AppLink></div>}
      {reports.loading ? <ClientLoadStatus /> : reports.error ? (
        <MutationMessage message={reports.error} error retry={reports.reload} />
      ) : !reports.result?.items.length ? (
        creation.platform ? <OrgEmpty icon="reports"
          title={t('暂无教学周报', 'No weekly reports yet')}
          detail={creation.allowed ? t('选择学员和报告周生成草稿，发布前仅教职员工可见。', 'Choose a student and week to draft a report. Only staff can see it until you publish.') : undefined}
        /> :
        <p className="org-empty">{creation.allowed ? t('选择学员和报告周，即可生成第一份草稿。', 'Choose a student and week to create the first draft.') : t('还没有每周报告。', 'No weekly reports yet.')}</p>
      ) : (
        <div className={creation.platform ? 'org-list org-directory-list' : 'org-list'}>
          {reports.result.items.map((report) => (
            <AppLink
              className="org-row org-row-link"
              href={`/org/${orgSlug}/reports/${report.id}`}
              prefetch={false}
              key={report.id}
            >
              {creation.platform && <OrgGlyph className="org-directory-icon" name="reports" />}
              <div className="org-row-main">
                <div className="org-row-title">{report.studentDisplayNameSnapshot}</div>
                <div className="org-row-meta">
                  {report.weekStart} – {report.weekEnd}
                </div>
              </div>
              <div className="report-stage">
                <span className="org-status" data-state={report.status}>{entityStatusLabel(report.status, t)}</span>
                {report.status === 'draft' && creation.allowed && <span>{t('填写评语', 'Add comments')}</span>}
              </div>
              {creation.platform && <ChevronRight size={16} aria-hidden />}
            </AppLink>
          ))}
        </div>
      )}
      {reports.result && (
        <TeachingPagination
          page={reports.result.page}
          pageSize={reports.result.pageSize}
          total={reports.result.total}
          baseHref={`/org/${orgSlug}/reports`}
        />
      )}

      <OrgCreationForm creation={creation} submitting={submitting} onSubmit={submit}
        submitDisabled={studentsLoading || !!studentsError || !students.length}
        onChange={() => { operationKey.reset(); setGenerated(null); setMessage(''); setMutationError(''); }}
        onCancel={() => { operationKey.reset(); setMutationError(''); setStudentPage(1); setStudentQuery(''); }}
        error={mutationError} message={message} legacyTitle={t('生成报告', 'Generate report')}
        hint={t('选一周生成草稿。发布前只有教职员工可以查看。', 'Choose a week to draft a report. Only staff can see it until you publish.')}>
        <StudentSearch value={studentQuery} onChange={next => { setStudentQuery(next); setStudentPage(1); operationKey.reset(); }} />
        {studentsError ? <div className="org-field-wide">
          <MutationMessage message={studentsError} error />
          <button className="btn-secondary" type="button" onClick={() => setRetry(n => n + 1)}>{t('重试', 'Retry')}</button>
        </div> : !studentsLoading && !students.length && <p className="org-field-wide">{t('暂无可选学员。', 'No students are available.')}</p>}
        <label>{t('学员', 'Student')}{studentsLoading && <LoadingIndicator />}
          <select className="org-form-control" name="studentId" disabled={studentsLoading || !!studentsError || !students.length} defaultValue="" required key={studentPage + ':' + studentQuery}>
            <option value="" disabled>{studentsLoading ? t('正在加载学员…', 'Loading students…') : t('请选择学员', 'Select a student')}</option>
            {students.map((student) => <option value={student.id} key={student.id}>{student.displayName}
              {(studentTotal > students.length || students.some(other => other.id !== student.id && other.displayName === student.displayName))
                && ` (${student.externalRef || student.id.slice(-6)})`}</option>)}
          </select>
        </label>
        <label>{t('报告周（任选一天）', 'Week (pick any day)')}<DateInput name="weekStart" required
          value={week} clearable={false} onChange={chooseWeek} /></label>
        <div className="org-compact-row org-field-wide">
          <button type="button" className="btn-secondary" onClick={() => chooseWeek(dayKeyIn(timezone, Date.now()))}>{t('本周', 'This week')}</button>
          <button type="button" className="btn-secondary" onClick={() => chooseWeek(addDaysToKey(dayKeyIn(timezone, Date.now()), -7))}>{t('上周', 'Last week')}</button>
          {week && <span className="org-help" role="status">{week} – {addDaysToKey(week, 6)} ({schoolZoneLabel(timezone, t)})</span>}
        </div>
        {studentTotal > STUDENT_OPTION_LIMIT && (
          <div className="org-form-actions">
            <button
              className="org-secondary-button"
              type="button"
              disabled={studentsLoading || studentPage <= 1}
              onClick={() => { setStudentPage((value) => value - 1); operationKey.reset(); }}
            >
              {t('上一组学员', 'Previous students')}
            </button>
            <span className="org-help">
              {t(
                `第 ${studentPage} / ${Math.ceil(studentTotal / STUDENT_OPTION_LIMIT)} 页`,
                `Page ${studentPage} of ${Math.ceil(studentTotal / STUDENT_OPTION_LIMIT)}`,
              )}
            </span>
            <button
              className="org-secondary-button"
              type="button"
              disabled={studentsLoading || studentPage >= Math.ceil(studentTotal / STUDENT_OPTION_LIMIT)}
              onClick={() => { setStudentPage((value) => value + 1); operationKey.reset(); }}
            >
              {t('下一组学员', 'Next students')}
            </button>
          </div>
        )}
        {generated && !creation.platform && <AppLink href={`/org/${orgSlug}/reports/${generated.id}`} prefetch={false}>
          {t('打开刚生成的报告', 'Open the generated report')}
        </AppLink>}
      </OrgCreationForm>
    </>
  );
}
