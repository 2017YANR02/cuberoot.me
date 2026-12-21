'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import PageHeading from '@/components/PageHeading';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { readEntryNavigationBack, subscribeEntryNavigation } from '@/lib/entry-navigation';
import { ArrowLeftRight } from '@app-foundation/icons/lucide';
import { usePathname } from 'next/navigation';
import type { TeachingLearningContext } from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { getSessionToken, loginHref, useAuthUser } from '@/lib/auth-store';
import { listTeachingOrganizationLearningContexts } from '@/lib/teaching-saas-api';
import { teachingErrorMessage } from './TeachingUi';

interface Props {
  orgSlug: string;
  studentId: string;
  children: (context: TeachingLearningContext, isSelf: boolean) => ReactNode;
}

export function learnerIdentity(context: TeachingLearningContext, t: ReturnType<typeof useT>) {
  const isSelf = context.relationships.some((relationship) => relationship.kind === 'student');
  const guardianRelationships = context.relationships
    .filter((relationship) => relationship.kind === 'guardian')
    .map((relationship) => relationship.relationship);
  const relationshipLabel = [
    ...(isSelf ? [t('学员本人', 'Learner')] : []),
    ...guardianRelationships.map((relationship) => t(`监护人：${relationship}`, `Guardian: ${relationship}`)),
  ].join(' / ');
  return { isSelf, relationshipLabel };
}

export default function LearnerWorkspace(props: Props) {
  const user = useAuthUser();
  return <LearnerAccountWorkspace key={`${user?.uid ?? user?.wcaId ?? 'guest'}:${props.orgSlug}:${props.studentId}`} {...props} user={user} />;
}

function LearnerAccountWorkspace({ orgSlug, studentId, children, user }: Props & { user: ReturnType<typeof useAuthUser> }) {
  const t = useT();
  const pathname = usePathname()?.replace(/^\/(?:zh|en)(?=\/|$)/, '').replace(/\/$/, '') ?? '';
  const back = useSyncExternalStore(subscribeEntryNavigation, readEntryNavigationBack, () => null);
  const switchProfile = back && !/^\/(?:zh\/|en\/)?learn\/?(?:[?#]|$)/.test(back) && (
    <AppLink className="btn-secondary" href="/learn" prefetch={false}>
      <ArrowLeftRight size={16} aria-hidden />{t('切换档案', 'Switch profile')}
    </AppLink>
  );
  const [mounted, setMounted] = useState(false);
  const [context, setContext] = useState<TeachingLearningContext | null>(null);
  const [attempt, retry] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!mounted || !user || !getSessionToken()) return;
    let cancelled = false;
    setContext(null);
    setError('');
    void listTeachingOrganizationLearningContexts(orgSlug).then((contexts) => {
      if (cancelled) return;
      const match = contexts.find(item => item.organization.slug === orgSlug && item.student.id === studentId);
      if (match) setContext(match);
      else setError(t('没有找到对应学习档案，或当前账号无权查看。', 'This learning profile was not found or is not available to this account.'));
    }).catch((reason: unknown) => {
      if (!cancelled) setError(teachingErrorMessage(reason, t));
    });
    return () => { cancelled = true; };
  }, [attempt, mounted, orgSlug, studentId, t, user]);

  if (!mounted) return <main className="teaching-page" aria-busy="true" />;
  if (!user || !getSessionToken()) {
    return (
      <main className="teaching-page school-learning teaching-centered">
        <PageHeading backHref="/learn">{t('机构学习', 'School learning')}</PageHeading>
        <p>{t('登录后可查看课表、请假、做作业或联系老师。', 'Sign in to check your schedule, request leave, practise or contact your teacher.')}</p>
        <AppLink className="btn-primary" href={loginHref()} prefetch={false}>{t('登录', 'Sign in')}</AppLink>
      </main>
    );
  }
  if (error) {
    return <main className="teaching-page school-learning teaching-centered">
      <PageHeading backHref="/learn">{t('机构学习', 'School learning')}</PageHeading>
      <p role="alert">{error}</p>
      <div className="school-retry">
        <button type="button" className="btn-primary" onClick={() => retry(n => n + 1)}>{t('重试', 'Retry')}</button>
        {switchProfile}
      </div>
    </main>;
  }
  if (!context) return <ClientLoadStatus label={{ zh: '正在加载学习档案…', en: 'Loading learning profile…' }} />;

  const { isSelf, relationshipLabel } = learnerIdentity(context, t);
  const baseHref = `/learn/${context.organization.slug}/students/${context.student.id}`;
  const current = (href: string, exact = false) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)) ? 'page' as const : undefined;

  return (
    <main className="teaching-page school-learning">
      <header className="teaching-header">
        <div className="school-heading">
          <PageHeading backHref="/learn">{t('机构学习', 'School learning')}</PageHeading>
          {switchProfile}
        </div>
        <div className="school-identity">
          <strong>{context.organization.name}</strong>
          <span>{context.student.displayName}</span>
          <span>{relationshipLabel}</span>
        </div>
      </header>
      {!current(baseHref, true) && <nav className="teaching-nav" aria-label={t('学习档案导航', 'Learning profile navigation')}>
        <AppLink href={baseHref} aria-current={current(baseHref, true)} prefetch={false}>{t('概览', 'Overview')}</AppLink>
        <AppLink href={`${baseHref}/sessions`} aria-current={current(`${baseHref}/sessions`)} prefetch={false}>{t('课表与请假', 'Schedule and leave')}</AppLink>
        <AppLink href={`${baseHref}/reports`} aria-current={current(`${baseHref}/reports`)} prefetch={false}>{t('学习周报', 'Weekly reports')}</AppLink>
        <AppLink href={`${baseHref}/feedback`} aria-current={current(`${baseHref}/feedback`)} prefetch={false}>{t('课后反馈', 'Lesson feedback')}</AppLink>
        <AppLink href={`${baseHref}/messages`} aria-current={current(`${baseHref}/messages`)} prefetch={false}>{t('家校消息', 'Messages')}</AppLink>
        {isSelf && <AppLink href={`/training/${context.organization.slug}`} aria-current={current(`/training/${context.organization.slug}`)} prefetch={false}>{t('我的作业', 'My homework')}</AppLink>}
      </nav>}
      <div className="teaching-content">{children(context, isSelf)}</div>
    </main>
  );
}
