'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  BookOpen, CalendarClock, CalendarDays, ChevronRight, CircleCheck,
  ClipboardCheck, GraduationCap, History, Plus, ReceiptText,
  UserRound, Users,
} from '@app-foundation/icons/lucide';
import { hasTeachingPermission } from '@cuberoot/shared/teaching';
import { isValidZone } from '@cuberoot/shared/tz';
import AppLink from '@/components/AppLink';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { OrgGlyph, type OrgGlyphName } from '@/components/platform/OrgGlyph';
import { useOrganizationNavigation } from '@/components/platform/organization-navigation';
import { useScheduleRefresh } from '@/components/teaching/useScheduleRefresh';
import { useT } from '@/hooks/useT';
import { useAuthUser } from '@/lib/auth-store';
import { addDaysToKey, dayStart } from '@/lib/calendar-format';
import { getEnterpriseVerificationStatus } from '@/lib/enterprise-verification-api';
import {
  getTeachingOperationsOverview, getTeachingOrganizationDashboard, getTeachingOrganizationSummary,
  listTeachingCreditAdjustments, listTeachingMembers, type TeachingOrganizationAccess, type TeachingOrganizationDashboard,
} from '@/lib/teaching-saas-api';
import { OrgMetrics, OperationsMetrics } from './OrgMetrics';
import OrgSessionRow from './OrgSessionRow';
import { creditLedgerEntryLabel, entityStatusLabel, teachingErrorMessage, teachingRoleLabel } from './OrgUi';
import './OrgDashboard.css';

type School = TeachingOrganizationAccess;
type Dashboard = TeachingOrganizationDashboard;
type Icon = typeof CalendarDays | OrgGlyphName;
type Item = { href: string; icon: Icon; label: string; detail?: ReactNode; value?: ReactNode; hint?: string };
const basePath = (org: School) => `/org/${encodeURIComponent(org.slug)}`;
const matchesAccess = (org: School, data: School) => data.id === org.id && data.slug === org.slug
  && data.status === org.status && data.role === org.role;

// Each panel owns its request. A slow verification lookup or ledger must not block the rest of the page.
function useOverview<T>(org: School, load: (slug: string, signal: AbortSignal) => Promise<T>) {
  const focus = useScheduleRefresh(org.slug);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ data: T } | { error: unknown }>();
  const retry = useCallback(() => { setResult(undefined); setAttempt(n => n + 1); }, []);
  useEffect(() => {
    const controller = new AbortController();
    void load(org.slug, controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ data });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ error });
    });
    return () => controller.abort();
  }, [load, org.slug, focus, attempt]);
  return { result, retry };
}

function Unavailable({ reason, retry }: { reason?: unknown; retry: () => void }) {
  const t = useT();
  return <p className="org-home-retry" role="alert">
    {teachingErrorMessage(reason, t)}
    <button type="button" className="btn-secondary" onClick={retry}>{t('重试', 'Retry')}</button>
  </p>;
}

function Heading({ title, today, children }: { title: string; today?: string; children?: ReactNode }) {
  const t = useT();
  return <header className="org-home-heading">
    <div>
      <h1>{title}</h1>
      {today && <time dateTime={today}>{today} {new Intl.DateTimeFormat(t('zh-CN', 'en-US'), {
        weekday: 'short', timeZone: 'UTC',
      }).format(new Date(`${today}T00:00:00Z`))}</time>}
    </div>
    {children}
  </header>;
}

function Create({ href, children }: { href: string; children: ReactNode }) {
  return <AppLink className="btn-primary org-home-create" href={`${href}?create=1`}>
    <Plus size={17} aria-hidden />{children}
  </AppLink>;
}

function More({ href, children }: { href: string; children: ReactNode }) {
  return <AppLink className="org-home-more" href={href}>{children}<ChevronRight size={16} aria-hidden /></AppLink>;
}

function Section({ title, action, children }: {
  title: string; action?: ReactNode; children: ReactNode;
}) {
  return <section className="org-home-section">
    <div className="org-home-head"><h2>{title}</h2>{action}</div>
    {children}
  </section>;
}

function Row({ href, icon: Symbol, label, detail, value }: Item) {
  return <AppLink className="org-home-row" href={href}>
    <span className="org-home-symbol">
      {typeof Symbol === 'string' ? <OrgGlyph className="org-home-glyph" name={Symbol} size={26} /> : <Symbol size={20} aria-hidden />}
    </span>
    <span className="org-home-copy"><strong>{label}</strong>{detail && <small>{detail}</small>}</span>
    {value != null && <span className="org-home-meta">{value}</span>}
    <ChevronRight size={17} aria-hidden />
  </AppLink>;
}

