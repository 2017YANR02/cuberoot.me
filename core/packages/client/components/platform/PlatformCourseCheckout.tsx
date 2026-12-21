'use client';

import type { RefObject } from 'react';
import AppLink from '@/components/AppLink';
import { Tooltip } from '@/components/Tooltip';
import { ArrowLeft } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { nextQuery, useAuthUser } from '@/lib/auth-store';
import { courseCatalogDetails, courseListPrice } from '@/lib/platform-course-catalog';
import { platformCourseCheckoutHref } from '@/lib/platform-routes';
import type { PlatformEntity } from '@/lib/platform-types';
import type { RunAction } from './PlatformActionTypes';
import { PlatformCourseArt, PlatformCourseCover } from './PlatformCourseCatalog';
import { PlatformCoursePurchaseInfo } from './PlatformCoursePurchaseInfo';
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
  const lessons = Array.isArray(course.data?.lessons) ? course.data.lessons : [];
  const count = details.lessonCount ?? lessons.length;
  const price = courseListPrice(course);
  const backLabel = t('返回课程详情', 'Back to course');
  const returnTo = `${lang === 'zh' ? '/zh' : ''}${platformCourseCheckoutHref(course.id)}`;
  return <div className="platform-route platform-course-checkout" data-platform-page="course-checkout">
    <header className="page-heading">
      <Tooltip content={backLabel} placement="bottom">{tip =>
        <AppLink {...tip} className="back-home" href={`/platform/courses/${encodeURIComponent(course.id)}`} replace aria-label={backLabel}>
          <ArrowLeft size={16} aria-hidden />
        </AppLink>}
      </Tooltip>
      <h1>{t('课程结算', 'Course checkout')}</h1>
    </header>
    <div className="platform-checkout-course">
      <PlatformCourseCover coverUrl={details.coverUrl} fallbackCoverUrl={details.fallbackCoverUrl} sizes="144px" eager
        artwork={<PlatformCourseArt eventId={details.puzzles[0]} courseId={course.id} />} />
      <div>
        <h2>{course.title}</h2>
        {(instructors || count > 0) && <p>
          {instructors && <span>{instructors}</span>}
          {count > 0 && <span>{t(`${count} 节课`, count === 1 ? '1 lesson' : `${count} lessons`)}</span>}
        </p>}
        {!user && price && <strong>{t('标价', 'List price')} {price}</strong>}
      </div>
    </div>
    <PlatformCoursePurchaseInfo course={course} details={details} lessons={lessons} />
    {user ? <PlatformPurchaseForm entity={course} kind="course" orderRequest={orderRequest} busy={busy} runAction={runAction} />
      : <AppLink className="platform-button platform-button-primary" href={`/account${nextQuery(returnTo)}`} prefetch={false}>
        {t('登录后继续结算', 'Sign in to continue')}
      </AppLink>}
    {message && <p className="platform-action-message" role="alert">{message} <AppLink href="/platform/orders" prefetch={false}>{t('我的订单', 'My orders')}</AppLink></p>}
  </div>;
}
