'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { useCallback, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { ChevronRight, UserRound } from '@app-foundation/icons/lucide';
import { hasTeachingPermission } from '@cuberoot/shared/teaching';
import { useT } from '@/hooks/useT';
import AppLink from '@/components/AppLink';
import SearchInput from '@/components/SearchInput';
import { useClearTeachingSearch } from '@/components/teaching/useTeachingSession';
import { createTeachingStudent, listTeachingStudents, type TeachingOrganizationAccess, type TeachingStudent } from '@/lib/teaching-saas-api';
import OrgEmpty from '../../_components/OrgEmpty';
import OrgWorkspace from '../../_components/OrgWorkspace';
import { ClassField, useClassOptions } from '../../_components/TeachingPlacement';
import { OrgCreationForm, OrgListHeading, useOrgCreation } from '../../_components/OrgCreationDialog';
import {
  entityStatusLabel,
  MutationMessage,
  TeachingPagination,
  teachingErrorMessage,
  useOperationKey,
  useTeachingPage,
} from '../../_components/OrgUi';

const PAGE_SIZE = 25;

export default function OrganizationStudentsPage() {
  const params = useParams<{ orgSlug: string }>();
  const orgSlug = params.orgSlug;
  return <OrgWorkspace orgSlug={orgSlug}>{(organization) => <StudentsContent orgSlug={orgSlug} organization={organization} />}</OrgWorkspace>;
}

