'use client';

import type { RefObject } from 'react';
import AppLink from '@/components/AppLink';
import { ArrowLeft } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { nextQuery, useAuthUser } from '@/lib/auth-store';
import { commerceMoney } from '@/lib/platform-commerce-format';
import { courseCatalogDetails } from '@/lib/platform-course-catalog';
import { platformCourseCheckoutHref } from '@/lib/platform-routes';
import type { PlatformEntity } from '@/lib/platform-types';
import type { RunAction } from './PlatformActionTypes';
import { PlatformCourseCover } from './PlatformCourseCatalog';
import { type OrderAttempt, PlatformPurchaseForm } from './PlatformPurchaseForm';

export default function PlatformCourseCheckout({ course, busy, runAction, message, orderRequest }: {
  orderRequest: RefObject<OrderAttempt | null>;
  course: PlatformEntity; busy: string | null; runAction: RunAction; message: string | null;
}) {
  const t = useT();
  const lang = useLang();
  const user = useAuthUser();
  const details = courseCatalogDetails(course);
  const instructors = t(details.instructors.join('、'), details.instructorsEn.join(', '));
  const count = details.lessonCount ?? (Array.isArray(course.data?.lessons) ? course.data.lessons.length : 0);
  const returnTo = `${lang === 'zh' ? '/zh' : ''}${platformCourseCheckoutHref(course.id)}`;
  return <div className="platform-route platform-course-checkout" data-platform-page="course-checkout">
    <header className="page-heading">
      <AppLink className="back-home" href={`/platform/courses/${encodeURIComponent(course.id)}`}
        replace aria-label={t('返回课程详情', 'Back to course')}>
        <ArrowLeft size={16} aria-hidden />
      </AppLink>
      <h1>{t('课程结算', 'Course checkout')}</h1>
    </header>
    <div className="platform-checkout-course">
      <PlatformCourseCover coverUrl={details.coverUrl} fallbackCoverUrl={details.fallbackCoverUrl} sizes="144px" eager />
      <div>
        <h2>{course.title}</h2>
        {(instructors || count > 0) && <p>
          {instructors && <span>{instructors}</span>}
          {count > 0 && <span>{t(`${count} 节课`, count === 1 ? '1 lesson' : `${count} lessons`)}</span>}
        </p>}
        {!user && course.data?.baseAmountMinor != null && <strong>{commerceMoney(course.data.baseAmountMinor, course.data.currency)}</strong>}
      </div>
    </div>
    {user ? <PlatformPurchaseForm entity={course} kind="course" orderRequest={orderRequest} busy={busy} runAction={runAction} />
      : <AppLink className="platform-button platform-button-primary" href={`/account${nextQuery(returnTo)}`} prefetch={false}>
        {t('登录后继续结算', 'Sign in to continue')}
      </AppLink>}
    {message && <p className="platform-action-message" role="alert">{message} <AppLink href="/platform/orders" prefetch={false}>{t('我的订单', 'My orders')}</AppLink></p>}
  </div>;
}