function Shortcuts({ org }: { org: School }) {
  const t = useT();
  const links = useOrganizationNavigation(org);
  const ids = hasTeachingPermission(org.role, 'organization:manage')
    ? ['training', 'reports', 'packages', 'campuses'] : ['training', 'reports'];
  return <nav className="org-home-shortcuts" aria-label={t('常用功能', 'Shortcuts')}>
    {ids.map(id => {
      const link = links.find(item => item.id === id);
      return link && <AppLink key={id} href={link.href}>{link.icon}{link.label}</AppLink>;
    })}
  </nav>;
}

function FirstSteps({ org }: { org: School }) {
  const t = useT();
  const root = basePath(org);
  return <div className="org-home-columns org-home-first">
    <Section title={t('校区、班级与学员', 'Campuses, classes and students')}>
      <Row href={`${root}/students?create=1`} icon="students" label={t('添加学员', 'Add a student')}
        detail={t('添加后即可直接为学员排课。', 'Schedule a lesson as soon as you add a student.')} />
      <Row href={`${root}/campuses?create=1`} icon="campuses" label={t('新增校区', 'Add a campus')}
        detail={t('按需建立线下或线上教学点。', 'Set up an in-person or online campus if needed.')} />
      <Row href={`${root}/classes?create=1`} icon="classes" label={t('创建班级', 'Create a class')}
        detail={t('填写班名即可，校区可稍后添加。', 'Enter a class name. You can add a campus later.')} />
      <Row href={`${root}/classes`} icon="invite" label={t('邀请学员', 'Invite students')}
        detail={t('在班级详情生成链接，发给全班学员。', 'Create an invitation link on the class page and share it with the class.')} />
    </Section>
    <Section title={t('教学与协作', 'Teaching and teamwork')}>
      <Row href={`${root}/members?create=1`} icon="members" label={t('添加老师或助教', 'Add a teacher or assistant')}
        detail={t('可直接负责班级或受邀授课。', 'Assign instructors to classes or individual lessons.')} />
      <Row href={`${root}/training?create=1`} icon="training" label={t('布置作业', 'Assign practice')}
        detail={t('选班级或学员，设定练习和目标把数。', 'Choose a class or student, exercise and solve count.')} />
      <Row href={`${root}/verification`} icon="verification" label={t('企业认证', 'Enterprise verification')} />
    </Section>
  </div>;
}

function Schedule({ data }: { data: Dashboard }) {
  const t = useT();
  const { sessions, today, sessionCount, completedCount, organization } = data;
  const href = `${basePath(organization)}/sessions`;
  const extra = (sessionCount ?? 0) - (completedCount ?? 0) - sessions.length;
  return <Section title={t('今日课表', 'Today’s schedule')} action={<More href={href}>{t('全部课次', 'All lessons')}</More>}>
    {sessions.map(session => <OrgSessionRow key={session.id} session={session} orgSlug={organization.slug}
      showGroupId={sessions.some(other => other.groupId !== session.groupId && other.groupName === session.groupName)}
      timezone={organization.timezone} date={today} />)}
    {extra > 0 && <AppLink className="org-home-row org-home-summary" href={`${href}?date=${today}`}>
      <CalendarDays size={19} aria-hidden />
      {t(`今天还有 ${extra} 节课`, extra === 1 ? '1 more lesson today' : `${extra} more lessons today`)}
      <ChevronRight size={17} aria-hidden />
    </AppLink>}
    {!sessions.length && !completedCount && <p className="org-home-quiet">{t('今天没有要上的课。', 'No classes today.')}</p>}
    {!!completedCount && <AppLink className="org-home-row org-home-summary" href={`${href}?date=${today}`}>
      <CircleCheck size={19} aria-hidden />
      {t(`今天已完成 ${completedCount} 节课`, completedCount === 1 ? '1 lesson completed today' : `${completedCount} lessons completed today`)}
      <ChevronRight size={17} aria-hidden />
    </AppLink>}
  </Section>;
}

function Inbox({ rows, action, children }: { rows: Item[]; action?: ReactNode; children?: ReactNode }) {
  const t = useT();
  return <Section title={t('待处理', 'To do')} action={action}>
    <div className="org-inbox">
      {rows.map(item => <Row key={item.href} {...item} />)}
      {children ?? (!rows.length && <NoTasks />)}
    </div>
  </Section>;
}