function StudentsContent({ orgSlug, organization }: { orgSlug: string; organization: TeachingOrganizationAccess }) {
  const { role } = organization;
  const t = useT();
  const canManage = organization.status === 'active' && hasTeachingPermission(role, 'student:manage');
  const creation = useOrgCreation(canManage, t('添加学员', 'Add student'));
  const options = useClassOptions(orgSlug, creation.visible);
  const [query, setQuery] = useQueryStates({
    q: parseAsString.withDefault(''), page: parseAsInteger.withDefault(1), groupId: parseAsString.withDefault(''),
  });
  const [chosenGroup, setChosenGroup] = useState<string>();
  const groupId = chosenGroup ?? query.groupId;
  useClearTeachingSearch(setQuery);
  const page = Math.max(1, query.page);
  const q = query.q.trim();
  const loader = useCallback(() => listTeachingStudents(orgSlug, page, PAGE_SIZE, q), [orgSlug, page, q]);
  const students = useTeachingPage(loader);
  const operationKey = useOperationKey();
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<TeachingStudent>();
  const [mutationError, setMutationError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!creation.visible || submitting) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const displayName = String(data.get('displayName') ?? '').trim();
    if (!displayName) { setMutationError(t('请填写姓名或昵称。', 'Enter a name or nickname.')); return; }
    if (groupId && !options.active.some(item => item.id === groupId)) {
      setMutationError(t('请选择学员所属的班级。', 'Select a class for this student.'));
      return;
    }
    setSubmitting(true);
    setCreated(undefined);
    setMutationError('');
    try {
      const student = await createTeachingStudent(orgSlug, {
        displayName, ...(groupId && { groupId }),
        externalRef: String(data.get('externalRef') ?? '').trim() || null,
      }, operationKey.get());
      form.reset();
      setChosenGroup(undefined);
      operationKey.reset();
      students.reload();
      setCreated(student);
      creation.close();
      if (query.groupId) void setQuery({ groupId: null });
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <OrgListHeading creation={creation} title={t('学员管理', 'Students')} legacyTitle={t('学员', 'Students')}
        lead={t('学员资料按机构隔离，老师只会看到自己负责范围内的学员。', 'Student profiles are isolated by organization. Teachers only see students in their assigned scope.')}
      />
      {canManage && created && <div className="org-row-action org-next-action" role="status">
        <span>{t('学员已创建', 'Student added')} {created.displayName}</span>
        {created.id && <>
          {!created.groups?.length && hasTeachingPermission(role, 'session:create') &&
            <AppLink className="btn-primary" href={`/org/${orgSlug}/sessions?studentId=${created.id}&create=1`} prefetch={false}>
              {t('安排课次', 'Schedule lesson')}
            </AppLink>}
          {created.groups?.[0] && <AppLink className="btn-primary"
            href={`/org/${orgSlug}/classes/${created.groups[0].groupId}`} prefetch={false}>
            {t('查看班级', 'View class')}
          </AppLink>}
          <AppLink className="btn-secondary" href={`/org/${orgSlug}/students/${created.id}#student-invite`} prefetch={false}>
            {t('邀请学员', 'Invite student')}
          </AppLink>
        </>}
      </div>}
      <div className="org-list-toolbar">
        <h2>{t('学员名册', 'Student roster')}</h2>
        <SearchInput className="org-roster-search" type="search" withSearchIcon maxLength={120}
          ariaLabel={t('按姓名或外部编号搜索学员', 'Search students by name or external reference')}
          placeholder={t('搜索学员', 'Search students')} debounceMs={220} value={query.q}
          onChange={value => { void setQuery({ q: value || null, page: 1 }); }} />
      </div>

      {students.loading ? <ClientLoadStatus /> : students.error ? (
        <MutationMessage message={students.error} error retry={students.reload} />
      ) : !students.result?.items.length ? (
        creation.platform ? <OrgEmpty icon="students"
          title={q ? t('没有匹配的学员', 'No matching students')
            : canManage ? t('还没有学员', 'No students yet') : t('暂无可见学员', 'No students to show')}
          detail={q ? t('试试其他姓名或外部编号。', 'Try another name or external reference.')
            : canManage ? t('可直接添加学员，也可从班级详情邀请学员加入。', 'Add students directly or invite them from a class page.')
            : organization.status === 'active' && (role === 'teacher' || role === 'assistant')
              ? t('请联系管理员分配班级。', 'Ask your administrator to assign a class.') : undefined}
        /> :
        <p className="org-empty">{q ? t('没有匹配的学员。', 'No matching students.')
          : canManage ? t('可直接添加学员，也可从班级详情邀请学员加入。', 'Add students directly or invite them from a class page.')
            : organization.status === 'active' && (role === 'teacher' || role === 'assistant')
              ? t('还没有负责的学员。请联系管理员分配班级。', 'Ask your administrator to assign a class.')
              : t('还没有可见的学员。', 'No students are visible yet.')}</p>
      ) : (
        <div className={creation.platform ? 'org-list org-directory-list' : 'org-list'}>
          {students.result.items.map((student) => (
            <AppLink className="org-row org-row-link" href={`/org/${orgSlug}/students/${student.id}`} prefetch={false} key={student.id}>
              {creation.platform && <UserRound className="org-directory-icon" size={20} aria-hidden />}
              <div className="org-row-main">
                <div className="org-row-title">{student.displayName}
                  {creation.platform && student.externalRef && <span className="org-directory-ref">{student.externalRef}</span>}
                </div>
                {student.groups?.length ? student.groups.map(group =>
                  <div key={group.groupId} className="org-row-meta">{[group.campusName, group.groupName].filter(Boolean).join(' / ')}</div>)
                  : canManage && <div className="org-row-meta">{t('当前未分班', 'No current class')}</div>}
                {!creation.platform && student.externalRef && <div className="org-row-meta">{student.externalRef}</div>}
              </div>
              <span className="org-status">
                {creation.platform && <span data-state={student.accountUserId === null ? undefined : 'linked'}>{student.accountUserId === null ? t('未绑定', 'Not linked') : t('已绑定', 'Linked')}</span>}
                {entityStatusLabel(student.status, t)}
              </span>
              {creation.platform && <ChevronRight size={16} aria-hidden />}
            </AppLink>
          ))}
        </div>
      )}
      {!students.loading && !students.error && students.result && <TeachingPagination page={students.result.page} pageSize={students.result.pageSize}
        total={students.result.total} baseHref={`/org/${orgSlug}/students`} query={{ q }} />}

      <OrgCreationForm creation={creation} submitting={submitting} onSubmit={submit} submitDisabled={!!groupId && !options.active.some(item => item.id === groupId)}
        legacyTitle={t('新建学员', 'Create student')}
        submitLabel={t('新建学员', 'Create student')}
        onChange={() => { operationKey.reset(); setCreated(undefined); }}
        onCancel={() => { setChosenGroup(undefined); operationKey.reset(); setMutationError(''); if (query.groupId) void setQuery({ groupId: null }); }}
        hint={t('建档后即可排课，也可以稍后再分班。', 'Schedule lessons right away or add the student to a class later.')}
        error={mutationError}>
        <label id="add-student">{t('姓名或昵称', 'Name or nickname')}<input className="org-form-control" name="displayName" required maxLength={160} autoComplete="off" /></label>
        <label>{t('外部编号（可选）', 'External reference (optional)')}<input autoComplete="off" className="org-form-control" name="externalRef" maxLength={100} autoCapitalize="none" /></label>
        <ClassField options={options} value={groupId} onChange={setChosenGroup} optionalLabel={t('暂不分班', 'No class for now')} />
      </OrgCreationForm>
    </>
  );
}
