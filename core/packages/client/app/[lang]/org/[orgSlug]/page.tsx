'use client';

import { SITE_DIRECTORY_TEXTS } from '@cuberoot/shared/site-directory';
import { useContext, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import AppLink from '@/components/AppLink';
import { ArrowUpRight, Users, GraduationCap, Timer, Eye, BookOpen, Box } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { getTeachingOrganizationSummary, type TeachingOrganizationSummary, type TeachingOrganizationAccess } from '@/lib/teaching-saas-api';
import { hasTeachingPermission } from '@cuberoot/shared/teaching';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import OrgDashboard from '../_components/OrgDashboard';
import EnterpriseVerification from '../_components/EnterpriseVerification';
import OrgWorkspace from '../_components/OrgWorkspace';
import { MutationMessage, teachingErrorMessage } from '../_components/OrgUi';

export default function OrganizationOverviewPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const platform = useContext(PlatformNavigationContext);
  const t = useT();
  return <OrgWorkspace orgSlug={orgSlug}>{organization => platform
    ? <OrgDashboard organization={organization}><TrainingTools compact /></OrgDashboard>
    : <>
      {organization.status === 'active' && <div className="org-overview-actions">
        {hasTeachingPermission(organization.role, 'student:manage') &&
          <AppLink className="btn-secondary" href={`/org/${orgSlug}/students?create=1#add-student`} prefetch={false}>{t('添加学员', 'Add student')}</AppLink>}
        {hasTeachingPermission(organization.role, 'training:assignment:manage') &&
          <AppLink className={hasTeachingPermission(organization.role, 'session:create') ? 'btn-secondary' : 'btn-primary'}
            href={`/org/${orgSlug}/training?create=1`} prefetch={false}>{t('布置训练', 'Assign practice')}</AppLink>}
        {hasTeachingPermission(organization.role, 'session:create') &&
          <AppLink className="btn-primary" href={`/org/${orgSlug}/sessions?create=1`} prefetch={false}>{t('安排课次', 'Schedule lesson')}</AppLink>}
      </div>}
      <OrganizationOverviewContent orgSlug={orgSlug} role={organization.role} />
      <TrainingTools />
      {organization.status === 'active' && hasTeachingPermission(organization.role, 'organization:manage') &&
        <EnterpriseVerification key={orgSlug} orgSlug={orgSlug} name={organization.name} />}
    </>}
  </OrgWorkspace>;
}

function OrganizationOverviewContent({ orgSlug, role }: { orgSlug: string; role: TeachingOrganizationAccess['role'] }) {
  const t = useT();
  const [summary, setSummary] = useState<TeachingOrganizationSummary | null>(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void getTeachingOrganizationSummary(orgSlug).then((value) => {
      if (!cancelled) setSummary(value);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(teachingErrorMessage(reason, t));
    });
    return () => { cancelled = true; };
  }, [orgSlug, revision, t]);

  return <section className="org-section org-overview-section">
    <h2>{t('学员与团队', 'Students and team')}</h2>
    {error ? <MutationMessage message={error} error retry={() => { setError(''); setRevision(n => n + 1); }} /> : (
      <div className="org-dashboard-grid" aria-busy={!summary}>
        {hasTeachingPermission(role, 'student:read') && (
          <AppLink className="org-dashboard-card" href={`/org/${orgSlug}/students`} prefetch={false}>
            <GraduationCap className="org-card-icon" size={24} aria-hidden="true" />
            <span className="org-card-stat">{summary?.studentCount ?? '—'}</span>
            <h3>{t('学员', 'Students')}</h3>
            <p>{summary?.studentCount === 0
              ? t('还没有学员，从建立第一份学员档案开始。', 'Start by creating your first student profile.')
              : t('查看学员档案、课程与学习记录。', 'View student profiles, courses and learning records.')}</p>
            <ArrowUpRight className="org-card-action" size={18} aria-hidden="true" />
          </AppLink>
        )}
        {hasTeachingPermission(role, 'member:read') && (
          <AppLink className="org-dashboard-card" href={`/org/${orgSlug}/members`} prefetch={false}>
            <Users className="org-card-icon" size={24} aria-hidden="true" />
            <span className="org-card-stat">{summary?.memberCount ?? '—'}</span>
            <h3>{t('团队成员', 'Team members')}</h3>
            <p>{t('查看老师、管理员和其他协作成员。', 'View teachers, administrators and collaborators.')}</p>
            <ArrowUpRight className="org-card-action" size={18} aria-hidden="true" />
          </AppLink>
        )}
      </div>
    )}
  </section>;
}

function TrainingTools({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const tools = [
    { href: '/timer', label: t('计时器', 'Timer'), description: t('开始计时，记录每一次练习。', 'Time your solves and record each practice.'), Icon: Timer },
    { href: '/predict', label: t(SITE_DIRECTORY_TEXTS.predict.zh, SITE_DIRECTORY_TEXTS.predict.en), description: t('练习预判贴纸的落点。', 'Predict where a sticker will end up.'), Icon: Eye },
    { href: '/alg', label: t('公式库与训练', 'Algorithms and training'), description: t('查找公式，进行专项练习。', 'Find algorithms and practice specific cases.'), Icon: BookOpen },
    { href: '/sim', label: t('模拟器', 'Simulator'), description: t('用虚拟魔方演示与探索。', 'Demonstrate and explore with a virtual cube.'), Icon: Box },
  ] as const;

  if (compact) return <section className="org-home-tools">
    <h2>{t('训练工具', 'Training tools')}</h2>
    <div>{tools.map(({ href, label, Icon }) => <AppLink key={href} href={href} prefetch={false}>
      <Icon size={19} aria-hidden /><span>{label}</span><ArrowUpRight size={14} aria-hidden />
    </AppLink>)}</div>
  </section>;

  return <section className="org-section org-overview-section">
    <h2>{t('训练工具', 'Training tools')}</h2>
    <div className="org-tool-grid">
      {tools.map(({ href, label, description, Icon }) => (
        <AppLink className="org-dashboard-card org-training-card" href={href} key={href} prefetch={false}>
          <Icon className="org-card-icon" size={24} aria-hidden="true" />
          <h3>{label}</h3>
          <p>{description}</p>
          <ArrowUpRight className="org-card-action" size={18} aria-hidden="true" />
        </AppLink>
      ))}
    </div>
  </section>;
}
