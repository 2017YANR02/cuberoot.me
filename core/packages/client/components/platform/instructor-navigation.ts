'use client';

import { createElement } from 'react';
import { BookOpen, LayoutDashboard, UserRound, UsersRound, Wallet } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';

/** The desktop sidebar and mobile shortcuts share destinations and labels. */
export function useInstructorNavigation() {
  const t = useT();
  const icon = (Icon: typeof BookOpen) => createElement(Icon, { size: 19, 'aria-hidden': true });
  return [
    { id: 'instructor', href: '/platform/instructor', label: t('工作台', 'Overview'), icon: icon(LayoutDashboard) },
    { id: 'instructor-courses', href: '/platform/instructor/courses', label: t('课程管理', 'Courses'), icon: icon(BookOpen) },
    { id: 'instructor-students', href: '/platform/instructor/students', label: t('学员管理', 'Learners'), icon: icon(UsersRound) },
    { id: 'instructor-earnings', href: '/platform/instructor/earnings', label: t('收益管理', 'Earnings'), icon: icon(Wallet) },
    { id: 'instructor-profile', href: '/platform/instructor/profile', label: t('讲师主页', 'Teaching profile'), icon: icon(UserRound) },
  ];
}
