'use client';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import PageBackLink from '@/components/PageBackLink';
import { Suspense, useEffect, useState } from 'react';
import { parseAsString, useQueryState, useQueryStates } from 'nuqs';
import { WorkspaceLoginFrame, ReportDetailPanel, ErrorNotice, useResource, useWorkspace, type StaffActor, type MemberDirectory } from '@app-foundation/workspace-ui';
import AppLink from '@/components/AppLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { useAuthUser, authActions } from '@/lib/auth-store';
import '@app-foundation/workspace-ui/workspace.css';
import '../dev/team/get-started.css';
import './workspace.css';
import Onboarding from '../dev/team/Onboarding';
import Offboarding from '../dev/team/Offboarding';
import Sop from '../dev/team/Sop';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import Checklists from './Checklists';
import Schedules from './Schedules';
import { WorkspaceButton as Button } from './WorkspaceControls';
import WorkspaceHost from './WorkspaceHost';
import WorkspaceMembers from './WorkspaceMembers';
import { WorkspaceRoleBadge, useWorkspaceRole, useWorkspaceRoleLabel } from './WorkspaceIdentity';
import { reportDevCommunicationReady, requestDevCommunicationLogin, useDevCommunicationAccountToolbar, useDevCommunicationSession } from './DevCommunicationSession';

export { workspaceHref } from './WorkspaceHost';

const Contracts = dynamic(() => import('./Contracts'));
const WorkCalendar = dynamic(() => import('./WorkCalendar'));
const ProjectTasks = dynamic(() => import('./ProjectTasks'));
const Payroll = dynamic(() => import('./Payroll'));
const Communication = dynamic(() => import('./Communication'));