function ManagementInbox({ org, rows }: { org: School; rows: Item[] }) {
  const t = useT();
  const { result, retry } = useOverview(org, getEnterpriseVerificationStatus);
  if (!result) return <Inbox rows={rows}><ContentSkeleton variant="list" rows={1} /></Inbox>;
  if ('error' in result) return <Inbox rows={rows}><Unavailable reason={result.error} retry={retry} /></Inbox>;
  const status = result.data?.status;
  if (!status || status === 'verified' || status === 'pending_review') return <Inbox rows={rows} />;
  const href = `${basePath(org)}/verification`;
  if (status === 'not_submitted') return <Inbox rows={rows}
    action={<More href={href}>{t('企业认证（可选）', 'Enterprise verification (optional)')}</More>} />;
  const detail = status === 'awaiting_transfer' ? t('核对本次申请状态', 'Check the current application')
    : t('查看申请结果与处理意见', 'Check the decision and feedback');
  return <Inbox rows={rows}>
    <Row href={href} icon="verification" label={t('企业认证', 'Enterprise verification')}
      detail={detail} value={<span className="org-home-action">{t('查看', 'View')}</span>} />
  </Inbox>;
}

function NoTasks() {
  const t = useT();
  return <p className="org-home-quiet">{t('暂无待处理事项。', 'Nothing to do right now.')}</p>;
}

function Todo({ data }: { data: Dashboard }) {
  const t = useT();
  const { organization: org, pendingLeaves, pendingReviews, draftReports } = data;
  const root = basePath(org);
  const rows: Item[] = [];
  const next = (title: string, count: number) => count === 1 ? title : <><span>{t('下一项', 'Next')}</span><span>{title}</span></>;
  const teaching = org.role === 'teacher' || org.role === 'assistant';
  if (pendingReviews && hasTeachingPermission(org.role, 'training:review')) rows.push({
    label: t('训练待批改', 'Practice to review'), detail: next(pendingReviews.title, pendingReviews.count),
    value: t(`${pendingReviews.count} 份`, String(pendingReviews.count)), icon: ClipboardCheck,
    href: `${root}/training/assignments/${encodeURIComponent(pendingReviews.assignmentId)}/students/${encodeURIComponent(pendingReviews.studentId)}`,
  });
  if (pendingLeaves && hasTeachingPermission(org.role, 'session:manage')) rows.splice(teaching ? rows.length : 0, 0, {
    label: t('请假申请', 'Leave requests'), detail: next(pendingLeaves.title, pendingLeaves.count),
    value: t(`${pendingLeaves.count} 份`, String(pendingLeaves.count)), icon: CalendarClock,
    href: `${root}/sessions/${encodeURIComponent(pendingLeaves.sessionId)}`,
  });
  if (draftReports && hasTeachingPermission(org.role, 'report:manage')) rows.push({
    label: t('周报草稿', 'Report drafts'), detail: t('核对后发布', 'Review before publishing'),
    value: t(`${draftReports.count} 份`, String(draftReports.count)), icon: 'reports',
    href: `${root}/reports/${encodeURIComponent(draftReports.reportId)}`,
  });
  return hasTeachingPermission(org.role, 'organization:manage')
    ? <ManagementInbox org={org} rows={rows} />
    : <Inbox rows={rows} />;
}

