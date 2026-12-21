'use client';

import { OrgGlyph, type OrgGlyphName } from './OrgGlyph';
import { hasTeachingPermission, type TeachingPermission } from '@cuberoot/shared/teaching';
import { useT } from '@/hooks/useT';
import type { TeachingOrganizationAccess } from '@/lib/teaching-saas-api';

type Destination = {
  id: OrgGlyphName;
  section: 'overview' | 'academic' | 'teaching' | 'organization';
  label: [string, string];
  permission?: TeachingPermission;
};

// The sidebar, drawer and overview shortcuts share one permission-filtered list.
// These are canonical paths. AppLink keeps navigation inside Platform.
const destinations = [
  { id: 'home', section: 'overview', label: ['工作台', 'Overview'] },
  { id: 'campuses', section: 'academic', label: ['校区管理', 'Campuses'], permission: 'campus:read' },
  { id: 'classes', section: 'academic', label: ['班级管理', 'Classes'], permission: 'group:read' },
  { id: 'students', section: 'academic', label: ['学员管理', 'Students'], permission: 'student:read' },
  { id: 'sessions', section: 'academic', label: ['课次与排课', 'Schedule'], permission: 'session:read' },
  { id: 'packages', section: 'academic', label: ['课包管理', 'Packages'], permission: 'package:read' },
  { id: 'training', section: 'teaching', label: ['训练任务', 'Practice tasks'], permission: 'training:assignment:read' },
  { id: 'reports', section: 'teaching', label: ['教学周报', 'Weekly reports'], permission: 'report:read' },
  { id: 'members', section: 'organization', label: ['团队成员', 'Team members'], permission: 'member:read' },
  { id: 'operations', section: 'organization', label: ['经营概览', 'Operations'], permission: 'operations:read' },
  { id: 'verification', section: 'organization', label: ['企业认证', 'Verification'], permission: 'organization:manage' },
  { id: 'audit', section: 'organization', label: ['操作记录', 'Activity log'], permission: 'audit:read' },
] as const satisfies readonly Destination[];

export function useOrganizationNavigation(organization?: TeachingOrganizationAccess) {
  const t = useT();
  if (!organization) return [];
  const base = `/org/${encodeURIComponent(organization.slug)}`;
  return destinations.filter(item => (item.id !== 'verification' || organization.status === 'active')
      && (!('permission' in item) || hasTeachingPermission(organization.role, item.permission)))
    .map(({ id, section, label }) => ({
      id, section, label: t(label[0], label[1]), icon: <OrgGlyph name={id} />,
      href: id === 'home' ? base : `${base}/${id}`,
    }));
}