const sections=['mine','communication','checklists','schedule','work-calendar','members','detail','onboarding','offboarding','sop'] as const;
function WorkspaceContent() {
  const t=useT();const user=useAuthUser();
  const [section] = useQueryState('section', parseAsString);
  const [devApp] = useQueryState('devApp', parseAsString);
  const nativeCommunication = section === 'communication' && devApp === '1';
  const restoring = useDevCommunicationSession(nativeCommunication, !!user);
  const login = () => {
    if (!nativeCommunication || !requestDevCommunicationLogin()) authActions.login();
  };
  if (restoring) return null;
  return user ? <SignedInWorkspace key={user.uid ?? user.wcaId} /> : <WorkspaceLoginFrame brand="CubeRoot"><h1>{section === 'communication' ? t('协作', 'Collaboration') : t('Workspace','Workspace')}</h1><Button onClick={login}>{t('登录 CubeRoot','Sign in to CubeRoot')}</Button></WorkspaceLoginFrame>;
}
function SignedInWorkspace() {
  const user = useAuthUser();
  const { formatName = name => name } = useWorkspace();
  const t=useT();const [{section, view}, setPage] = useQueryStates({ section: parseAsString.withDefault('mine'), view: parseAsString });
  const [id]=useQueryState('id',parseAsString.withDefault(''));
  const [devApp] = useQueryState('devApp', parseAsString);
  const [projectRevision, setProjectRevision] = useState(0);
  const session=useResource<{actor:StaffActor;employee:StaffActor;directory:MemberDirectory}>('session');const actor=session.data?.actor;const employee=session.data?.employee;
  const workspaceRole = useWorkspaceRole(actor);
  const nativeCommunication = section === 'communication' && devApp === '1';
  const accountName = user?.name?.trim() || actor?.name;
  const roleLabel = useWorkspaceRoleLabel(workspaceRole);
  const nativeAccountToolbar = useDevCommunicationAccountToolbar(nativeCommunication, accountName, roleLabel);
  useEffect(() => {
    if (nativeCommunication && session.error) reportDevCommunicationReady();
  }, [nativeCommunication, session.error]);
  const isSuperAdmin = actor?.kind === 'admin' && actor.canManageReports === true;
  const userId = actor?.kind === 'admin' ? actor.id : user?.uid;
  if (!(sections as readonly string[]).includes(section)) notFound();
  if (section === 'members' && actor && !isSuperAdmin) notFound();
  const items=[{key:'mine',label:t('我的','Mine')},{key:'communication',label:t('协作','Collaboration')},{key:'checklists',label:t('清单','Checklists')},{key:'schedule',label:t('总排期','Schedule')},...(actor?.kind==='admin'?[{key:'work-calendar',label:t('日历','Calendar')}]:[]),...(isSuperAdmin?[{key:'members',label:t('成员','Members')}]:[])];
  const lifecycle = section === 'onboarding' || section === 'offboarding';
  const showContracts = section === 'onboarding' && view === 'contracts';
  const handbookItems = [{ key: 'onboarding', label: t('入/离职','Onboarding / Offboarding') }, { key: 'sop', label: t('开发规范','Development standards') }, { key: 'offboarding', label: t('入/离职','Onboarding / Offboarding') }];
  const handbook = handbookItems.some(item => item.key === section);
  return <main className={handbook ? 'staff-handbook-main' : nativeCommunication ? 'communication-native-main' : undefined} data-native-account-toolbar={nativeAccountToolbar ? '' : undefined}>
    {nativeAccountToolbar ? <h1 className="sr-only">{t('协作', 'Collaboration')}</h1> : <div className="staff-page-heading page-back-heading">
      {!nativeCommunication && <PageBackLink contextOnly />}<h1>{[...items,...handbookItems].find(i=>i.key===section)?.label??t('工作记录','Work report')}</h1>
      {nativeCommunication && workspaceRole && <div className="staff-header-actions communication-account">
        <WorkspaceRoleBadge role={workspaceRole} />
        <span className="communication-account-name">{accountName}</span>
        <Button variant="secondary" className="workspace-text-action" onClick={() => authActions.logout()}>{t('退出登录', 'Sign out')}</Button>
      </div>}
    </div>}
    {lifecycle && <div className="staff-actions workspace-toolbar">
      <LiquidGlassChips
        role="tablist"
        ariaLabel={t('入/离职', 'Onboarding / Offboarding')}
        value={showContracts ? 'contracts' : section}
        items={[
          { value: 'onboarding', label: t('入职', 'Onboarding') },
          { value: 'offboarding', label: t('离职', 'Offboarding') },
          { value: 'contracts', label: t('合同', 'Contracts') },
        ]}
        onChange={target => {
          void setPage({ section: target === 'contracts' ? 'onboarding' : target, view: target === 'contracts' ? 'contracts' : null });
        }}
      />
    </div>}
    {(!handbook || showContracts) && <ErrorNotice error={session.error} retry={session.reload} />}
    {!handbook&&session.error?.status===403&&<AppLink href="/admin/team?section=onboarding" prefetch={false}>{t('前往入职页','Go to onboarding')}</AppLink>}
    {session.error?.status===401&&<Button onClick={() => { if (section !== 'communication' || devApp !== '1' || !requestDevCommunicationLogin()) authActions.login(); }}>{t('重新登录','Sign in again')}</Button>}
    {(!handbook || showContracts)&&session.loading&&<p role="status"><LoadingIndicator>{t('正在加载…','Loading…')}</LoadingIndicator></p>}
    {handbook&&!showContracts&&<div className="staff-start staff-workspace-handbook">{section==='offboarding'?<Offboarding />:section==='sop'?<Sop canViewTeam={!!actor} />:<Onboarding />}</div>}
    {actor&&<>
      {section==='mine'&&employee&&<div className="workspace-mine">
        <section className="staff-panel workspace-profile" aria-labelledby="staff-profile-name">
          <h2 id="staff-profile-name">{formatName(employee.name)}</h2>
          <dl className="workspace-profile-fields">
            <div><dt>{t('团队角色', 'Team role')}</dt><dd>{workspaceRole && <WorkspaceRoleBadge role={workspaceRole} />}</dd></div>
            {userId != null && <div><dt>CubeRoot ID</dt><dd>{userId}</dd></div>}
            {user?.wcaId && <div><dt>WCA ID</dt><dd>{user.wcaId}</dd></div>}
          </dl>
          <AppLink href="/account" prefetch={false}>{t('账号设置', 'Account settings')}</AppLink>
        </section>
        <Payroll userId={userId} projectRevision={projectRevision} />
        <ProjectTasks onAccepted={() => setProjectRevision(revision => revision + 1)} />
      </div>}
      {section==='communication'&&employee&&<Communication administrator={actor.kind==='admin'} actor={employee} directory={session.data!.directory} onReady={nativeCommunication ? reportDevCommunicationReady : undefined} />}
      {showContracts && <Contracts />}
      {section==='checklists'&&<Checklists />}
      {section==='schedule'&&<Schedules actor={actor} />}
      {section==='work-calendar'&&(actor.kind==='admin'?<WorkCalendar />:<p>{t('需要管理员权限','Administrator access required')}</p>)}
      {section==='detail'&&id&&employee&&<ReportDetailPanel actor={employee} id={id} />}
      {section==='members'&&isSuperAdmin&&<><WorkspaceMembers isSuperAdmin={isSuperAdmin} onSaved={session.reload} /><Payroll /></>}
    </>}
  </main>;
}
export default function WorkspacePage(){return <Suspense><WorkspaceHost><WorkspaceContent /></WorkspaceHost></Suspense>;}