function TeachingOverview({ org }: { org: School }) {
  const t = useT();
  const root = basePath(org);
  const { result, retry } = useOverview(org, getTeachingOrganizationDashboard);
  const data = result && 'data' in result ? result.data : null;
  const teaching = org.role === 'teacher' || org.role === 'assistant';
  const newSchool = !!data && hasTeachingPermission(org.role, 'organization:manage')
    && data.studentCount === 0 && data.groupCount === 0 && data.sessionCount === 0
    && !data.pendingLeaves && !data.pendingReviews && !data.draftReports;
  const today = data?.today;
  const timezone = data?.organization.timezone;
  useEffect(() => {
    if (!today || !timezone || !isValidZone(timezone)) return;
    const delay = dayStart(timezone, addDaysToKey(today, 1)) - Date.now();
    if (delay <= 0 || delay > 2_147_482_647 || !Number.isFinite(delay)) return;
    const timer = window.setTimeout(retry, delay + 1000);
    return () => window.clearTimeout(timer);
  }, [today, timezone, retry]);

  const title = teaching ? t('我的教学', 'My teaching') : t('教学概览', 'Teaching overview');
  if (result && ('error' in result || !data || !matchesAccess(org, data.organization) || !isValidZone(data.organization.timezone))) {
    return <><Heading title={title} /><Unavailable reason={'error' in result ? result.error : undefined} retry={retry} /></>;
  }
  if (!data) return <><Heading title={title} /><ContentSkeleton variant="schedule" rows={2} /></>;
  const dayHref = `${root}/sessions?date=${data.today}`;
  return <>
    <Heading title={title} today={newSchool ? undefined : data.today}>
      {hasTeachingPermission(org.role, 'session:create') ? <Create href={`${root}/sessions`}>{t('安排课次', 'Schedule lesson')}</Create>
        : hasTeachingPermission(org.role, 'training:assignment:manage') ? <Create href={`${root}/training`}>{t('布置作业', 'Assign practice')}</Create>
        : <More href={`${root}/training`}>{t('查看训练', 'View tasks')}</More>}
    </Heading>
    {newSchool ? <FirstSteps org={org} /> : <>
      <OrgMetrics items={[
        { href: dayHref, icon: CalendarDays, label: teaching ? t('今日授课', 'My lessons today') : t('今日开课', 'Lessons today'),
          hint: t('不含已取消的课次', 'Excludes cancelled lessons'), value: data.sessionCount },
        { href: `${root}/students`, icon: GraduationCap, label: teaching ? t('负责学员', 'Assigned students') : t('学员总数', 'Students'), value: data.studentCount },
        { href: `${root}/classes`, icon: BookOpen, label: t('班级', 'Classes'), value: data.groupCount },
        { href: `${root}/members`, icon: Users, label: t('团队成员', 'Team members'), value: data.memberCount },
      ]} />
      <div className="org-agenda">
        {teaching ? <Schedule data={data} /> : <Todo data={data} />}
        {teaching ? <Todo data={data} /> : <Schedule data={data} />}
      </div>
      {teaching && data.studentCount === 0 && data.groupCount === 0 &&
        <p className="org-home-quiet">{t('还没有负责的学员。请联系机构管理员分配班级。', 'No students are assigned to you yet. Ask your school administrator to assign a class.')}</p>}
      <nav className="org-home-options" aria-label={t('快速操作', 'Quick actions')}>
        {hasTeachingPermission(org.role, 'student:manage') &&
          <AppLink className="btn-secondary" href={`${root}/students?create=1`}><GraduationCap size={17} aria-hidden />{t('添加学员', 'Add student')}</AppLink>}
        {!teaching && hasTeachingPermission(org.role, 'training:assignment:manage') &&
          <AppLink className="btn-secondary" href={`${root}/training?create=1`}><ClipboardCheck size={17} aria-hidden />{t('布置作业', 'Assign practice')}</AppLink>}
        <AppLink className="btn-secondary" href={dayHref}><CalendarDays size={17} aria-hidden />{t('查看当天课表', 'View today’s schedule')}</AppLink>
      </nav>
      <Shortcuts org={org} />
    </>}
  </>;
}

const latestAdjustments = (slug: string) => listTeachingCreditAdjustments(slug, 1, 3);
const firstMembers = (slug: string) => listTeachingMembers(slug, 1, 3);

function CreditAdjustments({ org }: { org: School }) {
  const t = useT();
  const { result, retry } = useOverview(org, latestAdjustments);
  if (!result) return <ContentSkeleton variant="list" rows={2} />;
  if ('error' in result) return <Unavailable reason={result.error} retry={retry} />;
  if (!result.data.items.length) return <p className="org-home-quiet">{t('暂无课时调整。', 'No credit adjustments.')}</p>;
  return result.data.items.map(({ ledgerEntry, student, studentPackage }) => {
    const { delta } = ledgerEntry;
    const unit = studentPackage.creditUnit === 'minute' ? t('分钟', Math.abs(delta) === 1 ? 'minute' : 'minutes')
      : t('课时', Math.abs(delta) === 1 ? 'credit' : 'credits');
    return <Row key={ledgerEntry.id} href={`${basePath(org)}/students/${encodeURIComponent(student.id)}/packages`}
      icon={ledgerEntry.entryType === 'reversal' ? History : ReceiptText} label={studentPackage.productName}
      value={`${delta > 0 ? '+' : ''}${delta} ${unit}`}
      detail={<><span>{student.displayName}</span><span>{ledgerEntry.entryType === 'reversal' ? t('撤销变动', 'Correction') : creditLedgerEntryLabel(ledgerEntry.entryType, t)}</span></>} />;
  });
}

