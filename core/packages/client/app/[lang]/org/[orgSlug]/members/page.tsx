'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { useCallback, useState, type FormEvent } from 'react';
import { UserRound } from '@app-foundation/icons/lucide';
import { useParams } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import { hasTeachingPermission, type TeachingOrganizationRole } from '@cuberoot/shared/teaching';
import { useT } from '@/hooks/useT';
import type { FriendSearchUser } from '@/lib/friends-api';
import { AccountIdentity, AccountLookup } from '../../_components/AccountLookup';
import { UserIdLabel } from '@/components/UserIdLabel';
import { TeachingApiError, createTeachingMember, listTeachingMembers, setTeachingMemberCampuses, type TeachingMember, type TeachingOrganizationAccess } from '@/lib/teaching-saas-api';
import { CampusDialog, TeacherCampuses, useCampuses } from '../../_components/TeachingPlacement';
import OrgWorkspace from '../../_components/OrgWorkspace';
import { OrgCreationForm, OrgListHeading, useOrgCreation } from '../../_components/OrgCreationDialog';
import {
  entityStatusLabel,
  MutationMessage,
  TeachingPagination,
  teachingErrorMessage,
  teachingRoleLabel,
  useOperationKey,
  useTeachingPage,
} from '../../_components/OrgUi';

type MemberRole = Exclude<TeachingOrganizationRole, 'owner'>;
const PAGE_SIZE = 25;
const BASE_ASSIGNABLE_ROLES = ['teacher', 'assistant', 'finance', 'viewer'] as const;

export default function OrganizationMembersPage() {
  const params = useParams<{ orgSlug: string }>();
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  return <OrgWorkspace orgSlug={params.orgSlug}>{(organization) => <MembersContent orgSlug={params.orgSlug} page={page} organization={organization} />}</OrgWorkspace>;
}

