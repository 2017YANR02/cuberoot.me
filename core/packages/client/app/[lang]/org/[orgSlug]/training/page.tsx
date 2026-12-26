'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { hasTeachingPermission, type TeachingGroup, type TeachingOrganizationRole, type TeachingTrainingTemplateVersion } from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import {
  createTeachingTrainingTemplate,
  getTeachingGroup,
  getTeachingStudent,
  listTeachingGroups,
  listTeachingStudents,
  listTeachingTrainingAssignments,
  listTeachingTrainingTemplates,
  listTeachingTrainingTemplateVersions,
  type TeachingStudent,
} from '@/lib/teaching-saas-api';
import { localPracticeTime, PracticeStatus } from '@/components/teaching/TrainingWindow';
import TrainingAssignmentForm from '../../_components/TrainingAssignmentForm';
import { ChevronRight } from '@app-foundation/icons/lucide';
import { OrgGlyph } from '@/components/platform/OrgGlyph';
import OrgEmpty from '../../_components/OrgEmpty';
import OrgWorkspace from '../../_components/OrgWorkspace';
import { OrgCreationForm, OrgListHeading, useOrgCreation } from '../../_components/OrgCreationDialog';
import { entityStatusLabel, MutationMessage, TeachingPagination, teachingErrorMessage, useOperationKey, useTeachingPage } from '../../_components/OrgUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

const PAGE_SIZE = 25;
const OPTION_LIMIT = 100;

export default function OrganizationTrainingPage() {
  const params = useParams<{ orgSlug: string }>();
  return <OrgWorkspace orgSlug={params.orgSlug}>{organization =>
    <TrainingContent key={params.orgSlug} orgSlug={params.orgSlug} role={organization.role} writable={organization.status === 'active'} />
  }</OrgWorkspace>;
}

const views = ['assignments', 'templates'] as const;