function FinanceOverview({ org }: { org: School }) {
  const t = useT();
  const root = basePath(org);
  const { result, retry } = useOverview(org, getTeachingOperationsOverview);
  const operations = `${root}/operations`;
  return <>
    <Heading title={t('经营概览', 'Operations')}>
      {hasTeachingPermission(org.role, 'package:manage') && <Create href={`${root}/packages`}>{t('新建课包产品', 'New package')}</Create>}
    </Heading>
    {!result ? <ContentSkeleton variant="text" /> : 'error' in result ? <Unavailable reason={result.error} retry={retry} />
      : <OperationsMetrics root={root} overview={result.data} />}
    <div className="org-home-columns">
      {hasTeachingPermission(org.role, 'finance:read') && <Section title={t('课时调整', 'Credit adjustments')}
        action={<More href={operations}>{t('查看经营数据', 'Operations')}</More>}>
        <CreditAdjustments org={org} />
      </Section>}
      <Section title={t('常用功能', 'Shortcuts')}>
        <Row href={`${root}/packages`} icon="packages" label={t('课包管理', 'Packages')} detail={t('课包产品和授课额度', 'Products and credits')} />
        <Row href={`${root}/members`} icon="members" label={t('团队成员', 'Team members')} detail={t('查看机构成员', 'View the team')} />
      </Section>
    </div>
  </>;
}

function MemberOverview({ org }: { org: School }) {
  const t = useT();
  const { result, retry } = useOverview(org, firstMembers);
  return <>
    <Heading title={t('机构概览', 'School overview')} />
    <Section title={t('团队成员', 'Team members')} action={
      <More href={`${basePath(org)}/members`}>{t('查看全部', 'View all')}</More>
    }>
      {!result ? <ContentSkeleton variant="list" rows={3} /> : 'error' in result ? <Unavailable reason={result.error} retry={retry} />
        : !result.data.items.length ? <p className="org-home-quiet">{t('暂无成员。', 'No team members yet.')}</p>
        : result.data.items.map(member => <div key={member.userId} className="org-home-row">
          <span className="org-home-symbol"><UserRound size={20} aria-hidden /></span>
          <span className="org-home-copy"><strong>{member.displayName}</strong><small>{teachingRoleLabel(member.role, t)}</small></span>
        </div>)}
    </Section>
  </>;
}

// Suspended and archived schools retain membership reads but have no actionable dashboard.
function ReadOnlyOverview({ org }: { org: School }) {
  const t = useT();
  const root = basePath(org);
  const { result, retry } = useOverview(org, getTeachingOrganizationSummary);
  return <>
    <Heading title={t('机构概览', 'School overview')}>
      <span className="org-home-meta">{entityStatusLabel(org.status, t)}</span>
    </Heading>
    {!result ? <ContentSkeleton variant="list" rows={2} />
      : 'error' in result || !matchesAccess(org, result.data.organization)
        ? <Unavailable reason={'error' in result ? result.error : undefined} retry={retry} />
        : <>
          {hasTeachingPermission(org.role, 'student:read') && <Row href={`${root}/students`} icon="students"
            label={t('学员', 'Students')} value={result.data.studentCount} />}
          {hasTeachingPermission(org.role, 'member:read') && <Row href={`${root}/members`} icon="members"
            label={t('团队成员', 'Team members')} value={result.data.memberCount} />}
          {hasTeachingPermission(org.role, 'operations:read') && <Row href={`${root}/operations`}
            icon="operations" label={t('经营概览', 'Operations')} />}
        </>}
  </>;
}

export default function OrgDashboard({ organization, children }: { organization: School; children: ReactNode }) {
  const user = useAuthUser();
  if (!user) return null;
  const { role, status } = organization;
  return <div className="org-home" key={`${user.uid ?? user.wcaId}:${organization.id}:${organization.slug}:${role}:${status}`}>
    {status !== 'active' ? <ReadOnlyOverview org={organization} />
      : hasTeachingPermission(role, 'session:read') ? <TeachingOverview org={organization} />
      : hasTeachingPermission(role, 'operations:read') ? <FinanceOverview org={organization} />
      : hasTeachingPermission(role, 'member:read') && <MemberOverview org={organization} />}
    {children}
  </div>;
}