function MembersContent({ orgSlug, page, organization }: { orgSlug: string; page: number; organization: TeachingOrganizationAccess }) {
  const { role } = organization;
  const t = useT();
  const canManage = organization.status === 'active' && hasTeachingPermission(role, 'member:manage');
  const creation = useOrgCreation(canManage, t('添加成员', 'Add member'));
  const loader = useCallback(() => listTeachingMembers(orgSlug, page, PAGE_SIZE), [orgSlug, page]);
  const members = useTeachingPage(loader);
  const operationKey = useOperationKey();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<FriendSearchUser>();
  const [memberRole, setMemberRole] = useState<MemberRole>('teacher');
  const teaching = memberRole === 'teacher' || memberRole === 'assistant';
  const [editing, setEditing] = useState<TeachingMember>();
  const campuses = useCampuses(orgSlug, canManage);
  const names = new Map(campuses.items?.map(item => [item.id, item.name]));
  const roleHelp: Record<MemberRole, string> = {
    teacher: t('负责指定班级的教学，可布置和批改训练。', 'Teach assigned classes, assign practice and review work.'),
    assistant: t('协助上课和批改训练，不能布置训练。', 'Assist with lessons and review work. Cannot assign practice.'),
    finance: t('管理课包、课时和经营数据，不能查看学员档案。', 'Manage credits, packages and operations without access to student profiles.'),
    viewer: t('只能查看机构概览和成员名单。', 'View the organization overview and team roster only.'),
    admin: t('可管理全机构的学员、团队、教学和财务。请谨慎授予。', 'Can manage all students, staff, teaching and finances. Grant with care.'),
  };
  const assignableRoles: MemberRole[] = role === 'owner'
    ? ['admin', ...BASE_ASSIGNABLE_ROLES]
    : [...BASE_ASSIGNABLE_ROLES];

  function resetMember() {
    operationKey.reset();
    setSelected(undefined);
    setMemberRole('teacher');
    setError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!creation.visible || submitting) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const userId = Number(data.get('userId'));
    setMessage('');
    setError('');
    if (!selected || selected.userId !== userId || !Number.isSafeInteger(userId) || userId <= 0 ||
        data.get('role') !== memberRole || !assignableRoles.includes(memberRole)) {
      setError(t('请先选择账号和机构角色。', 'Choose an account and a role first.'));
      return;
    }
    const campusIds = data.getAll('campusIds').map(String).sort();
    if (teaching && (campusIds.length > 100
      || campusIds.some(id => !campuses.active.some(item => item.id === id)))) {
      setError(t('最多选择 100 个有效授课校区。', 'Choose up to 100 active teaching campuses.'));
      return;
    }
    setSubmitting(true);
    try {
      const input = { userId, role: memberRole, ...(teaching && { campusIds }) };
      await createTeachingMember(orgSlug, input, operationKey.get(JSON.stringify(input)));
      form.reset();
      resetMember();
      members.reload();
      const label = teachingRoleLabel(memberRole, t);
      setMessage(t(`已添加${label} ${selected.name}。`, `Added ${selected.name} as ${label}.`) +
        (teaching && campusIds.length ? t('建班或更换负责人时可选择该成员。', ' You can select this member when creating a class or changing its lead.') : ''));
      creation.close();
    } catch (reason) {
      setError(reason instanceof TeachingApiError && reason.code === 'CONFLICT'
        ? t('请核对账号是否已加入机构，以及所选校区是否可用。', 'Check whether the account is already a member and the campuses are available.')
        : teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <OrgListHeading creation={creation} title={t('团队成员', 'Team members')} legacyTitle={t('机构成员', 'Organization members')}
        lead={t('老师和助教可直接接受课次指派，也可在指定校区的班级任教。', 'Teachers and assistants can teach directly assigned lessons and classes at their campuses.')}
        message={message} />
      {campuses.error && !creation.visible && <MutationMessage message={campuses.error} error retry={campuses.reload} />}
      {canManage && editing && <CampusDialog orgSlug={orgSlug} name={editing.displayName} initial={editing.campusIds ?? []}
        onClose={() => setEditing(undefined)}
        onSave={async (ids, key) => {
          await setTeachingMemberCampuses(orgSlug, editing.userId, ids, key, editing.campusIds);
          members.reload();
          setMessage(t(`已更新${editing.displayName}的授课校区。`, `Updated teaching campuses for ${editing.displayName}.`));
        }} />}

      {members.loading ? <ClientLoadStatus /> : members.error ? (
        <MutationMessage message={members.error} error retry={members.reload} />
      ) : !members.result?.items.length ? (
        <p className="org-empty">{t('还没有可见成员。', 'No members are visible yet.')}</p>
      ) : (
        <div className={creation.platform ? 'org-list org-directory-list' : 'org-list'}>
          {members.result.items.map((member) => (
            <div className="org-row" key={member.userId}>
              {creation.platform && <UserRound className="org-directory-icon" size={20} aria-hidden />}
              <div className="org-row-main">
                <div className="org-row-title">{member.displayName}</div>
                <div className="org-row-meta org-member-meta">{teachingRoleLabel(member.role, t)}<UserIdLabel userId={member.userId} /></div>
                {canManage && (member.role === 'teacher' || member.role === 'assistant') && campuses.items &&
                  <div className="org-row-meta">{member.campusIds?.length
                    ? member.campusIds.map(id => names.get(id) ?? t('校区不可用', 'Campus unavailable')).join(t('、', ', '))
                    : t('未设置授课校区', 'No teaching campuses')}</div>}
              </div>
              <div className="org-status">
                {entityStatusLabel(member.status, t)}
                {canManage && member.status === 'active' && (member.role === 'teacher' || member.role === 'assistant') &&
                  <button className="btn-secondary" type="button" onClick={() => setEditing(member)}
                    aria-label={t(`设置${member.displayName}的授课校区`, `Set teaching campuses for ${member.displayName}`)}>
                    {t('设置授课校区', 'Set campuses')}
                  </button>}
              </div>
            </div>
          ))}
        </div>
      )}
      {members.result && <TeachingPagination page={members.result.page} pageSize={members.result.pageSize} total={members.result.total} baseHref={`/org/${orgSlug}/members`} />}

      <OrgCreationForm creation={creation} submitting={submitting} onSubmit={submit}
        legacyTitle={t('添加已有用户', 'Add existing user')}
        hint={t('查找对方的魔方根账号，选中后核对身份和职务。', 'Find an existing CubeRoot account, then review the person and role.')}
        onChange={() => { operationKey.reset(); setMessage(''); setError(''); }}
        onCancel={resetMember} submitDisabled={!selected} submitLabel={t('确认添加', 'Confirm addition')}
        error={error} message={message}>
        <input type="hidden" name="userId" value={selected?.userId ?? ''} />
        {selected ? <div className="org-field-wide org-member-chosen">
          <AccountIdentity user={selected} />
          <button type="button" className="btn-secondary" onClick={resetMember}>
            {t('换一个', 'Change')}
          </button>
        </div> : <AccountLookup currentMembers={members.result?.items ?? []} select={user => {
          creation.markDirty();
          setSelected(user);
          setMessage('');
          setError('');
        }} />}
        <label className="org-field-wide">{t('机构角色', 'Organization role')}
          <select className="org-form-control" name="role" value={memberRole} required
            onChange={event => setMemberRole(event.currentTarget.value as MemberRole)}>
            {assignableRoles.map(value => <option key={value} value={value}>{teachingRoleLabel(value, t)}</option>)}
          </select>
          <span className="org-help">{roleHelp[memberRole]}</span>
        </label>
        {teaching && <TeacherCampuses orgSlug={orgSlug} campuses={campuses} />}
        {selected && <p className="org-field-wide org-member-confirm" role="status">
          {t(`确认后，${selected.name} 将立即以${teachingRoleLabel(memberRole, t)}身份加入「${organization.name}」。`,
            `${selected.name} will immediately join ${organization.name} as ${teachingRoleLabel(memberRole, t)}.`)}
        </p>}
      </OrgCreationForm>
    </>
  );
}
