'use client';

import PageBackLink from '@/components/PageBackLink';
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { TeachingLearningContext } from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { getSessionToken, nextQuery, useAuthUser } from '@/lib/auth-store';
import { listTeachingOrganizationLearningContexts } from '@/lib/teaching-saas-api';
import { teachingErrorMessage } from './TeachingUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

interface Props {
  orgSlug: string;
  studentId: string;
  children: (context: TeachingLearningContext, isSelf: boolean) => ReactNode;
}

export default function LearnerWorkspace(props: Props) {
  const user = useAuthUser();
  return <LearnerAccountWorkspace key={`${user?.uid ?? user?.wcaId ?? 'guest'}:${props.orgSlug}:${props.studentId}`} {...props} user={user} />;
}

function LearnerAccountWorkspace({ orgSlug, studentId, children, user }: Props & { user: ReturnType<typeof useAuthUser> }) {
  const t = useT();
  const pathname = usePathname()?.replace(/^\/(?:zh|en)(?=\/|$)/, '').replace(/\/$/, '') ?? '';
  const [mounted, setMounted] = useState(false);
  const [context, setContext] = useState<TeachingLearningContext | null>(null);
  const [error, setError] = useState('');

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!mounted || !user || !getSessionToken()) return;
    let cancelled = false;
    setContext(null);
    setError('');
    void listTeachingOrganizationLearningContexts(orgSlug).then((contexts) => {
      if (cancelled) return;
      const match = contexts.find((item) => item.student.id === studentId);
      if (match) setContext(match);
      else setError(t('没有找到对应学习档案，或当前账号无权查看。', 'This learning profile was not found or is not available to this account.'));
    }).catch((reason: unknown) => {
      if (!cancelled) setError(teachingErrorMessage(reason, t));
    });
    return () => { cancelled = true; };
  }, [mounted, orgSlug, studentId, t, user]);

  if (!mounted) return <main className="teaching-page" aria-busy="true" />;
  if (!user || !getSessionToken()) {
    return (
      <main className="teaching-page teaching-centered">
        <h1>{t('学习中心', 'Learning center')}</h1>
        <p>{t('登录后查看课次、请假、周报、课后反馈、消息和训练任务。', 'Sign in to view sessions, leave requests, weekly reports, lesson feedback, messages, and training assignments.')}</p>
        <AppLink className="teaching-primary-link" href={`/account${nextQuery(window.location.pathname)}`} prefetch={false}>{t('登录', 'Sign in')}</AppLink>
      </main>
    );
  }
  if (error) {
    return <main className="teaching-page teaching-centered"><p role="alert">{error}</p><PageBackLink fallback="/learn" prefetch={false} /></main>;
  }
  if (!context) return <main className="teaching-page" aria-busy="true"><p><LoadingIndicator>{t('正在加载学习档案…', 'Loading learning profile…')}</LoadingIndicator></p></main>;

  const isSelf = context.relationships.some((relationship) => relationship.kind === 'student');
  const guardianRelationships = context.relationships
    .filter((relationship) => relationship.kind === 'guardian')
    .map((relationship) => relationship.relationship);
  const relationshipLabel = [
    ...(isSelf ? [t('学员本人', 'Learner')] : []),
    ...guardianRelationships.map((relationship) => t(`监护人：${relationship}`, `Guardian: ${relationship}`)),
  ].join(' / ');
  const baseHref = `/learn/${context.organization.slug}/students/${context.student.id}`;
  const current = (href: string, exact = false) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)) ? 'page' as const : undefined;

  return (
    <main className="teaching-page">
      <header className="teaching-header">
        <AppLink className="teaching-eyebrow" href="/learn" prefetch={false}>{t('学习中心', 'Learning center')}</AppLink>
        <div className="teaching-heading-row">
          <h1>{context.student.displayName}</h1>
          <span className="teaching-role">{relationshipLabel}</span>
        </div>
        <p className="teaching-help">{context.organization.name}</p>
      </header>
      <nav className="teaching-nav" aria-label={t('学习档案导航', 'Learning profile navigation')}>
        <AppLink href={baseHref} aria-current={current(baseHref, true)} prefetch={false}>{t('概览', 'Overview')}</AppLink>
        <AppLink href={`${baseHref}/sessions`} aria-current={current(`${baseHref}/sessions`)} prefetch={false}>{t('课次与请假', 'Sessions and leave')}</AppLink>
        <AppLink href={`${baseHref}/reports`} aria-current={current(`${baseHref}/reports`)} prefetch={false}>{t('周报', 'Reports')}</AppLink>
        <AppLink href={`${baseHref}/feedback`} aria-current={current(`${baseHref}/feedback`)} prefetch={false}>{t('课后反馈', 'Lesson feedback')}</AppLink>
        <AppLink href={`${baseHref}/messages`} aria-current={current(`${baseHref}/messages`)} prefetch={false}>{t('消息', 'Messages')}</AppLink>
        {isSelf && <AppLink href={`/training/${context.organization.slug}`} aria-current={current(`/training/${context.organization.slug}`)} prefetch={false}>{t('训练任务', 'Training assignments')}</AppLink>}
      </nav>
      <div className="teaching-content">{children(context, isSelf)}</div>
    </main>
  );
}
