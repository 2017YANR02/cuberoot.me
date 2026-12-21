'use client';

import { useContext } from 'react';
import { useParams } from 'next/navigation';
import { hasTeachingPermission } from '@cuberoot/shared/teaching';
import { useT } from '@/hooks/useT';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import EnterpriseVerification from '../../_components/EnterpriseVerification';
import OrgWorkspace from '../../_components/OrgWorkspace';

export default function OrganizationVerificationPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const t = useT();
  const platform = useContext(PlatformNavigationContext);
  return <OrgWorkspace orgSlug={orgSlug}>{organization =>
    organization.status === 'active' && hasTeachingPermission(organization.role, 'organization:manage')
      ? <EnterpriseVerification key={organization.id} orgSlug={orgSlug} name={organization.name} dedicated={platform} />
      : <p role="alert">{t('只有机构所有者和管理员可以办理企业认证。', 'Only school owners and administrators can manage verification.')}</p>
  }</OrgWorkspace>;
}
