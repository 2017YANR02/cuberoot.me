'use client';

import PageHeading from '@/components/PageHeading';
import { useEffect, useState } from 'react';
import type { TeachingLearningContext } from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { getSessionToken, nextQuery, useAuthUser } from '@/lib/auth-store';
import { listTeachingLearningContexts } from '@/lib/teaching-saas-api';
import { MutationMessage, teachingErrorMessage } from '@/components/teaching/TeachingUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

export default function LearningCenterPage() {
  const user = useAuthUser();
  return <LearningCenterAccountPage key={user?.uid ?? user?.wcaId ?? 'guest'} user={user} />;
}

function LearningCenterAccountPage({ user }: { user: ReturnType<typeof useAuthUser> }) {
  const t = useT();
  const [mounted, setMounted] = useState(false);
  const [contexts, setContexts] = useState<TeachingLearningContext[]>([]);
  const [loading, setLoading] = useState(true);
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
  }, [mounted, t, user]);

  if (!mounted) return <main className="teaching-page" aria-busy="true" />;
  if (!user || !getSessionToken()) {
    return (
      <main className="teaching-page teaching-centered">
        <PageHeading>{t('学习中心', 'Learning center')}</PageHeading>
        <p>{t('登录后查看学员周报、课后反馈和训练任务。', 'Sign in to view weekly reports, lesson feedback, and training assignments.')}</p>
        <AppLink className="teaching-primary-link" href={`/account${nextQuery(window.location.pathname)}`} prefetch={false}>{t('登录', 'Sign in')}</AppLink>
      </main>
    );
  }

  return (
    <main className="teaching-page">
      <header className="teaching-header">
        <PageHeading>{t('学习中心', 'Learning center')}</PageHeading>
        <p className="teaching-lead">{t('查看与当前账号关联的学员档案。监护人只能看到明确向监护人发布的内容。', 'View learner profiles linked to this account. Guardians only see content explicitly published to guardians.')}</p>
      </header>
      {contexts.some(context => context.relationships.some(relationship => relationship.kind === 'student')) && <section className="teaching-list">
        <h2>{t('每日训练打卡', 'Daily training check-in')}</h2>
        {contexts.filter(context => context.relationships.some(relationship => relationship.kind === 'student')).map(context => <AppLink className="teaching-row teaching-row-link" key={context.organization.slug} href={`/training/${context.organization.slug}`} prefetch={false}>
          <div className="teaching-row-main">
            <div className="teaching-row-title">{context.organization.name}</div>
            <div className="teaching-row-meta">{t('进入班级训练与排名', 'Open class training and ranking')}</div>
          </div>
        </AppLink>)}
      </section>}
      {loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载学习档案…', 'Loading learning profiles…')}</LoadingIndicator></p> : error ? (
        <MutationMessage message={error} error />
      ) : contexts.length === 0 ? (
        <p className="teaching-empty">{t('当前账号还没有关联的学员档案。', 'No learner profiles are linked to this account yet.')}</p>
      ) : (
        <div className="teaching-list">
          {contexts.map((context) => {
            const isSelf = context.relationships.some((relationship) => relationship.kind === 'student');
            const guardianRelationships = context.relationships
              .filter((relationship) => relationship.kind === 'guardian')
              .map((relationship) => relationship.relationship);
            return (
              <AppLink
                className="teaching-row teaching-row-link"
                href={`/learn/${context.organization.slug}/students/${context.student.id}`}
                prefetch={false}
                key={`${context.organization.slug}:${context.student.id}`}
              >
                <div className="teaching-row-main">
                  <div className="teaching-row-title">{context.student.displayName}</div>
                  <div className="teaching-row-meta">{context.organization.name}</div>
                </div>
                <span className="teaching-status">{[
                  ...(isSelf ? [t('本人', 'Self')] : []),
                  ...guardianRelationships.map((relationship) => t(`监护人：${relationship}`, `Guardian: ${relationship}`)),
                ].join(' / ')}</span>
              </AppLink>
            );
          })}
        </div>
      )}
    </main>
  );
}