function TrainingContent({ orgSlug, role, writable }: { orgSlug: string; role: TeachingOrganizationRole; writable: boolean }) {
  const t = useT();
  const [{ page: rawPage, tab, studentId, groupId }, setQuery] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    studentId: parseAsString, groupId: parseAsString,
    tab: parseAsStringLiteral(views).withDefault('assignments'),
  });
  const page = Math.max(1, rawPage);
  const creation = useOrgCreation(writable && hasTeachingPermission(role, 'training:assignment:manage'), t('布置作业', 'Assign homework'));
  const assignment = {
    ...creation,
    close() {
      creation.close();
      if (studentId !== null || groupId !== null) void setQuery({ studentId: null, groupId: null });
    },
  };
  const template = useOrgCreation(writable && hasTeachingPermission(role, 'training:template:manage'), t('新建模板', 'New template'), 'template');
  const templatesVisible = template.platform && tab === 'templates';
  const showTemplates = () => void setQuery({ tab: 'templates', page: null });
  const [saved, setSaved] = useState<{ href: string; label: string }>();
  const assignmentPage = templatesVisible ? 1 : page;
  const templatePage = templatesVisible ? page : 1;
  const assignmentLoader = useCallback(() => listTeachingTrainingAssignments(orgSlug, assignmentPage, PAGE_SIZE), [orgSlug, assignmentPage]);
  const templateLoader = useCallback(() => listTeachingTrainingTemplates(orgSlug, templatePage, OPTION_LIMIT), [orgSlug, templatePage]);
  const assignments = useTeachingPage(assignmentLoader);
  const templates = useTeachingPage(templateLoader);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [versions, setVersions] = useState<TeachingTrainingTemplateVersion[]>([]);
  const [groupTotal, setGroupTotal] = useState(0);
  const [studentTotal, setStudentTotal] = useState(0);
  const [groups, setGroups] = useState<TeachingGroup[]>([]);
  const [students, setStudents] = useState<TeachingStudent[]>([]);
  const [initialStudent, setInitialStudent] = useState<TeachingStudent>();
  const [initialGroup, setInitialGroup] = useState<TeachingGroup>();
  const [optionsError, setOptionsError] = useState('');

  // Built-in assignments can open while saved exercises are loading.
  useEffect(() => {
    if (!assignment.visible || !templates.result || templates.loading || templates.error) return;
    let cancelled = false;
    const firstPage = templates.result.page === 1 ? Promise.resolve(templates.result)
      : listTeachingTrainingTemplates(orgSlug, 1, OPTION_LIMIT);
    void firstPage.then(result => Promise.allSettled(result.items.filter(item => item.status === 'active')
      .map(item => listTeachingTrainingTemplateVersions(orgSlug, item.id, 1, OPTION_LIMIT))))
      .then(pages => {
        if (!cancelled) setVersions(pages.flatMap(page => page.status === 'fulfilled' ? page.value.items : []));
      }).catch(() => { if (!cancelled) setVersions([]); });
    return () => { cancelled = true; };
  }, [assignment.visible, orgSlug, templates.result, templates.loading, templates.error]);

  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!assignment.visible) return;
    let cancelled = false;
    setOptionsLoading(true);
    setOptionsError('');
    void Promise.all([
      listTeachingGroups(orgSlug, 1, OPTION_LIMIT),
      listTeachingStudents(orgSlug, 1, OPTION_LIMIT),
    ]).then(async ([nextGroups, nextStudents]) => {
      if (cancelled) return;
      // Detail links can refer to someone beyond the first page. Keep those
      // recipients separate so subsequent pages retain their original offsets.
      const student = studentId ? nextStudents.items.find(item => item.id === studentId)
        ?? await getTeachingStudent(orgSlug, studentId) : undefined;
      const group = groupId ? nextGroups.items.find(item => item.id === groupId)
        ?? await getTeachingGroup(orgSlug, groupId) : undefined;
      if (!cancelled) {
        if ((studentId !== null && (student?.status !== 'active' || student.id !== studentId))
            || (groupId !== null && (group?.status !== 'active' || group.id !== groupId))) {
          setOptionsError(t('所选学员或班级已不可用，请重新选择。', 'The selected student or class is unavailable. Choose another recipient.'));
          return;
        }
        setInitialStudent(student);
        setInitialGroup(group);
        setGroups(nextGroups.items);
        setGroupTotal(nextGroups.total);
        setStudents(nextStudents.items);
        setStudentTotal(nextStudents.total);
      }
    }).catch((reason: unknown) => {
      if (!cancelled) setOptionsError(teachingErrorMessage(reason, t));
    }).finally(() => {
      if (!cancelled) setOptionsLoading(false);
    });
    return () => { cancelled = true; };
  }, [assignment.visible, orgSlug, studentId, groupId, t, retry]);

  const ready = !optionsLoading && !optionsError
    && (initialStudent?.id ?? null) === studentId && (initialGroup?.id ?? null) === groupId;
  const optionsHint = optionsError
    ? <span role="alert">{optionsError} <button type="button" className="btn-secondary" onClick={() => setRetry(n => n + 1)}>{t('重试', 'Retry')}</button></span>
    : optionsLoading ? <LoadingIndicator>{t('正在加载训练选项…', 'Loading practice options…')}</LoadingIndicator>
      : null;

  return (
    <>
      <OrgListHeading creation={assignment} title={t('训练任务', 'Training assignments')}
        lead={t('选择练习和学生即可发布，也可以只复制要求。', 'Choose an exercise and students, then publish the assignment or copy the instructions.')} />
      {assignment.platform && <div className="org-training-tabs">
        <LiquidGlassChips<(typeof views)[number]> ariaLabel={t('训练管理', 'Practice management')} value={tab}
          items={[{ value: 'assignments', label: t('作业列表', 'Assignments') }, { value: 'templates', label: t('常用练习', 'Saved exercises') }]}
          onChange={next => { if (tab !== next) { setSaved(undefined); void setQuery({ tab: next, page: null }); } }} />
        {templatesVisible && template.allowed && <button type="button" className="btn-secondary" aria-haspopup="dialog"
          ref={template.trigger} onClick={template.open}>{template.label}</button>}
      </div>}
      {saved && <p role="status"><AppLink className="org-secondary-button" href={saved.href} prefetch={false}>{saved.label}</AppLink></p>}
      {!templatesVisible && <>
        {assignments.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p> : assignments.error ? <MutationMessage message={assignments.error} error retry={assignments.reload} /> : !assignments.result?.items.length ? (
          assignment.platform ? <OrgEmpty icon="training"
            title={t('暂无作业', 'No homework to show')}
            detail={assignment.allowed ? t('为班级或学员布置练习后，可在这里查看进度和点评。', 'Assign practice to a class or student, then track progress and review their work here.') : undefined}
          /> :
          <p className="org-empty">{assignment.allowed
            ? t('选择班级或学员，布置智能魔方、计时、预判或公式练习。发布后可查看进度和点评。', 'Assign smart cube, timer, prediction or algorithm practice to classes or students. Track progress and review their work here.')
            : t('还没有可见训练任务。', 'No training assignments are visible yet.')}</p>
        ) : (
          <div className={assignment.platform ? 'org-list org-directory-list' : 'org-list'}>
            {assignments.result.items.map((task) => (
              <AppLink className="org-row org-row-link" href={`/org/${orgSlug}/training/assignments/${task.id}`} prefetch={false} key={task.id}>
                {assignment.platform && <OrgGlyph className="org-directory-icon" name="training" />}
                <div className="org-row-main">
                  <div className="org-row-title">{task.title}</div>
                  <div className="org-row-meta practice-facts">
                    <span>{task.scheduleKind === 'daily'
                      ? t(`每天 ${task.expectedCount} 次`, `${task.expectedCount} per day`)
                      : t(`共 ${task.expectedCount} 次`, `${task.expectedCount} ${task.expectedCount === 1 ? 'attempt' : 'attempts'}`)}</span>
                    <span>{task.endsAt
                      ? t(`${localPracticeTime(task.endsAt)} 截止`, `Due ${localPracticeTime(task.endsAt)}`)
                      : t('无截止时间', 'No deadline')}</span>
                  </div>
                </div>
                <PracticeStatus assignment={task} />
                {assignment.platform && <ChevronRight size={16} aria-hidden />}
              </AppLink>
            ))}
          </div>
        )}
        {assignments.result && <TeachingPagination page={assignments.result.page} pageSize={assignments.result.pageSize} total={assignments.result.total} baseHref={`/org/${orgSlug}/training`} />}
      </>}
      {(!template.platform || templatesVisible) && <section className="org-section">
        {!template.platform && <h2>{t('常用练习', 'Saved exercises')}</h2>}
        {templates.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p> : templates.error ? <MutationMessage message={templates.error} error retry={templates.reload} /> : !templates.result?.items.length ? (
          template.platform ? <OrgEmpty icon="templates"
            title={t('暂无常用练习', 'No saved exercises yet')}
            detail={template.allowed ? t('将常用练习保存为模板，下次布置作业时可直接选用。', 'Save a practice template to reuse it in future assignments.')
              : assignment.allowed ? t('无需模板也可以直接布置作业。', 'You can assign homework without a template.') : undefined}
          /> :
          <p className="org-empty">{t('还没有常用练习，可直接布置作业。', 'No saved exercises yet. You can still assign homework.')}</p>
        ) : (
          <div className={assignment.platform ? 'org-list org-directory-list' : 'org-list'}>
            {templates.result.items.map((template) => (
              <AppLink className="org-row org-row-link" href={`/org/${orgSlug}/training/templates/${template.id}`} prefetch={false} key={template.id}>
                {assignment.platform && <OrgGlyph className="org-directory-icon" name="templates" />}
                <div className="org-row-main"><div className="org-row-title">{template.name}</div>
                  {template.description && <div className="org-row-meta">{template.description}</div>}</div>
                <span className="org-status">{template.status !== 'active' ? entityStatusLabel(template.status, t)
                  : template.latestVersionNumber ? t('可布置', 'Ready') : t('待设置练习', 'Needs setup')}</span>
                {assignment.platform && <ChevronRight size={16} aria-hidden />}
              </AppLink>
            ))}
          </div>
        )}
        {templatesVisible && templates.result && <TeachingPagination page={templates.result.page} pageSize={templates.result.pageSize}
          total={templates.result.total} baseHref={`/org/${orgSlug}/training`} query={{ tab: 'templates' }} />}
      </section>}
      {template.visible && <CreateTemplateForm creation={template} orgSlug={orgSlug} onCreated={id => {
        templates.reload();
        if (template.platform) {
          template.close();
          showTemplates();
          setSaved({ href: `/org/${orgSlug}/training/templates/${id}`, label: t('模板已创建，设置练习内容', 'Template created. Set up the exercise') });
        }
      }} />}
      {assignment.visible && <section className={assignment.platform ? undefined : 'org-section'}>
        {!ready ? <OrgCreationForm creation={assignment} submitting={false} onSubmit={event => event.preventDefault()}
          submitDisabled hint={optionsHint}>{null}</OrgCreationForm>
          : <TrainingAssignmentForm orgSlug={orgSlug} creation={assignment}
          canAddStudents={hasTeachingPermission(role, 'student:manage')}
          initialStudent={initialStudent} initialGroup={initialGroup}
          initialStudentIds={initialStudent ? [initialStudent.id] : []} initialGroupIds={initialGroup ? [initialGroup.id] : []}
          versions={versions}
          groupTotal={groupTotal} studentTotal={studentTotal} groups={groups} students={students}
          onPendingDraft={assignments.reload} onSaved={(detail, count = 1) => {
            assignments.reload();
            assignment.close();
            if (assignment.platform) {
              void setQuery({ tab: null, page: null });
              setSaved(count > 1 ? { href: `/org/${orgSlug}/training`, label: t(`已发布 ${count} 项作业`, `Published ${count} assignments`) }
                : { href: `/org/${orgSlug}/training/assignments/${detail.assignment.id}`, label: detail.assignment.status === 'published'
                ? t('已发布，查看练习进度', 'Published. View progress')
                : t('已存草稿，继续编辑', 'Draft saved. Edit draft') });
            }
          }} />}
      </section>}
    </>
  );
}

