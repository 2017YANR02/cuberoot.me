'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { ChevronRight, ClipboardCheck, GraduationCap } from '@app-foundation/icons/lucide';
import HomeworkNotice from '@/components/teaching/HomeworkNotice';
import PageHeading from '@/components/PageHeading';
import { learnerIdentity } from '@/components/teaching/LearnerWorkspace';
import { useEffect, useState } from 'react';
import type { TeachingLearningContext } from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { getSessionToken, loginHref, useAuthUser } from '@/lib/auth-store';
import { listTeachingLearningContexts } from '@/lib/teaching-saas-api';
import { MutationMessage, teachingErrorMessage } from '@/components/teaching/TeachingUi';

export default function LearningCenterPage() {
  const user = useAuthUser();
  return <LearningCenterAccountPage key={user?.uid ?? user?.wcaId ?? 'guest'} user={user} />;
}

function LearningCenterAccountPage({ user }: { user: ReturnType<typeof useAuthUser> }) {
  const t = useT();
  const [mounted, setMounted] = useState(false);
  const [contexts, setContexts] = useState<TeachingLearningContext[]>([]);
  const [loading, setLoading] = useState(true);
  const [attempt, retry] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!mounted || !user || !getSessionToken()) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    void listTeachingLearningContexts().then((value) => {
      if (!cancelled) setContexts(value);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(teachingErrorMessage(reason, t));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [attempt, mounted, t, user]);

  if (!mounted) return <main className="teaching-page" aria-busy="true" />;
  if (!user || !getSessionToken()) {
    return (
      <main className="teaching-page school-learning teaching-centered">
        <PageHeading>{t('机构学习', 'School learning')}</PageHeading>
        <p>{t('登录后查看课表、作业和老师的反馈。', 'Sign in to see your schedule, homework and feedback.')}</p>
        <AppLink className="btn-primary" href={loginHref()} prefetch={false}>{t('登录', 'Sign in')}</AppLink>
      </main>
    );
  }

  return (
    <main className="teaching-page school-learning">
      <header className="teaching-header">
        <PageHeading>{t('机构学习', 'School learning')}</PageHeading>
      </header>
      {contexts.some(context => context.relationships.some(r => r.kind === 'student')) && <HomeworkNotice />}
      {loading ? <ClientLoadStatus label={{ zh: '正在加载学习档案…', en: 'Loading learning profiles…' }} /> : error ? (
        <div className="school-retry">
          <MutationMessage message={error} error />
          <button type="button" className="btn-secondary" onClick={() => retry(n => n + 1)}>{t('重试', 'Retry')}</button>
        </div>
      ) : contexts.length === 0 ? (
        <p className="teaching-empty">{t('还没有学员档案。请老师发邀请链接，用这个账号打开。', 'No linked learner profiles. Ask your teacher for an invitation link and open it while signed in to this account.')}</p>
      ) : (
        <ul className="school-profiles" aria-label={t('学员档案', 'Learner profiles')}>
          {contexts.map(context => {
            const { organization, student } = context;
            const { isSelf, relationshipLabel } = learnerIdentity(context, t);
            const slug = encodeURIComponent(organization.slug);
            return <li key={`${organization.slug}:${student.id}`}>
              <AppLink className="school-profile" href={`/learn/${slug}/students/${encodeURIComponent(student.id)}`} prefetch={false}>
                <GraduationCap size={24} aria-hidden />
                <span className="school-profile-copy">
                  <strong>{student.displayName}</strong>
                  <span>{relationshipLabel}</span>
                  <small>{organization.name}</small>
                </span>
                <span className="school-profile-open">
                  {isSelf ? t('查看档案', 'Open profile') : t('课表与反馈', 'Schedule and feedback')}
                  <ChevronRight size={16} aria-hidden />
                </span>
              </AppLink>
              {isSelf && <AppLink className="btn-primary" href={`/training/${slug}`} prefetch={false}
                aria-label={t(`${student.displayName}在${organization.name}的作业`, `Homework for ${student.displayName} at ${organization.name}`)}>
                <ClipboardCheck size={17} aria-hidden />{t('我的作业', 'My homework')}
              </AppLink>}
            </li>;
          })}
        </ul>
      )}
    </main>
  );
}
