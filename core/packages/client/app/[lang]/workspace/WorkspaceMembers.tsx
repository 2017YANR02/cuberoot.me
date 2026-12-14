'use client';
import ApplicationLink from './ApplicationLink';

import { AccessEditor } from '@app-foundation/employee-workspace/access-ui';
import type { Grant } from '@app-foundation/employee-workspace/access';
import { useEffect, useState } from 'react';
import { ErrorNotice, Field, Form, useResource, useWorkspace, value } from '@app-foundation/workspace-ui';
import { useT } from '@/hooks/useT';
import { fetchAdminUsers, type AdminUsersResponse } from '@/lib/account-api';
import { MemberAccessApprovals } from './MemberAccess';
import { WorkspaceButton as Button, WorkspaceDialog } from './WorkspaceControls';

type Member = {
  id: number;
  userId: number;
  name: string;
  gitAuthor?: string;
  active: boolean;
  applicationLinked?: boolean;
  employeeAccess?: boolean;
  adminAccess: boolean;
  grants?: Grant[];
  isRootAdmin?: boolean;
};

function AdministratorRoleDialog({ member, canChangeRole, onClose, onSaved }: {
  member: Member;
  canChangeRole: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useT();
  const { api, formatName = (name: string) => name } = useWorkspace();
  const [role, setRole] = useState('admin');
  const [gitAuthor, setGitAuthor] = useState(member.gitAuthor ?? '');
  const gitChanged = gitAuthor.trim() !== (member.gitAuthor ?? '').trim();
  const roleChanged = canChangeRole && role === 'member';
  return <WorkspaceDialog title={t('编辑管理员', 'Edit administrator')} onClose={onClose}>
    <Form submit={async () => {
      if (gitChanged) await api('git-author', { userId: member.userId, gitAuthor: gitAuthor.trim() });
      if (roleChanged) await api('member-role', { userId: member.userId, role });
      onSaved();
    }}>
      <p><strong>{formatName(member.name)}</strong> CubeRoot ID {member.userId}</p>
      <Field label={t('Git 作者署名', 'Git author')} width="wide">
        <input name="gitAuthor" autoComplete="off" maxLength={80} value={gitAuthor}
          onChange={event => setGitAuthor(event.target.value)}
          placeholder={t('例如 Ruimin Yan 或 huizhiLLL', 'e.g. Ruimin Yan or huizhiLLL')} />
      </Field>
      {canChangeRole && <>
        <Field label={t('身份', 'Role')}>
          <select name="role" value={role} onChange={event => setRole(event.target.value)}>
            <option value="admin">{t('全站管理员', 'Site-wide administrator')}</option>
            <option value="member">{t('员工', 'Employee')}</option>
          </select>
        </Field>
        <p className="staff-muted">{t('切换为员工后，账号可以继续使用工作台，网站和工作台的管理员权限将被撤销。', 'Switching to employee keeps workspace access and removes administrator permissions on the website and in the workspace.')}</p>
      </>}
      <div className="staff-actions staff-form-actions"><Button action="save" type="submit" disabled={!gitChanged && !roleChanged}>{t('保存', 'Save')}</Button></div>
    </Form>
  </WorkspaceDialog>;
}

export default function WorkspaceMembers({ isSuperAdmin, onSaved }: { isSuperAdmin: boolean; onSaved: () => void }) {
  const t = useT();
  const resource = useResource<{ members: Member[]; canManageAdmins?: boolean }>('members');
  const { api, formatName = (name: string) => name } = useWorkspace();
  const [editing, setEditing] = useState<Member | 'new' | null>(null);
  const [search, setSearch] = useState('');
  const [administratorLookup, setAdministratorLookup] = useState<{
    data?: Pick<AdminUsersResponse, 'canManageAdmins' | 'administrators'>;
    error?: Error;
  }>({});
  const needsAdministratorLookup = isSuperAdmin && resource.data !== undefined && resource.data.canManageAdmins === undefined;
  useEffect(() => {
    if (!needsAdministratorLookup) return;
    let cancelled = false;
    void fetchAdminUsers({ pageSize: 1 }).then(({ canManageAdmins, administrators }) => {
      if (!cancelled) setAdministratorLookup({ data: { canManageAdmins, administrators } });
    }, (error: Error) => {
      if (!cancelled) setAdministratorLookup({ error });
    });
    return () => { cancelled = true; };
  }, [needsAdministratorLookup, resource.data]);
  const administratorDirectory = needsAdministratorLookup ? administratorLookup.data : undefined;
  const canManageAdmins = resource.data?.canManageAdmins ?? administratorDirectory?.canManageAdmins;
  const query = search.trim().toLowerCase();
  const members = resource.data?.members.filter(member => `${member.name} ${member.userId} ${member.gitAuthor ?? ''}`.toLowerCase().includes(query))
    .sort((a, b) => Number(b.active) - Number(a.active));

  const reload = () => { resource.reload(); onSaved(); };
  const saved = () => { setEditing(null); reload(); };
  const employeeForm = (member?: Member) => <Form submit={async data => {
    await api('member', {
      userId: Number(value(data, 'userId')),
      name: value(data, 'name'),
      active: value(data, 'active') === 'true',
      gitAuthor: value(data, 'gitAuthor').trim(),
    });
    saved();
  }}>
    <Field width="medium" label="CubeRoot ID"><input name="userId" type="number" min={1} required readOnly={!!member} defaultValue={member?.userId} /></Field>
    <Field label={t('姓名', 'Name')}><input name="name" maxLength={60} required defaultValue={member?.name} /></Field>
    <Field label={t('Git 作者署名', 'Git author')} width="wide">
      <input name="gitAuthor" autoComplete="off" maxLength={80} defaultValue={member?.gitAuthor ?? ''}
        placeholder={t('例如 Ruimin Yan 或 huizhiLLL', 'e.g. Ruimin Yan or huizhiLLL')} />
    </Field>
    <Field label={t('状态', 'Status')}><select name="active" defaultValue={String(member?.employeeAccess ?? member?.active ?? true)}>
      <option value="true">{t('启用', 'Enabled')}</option><option value="false">{t('停用', 'Disabled')}</option>
    </select></Field>
    <div className="staff-actions staff-form-actions"><Button action="save" type="submit">{member ? t('保存', 'Save') : t('开通', 'Enable')}</Button></div>
  </Form>;

  return <>
    <MemberAccessApprovals onReviewed={reload} />
    {canManageAdmins && <p className="staff-muted">{t('开通员工权限后，可在成员名下勾选管理员权限。全站管理员需先切换为员工，再按需授权。', 'Enable employee access first, then select administrator permissions for that member. Switch site-wide administrators to employees before assigning specific permissions.')}</p>}
    <div className="workspace-toolbar staff-actions workspace-member-search">
      <div className="staff-field staff-field-medium"><input autoComplete="off" className="staff-input" aria-label={t('搜索成员', 'Find a member')}
        value={search} onChange={event => setSearch(event.target.value)} placeholder={t('姓名或 CubeRoot ID', 'Name or CubeRoot ID')} /></div>
      <div className="staff-toolbar-actions"><Button action="add" onClick={() => setEditing('new')}>{t('开通员工权限', 'Enable employee access')}</Button></div>
    </div>
    <ErrorNotice error={resource.error} retry={resource.reload} />
    {needsAdministratorLookup && <ErrorNotice error={administratorLookup.error} retry={resource.reload} />}
    {resource.loading && <p role="status">{t('正在加载…', 'Loading…')}</p>}
    {members?.length === 0 && <p className="staff-empty">{t('暂无匹配成员', 'No matching members')}</p>}
    <div className="staff-feed">
      {members?.map(member => {
        const isRootAdmin = member.isRootAdmin ?? administratorDirectory?.administrators?.find(item => item.id === member.userId)?.isRootAdmin;
        const canEditAdmin = canManageAdmins && isRootAdmin === false;
        const role = isRootAdmin ? t('超级管理员', 'Super administrator')
          : member.adminAccess ? t('全站管理员', 'Site-wide administrator')
          : member.grants?.length ? t('管理员', 'Administrator')
          : t('员工', 'Employee');
        return <article key={member.id} className="workspace-member-row">
          <div>
            <h2>{formatName(member.name)}</h2>
            <p className="staff-muted">
              CubeRoot ID {member.userId}
              {member.gitAuthor ? <> Git {member.gitAuthor}</> : null}
            </p>
          </div>
          <span>{role}</span>
          <span className="staff-muted">{member.active ? t('已启用', 'Active') : t('已停用', 'Inactive')}</span>
          {canManageAdmins && member.active && !isRootAdmin && <ApplicationLink member={member} reload={resource.reload} />}
          {!isRootAdmin && (!member.adminAccess || canEditAdmin) && <Button action="edit" variant="secondary"
            onClick={() => setEditing(member)}>{member.adminAccess ? t('编辑管理员', 'Edit administrator') : t('编辑成员', 'Edit member')}</Button>}
          {canManageAdmins && member.active && !member.adminAccess && !isRootAdmin && <AccessEditor
            site="cuberoot" id={member.id} grants={member.grants ?? []} t={t}
            save={async input => { await api('member-grants', input); reload(); }} />}
        </article>;
      })}
    </div>
    {editing && editing !== 'new' && editing.adminAccess && <AdministratorRoleDialog
      member={editing}
      canChangeRole={Boolean(canManageAdmins && !(editing.isRootAdmin ?? administratorDirectory?.administrators?.find(item => item.id === editing.userId)?.isRootAdmin))}
      onClose={() => setEditing(null)}
      onSaved={saved}
    />}
    {editing && (editing === 'new' || !editing.adminAccess) && <WorkspaceDialog title={editing === 'new' ? t('开通员工权限', 'Enable employee access') : t('编辑成员', 'Edit member')} onClose={() => setEditing(null)}>
      {employeeForm(editing === 'new' ? undefined : editing)}
    </WorkspaceDialog>}
  </>;
}