function CreateTemplateForm({ orgSlug, onCreated, creation }: {
  orgSlug: string; onCreated: (id: string) => void; creation: ReturnType<typeof useOrgCreation>;
}) {
  const t = useT();
  const operationKey = useOperationKey();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const description = String(data.get('description') ?? '').trim();
    if (!name) { setError(t('请填写模板名称。', 'Enter a template name.')); return; }
    setSubmitting(true); setMessage(''); setError('');
    try {
      const result = await createTeachingTrainingTemplate(orgSlug, { name, description }, operationKey.get());
      form.reset(); operationKey.reset(); onCreated(result.id); setMessage(t('模板已创建。', 'Template created.'));
    } catch (reason) { setError(teachingErrorMessage(reason, t)); } finally { setSubmitting(false); }
  }
  return <OrgCreationForm creation={creation} legacyTitle="" submitting={submitting} error={error} message={message}
    submitLabel={t('创建模板', 'Create template')} onSubmit={submit} onChange={() => { operationKey.reset(); setMessage(''); }}>
    <label>{t('模板名称', 'Template name')}<input autoComplete="off" className="org-form-control" name="name" required maxLength={160} /></label>
    <label className="org-field-wide">{t('说明', 'Description')}<textarea autoComplete="off" className="org-form-control org-form-textarea" name="description" maxLength={2_000} /></label>
  </OrgCreationForm>;
}
