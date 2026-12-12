'use client';

import type { Delegation } from '@app-foundation/employee-workspace/access';
import { createContext, useContext, useEffect } from 'react';
import type { StaffActor } from '@app-foundation/workspace-ui';
import { useT } from '@/hooks/useT';

export type WorkspaceRole = 'superadmin' | 'admin' | 'member' | 'user';

export const WorkspaceSidebarHrefs = createContext<ReadonlySet<string>>(new Set());

export const WorkspaceRoleContext = createContext<((role: WorkspaceRole | null) => void) | null>(null);

export function isWorkspaceSuperAdmin(actor: StaffActor | undefined) {
  return actor?.kind === 'admin' && actor.canManageReports === true;
}

export function useWorkspaceRole(actor: (StaffActor & Delegation) | undefined): WorkspaceRole | null {
  const setRole = useContext(WorkspaceRoleContext);
  const role = !actor ? null : actor.kind === 'admin' ? (isWorkspaceSuperAdmin(actor) ? 'superadmin' : 'admin') : actor.grants?.length ? 'admin' : 'member';
  useEffect(() => {
    setRole?.(role);
    return () => setRole?.(null);
  }, [role, setRole]);
  return role;
}

export function useWorkspaceRoleLabel(role: WorkspaceRole | null) {
  const t = useT();
  const labels = {
    superadmin: t('超级管理员', 'Super administrator'),
    admin: t('管理员', 'Administrator'),
    member: t('员工', 'Employee'),
    user: t('普通用户', 'User'),
  };
  return role ? labels[role] : null;
}

export function WorkspaceRoleBadge({ role }: { role: WorkspaceRole }) {
  return <span className="workspace-identity-badge">{useWorkspaceRoleLabel(role)}</span>;
}
