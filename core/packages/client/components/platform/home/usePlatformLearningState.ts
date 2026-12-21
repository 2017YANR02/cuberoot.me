import { useContext, useEffect, useMemo, useState } from 'react';
import { getSessionToken, useAuthUser } from '@/lib/auth-store';
import { loadPlatformResource } from '@/lib/platform-gateway';
import { PlatformEntryRolesContext, PlatformNavigationContext } from '@/lib/platform-navigation-context';
import type { PlatformEntity } from '@/lib/platform-types';
import { courseLessonAccess, hasCompletedCourse, matchesPracticeEvent } from '@/lib/platform-course-catalog';
import { commerceRecord } from '@/lib/platform-commerce-format';

const noRecords: PlatformEntity[] = [];

export function usePlatformLearningState(user: ReturnType<typeof useAuthUser>, eventId: string) {
  const inShell = useContext(PlatformNavigationContext);
  const roles = useContext(PlatformEntryRolesContext);
  const [revision, setRevision] = useState(0);
  const [personal, setPersonal] = useState<{ owner: typeof user; courses: PlatformEntity[]; ownedCourses: Map<string, PlatformEntity>; accountCourseIds: Set<string>; progress: PlatformEntity[]; failed: boolean; trialHistory?: boolean } | null>(null);
  const [standalone, setStandalone] = useState<{ owner: typeof user; learner: boolean; learnerSelf?: boolean }>();
  const [currentDetail, setCurrentDetail] = useState<PlatformEntity>();

  useEffect(() => {
    setPersonal(null);
    if (!user) return;
    const controller = new AbortController();
    const options = { params: {}, signal: controller.signal };
    void Promise.allSettled([
      loadPlatformResource('account-courses', options).then(async result => {
        const active = result.items.filter(item => item.data?.isPublic !== false && (item.status == null || item.status === 'active') && item.data?.hasCurrentGrant !== false);
        const unknown = active.some(item => item.data?.courseStatus == null);
        const publicIds = unknown
          ? new Set((await loadPlatformResource('courses', { ...options, page: 1, pageSize: 60 })).items.map(item => item.id))
          : null;
        return {
          courses: active.filter(item => item.data?.courseStatus === 'published' || (item.data?.courseStatus == null && publicIds?.has(item.id))),
          // Catalog cards already come from the public endpoint. Trial history alone never unlocks one.
          ownedCourses: new Map(active.map(item => [item.id, item])),
          accountCourseIds: new Set(result.items.map(item => item.id)),
        };
      }),
      loadPlatformResource('account-progress', { ...options, includeTrialHistory: true }),
    ]).then(async ([courses, progress]) => {
      const { courses: resumable, ownedCourses, accountCourseIds } = courses.status === 'fulfilled' ? courses.value
        : { courses: [] as PlatformEntity[], ownedCourses: new Map<string, PlatformEntity>(), accountCourseIds: new Set<string>() };
      const records = progress.status === 'fulfilled' ? progress.value.items.filter(item => item.data?.isPublic !== false) : [];
      // A learner can have saved progress from a free trial before enrollment.
      // Only include it if the existing public course API confirms both the
      // course's publication and the lesson's public access scope.
      const recent = records.find(item => item.data?.status === 'in_progress' && typeof item.data?.courseId === 'string')
        ?? (resumable.length === 0 ? records.find(item => item.data?.status === 'completed' && typeof item.data?.courseId === 'string') : undefined);
      const recentCourseId = recent?.data?.courseId;
      if (typeof recentCourseId === 'string' && !resumable.some(item => item.id === recentCourseId) && !controller.signal.aborted) {
        try {
          const candidate = (await loadPlatformResource('courses', { params: { id: recentCourseId }, signal: controller.signal })).items[0];
          const lessons = Array.isArray(candidate?.data?.lessons) ? candidate.data.lessons.map(commerceRecord) : [];
          const lessonId = recent?.data?.lessonId ?? recent?.id;
          const watched = lessons.find(lesson => lesson.id === lessonId && lesson.accessScope === 'public');
          const completedPreview = recent?.data?.status === 'completed';
          if (candidate?.id === recentCourseId && candidate.data?.isPublic !== false && candidate.status === 'published' && watched && (!completedPreview || (watched.accessScope === 'public' && lessons.some(lesson => lesson.accessScope === 'entitled')))) {
            const recordByLesson = new Map<unknown, unknown>(records.filter(item => item.data?.courseId === candidate.id).map(item => [item.data?.lessonId ?? item.id, item.data?.progressBps]));
            const totalBps = lessons.reduce((sum, lesson) => { const value = recordByLesson.get(lesson.id); return sum + (typeof value === 'number' && Number.isFinite(value) ? Math.min(10000, Math.max(0, value)) : 0); }, 0);
            resumable.push({ ...candidate, data: { ...candidate.data, progressBps: Math.round(totalBps / lessons.length) } });
          }
        } catch { /* Do not resume an unavailable course from history. */ }
      }
      if (!controller.signal.aborted) setPersonal({ owner: user, courses: resumable, ownedCourses, accountCourseIds, progress: records,
        failed: courses.status === 'rejected' || progress.status === 'rejected',
        trialHistory: progress.status === 'fulfilled' ? progress.value.trialHistory : undefined });
    });
    return () => controller.abort();
  }, [user, revision]);

  // The shell already checks institution membership for this account.
  useEffect(() => {
    if (inShell || !user) return;
    if (!getSessionToken()) {
      setStandalone({ owner: user, learner: false });
      return;
    }
    let active = true;
    void import('@/lib/teaching-saas-api')
      .then(api => active ? api.listTeachingLearningContexts() : [])
      .then(items => { if (active) setStandalone({ owner: user, learner: items.length > 0,
          learnerSelf: items.some(item => item.relationships?.some(relation => relation.kind === 'student')) }); })
      .catch(() => { if (active) setStandalone({ owner: user, learner: false }); });
    return () => { active = false; };
  }, [inShell, user, revision]);

  const current = personal?.owner === user ? personal : null;
  const studiedCourseIds = useMemo(() => {
    const ids = new Set<string>();
    for (const course of current?.ownedCourses.values() ?? []) {
      if (Number(course.data?.progressBps) > 0 || Number(course.data?.completedLessons) > 0) ids.add(course.id);
    }
    for (const { data } of current?.progress ?? []) {
      if (typeof data?.courseId === 'string' && (data.status === 'in_progress' || data.status === 'completed'
        || Number(data.progressBps) > 0 || Number(data.positionSeconds) > 0)) ids.add(data.courseId);
    }
    return ids;
  }, [current]);
  const accessible = useMemo(() => current?.courses.filter(course => matchesPracticeEvent(course, eventId)) ?? [], [current, eventId]);
  const { course, resumeProgress } = useMemo(() => {
    const ids = new Set(accessible.map(item => item.id));
    const next = current?.progress.find(({ data }) => data?.status === 'in_progress'
      && typeof data.courseId === 'string' && ids.has(data.courseId));
    const course = accessible.find(item => item.id === next?.data?.courseId) ?? accessible.find(item => !hasCompletedCourse(item));
    const resumeProgress = next ?? (course && current && !current.accountCourseIds.has(course.id)
      ? current.progress.find(item => item.data?.courseId === course.id && item.data.status === 'completed') : undefined);
    return { course, resumeProgress };
  }, [current, accessible]);
  const courseId = course?.id;
  const [trialHint, setTrialHint] = useState<{ personal: NonNullable<typeof personal>; courseId: string } | null>(null);
  useEffect(() => {
    setTrialHint(null);
    if (!current || current.failed || !courseId || !resumeProgress || current.accountCourseIds.has(courseId)) return;
    const studied = current.progress.filter(item => item.data?.status === 'in_progress' || item.data?.status === 'completed' || Number(item.data?.progressBps) > 0 || Number(item.data?.positionSeconds) > 0);
    if (!studied.length || studied.some(item => typeof item.data?.courseId !== 'string' || current.accountCourseIds.has(item.data.courseId))) return;
    if (current.trialHistory !== undefined) {
      if (current.trialHistory) setTrialHint({ personal: current, courseId });
      return;
    }
    const controller = new AbortController();
    // Confirm every studied course, including courses not visible on the home
    // page. Public lessons alone do not prove the user lacks full access.
    const ids = [...new Set(studied.map(item => String(item.data?.courseId)))];
    void Promise.all(ids.map(async id => {
      const detail = (await loadPlatformResource('courses', { params: { id }, includeCourseAccess: true, signal: controller.signal })).items[0];
      const data = detail?.data;
      if (detail?.id !== id || !Array.isArray(data?.lessons) || !Array.isArray(data.lessonAccess)) return false;
      const lessons = data.lessons.map(commerceRecord);
      const { canWatch } = courseLessonAccess(data);
      const restricted = lessons.filter(lesson => lesson.accessScope === 'entitled');
      if (!restricted.length || restricted.some(lesson => typeof lesson.id !== 'string' || canWatch(lesson.id, lesson.accessScope))) return false;
      return studied.filter(item => item.data?.courseId === id).every(item => {
        const lesson = lessons.find(row => row.id === (item.data?.lessonId ?? item.id));
        return lesson?.accessScope === 'public';
      });
    })).then(results => {
      if (!controller.signal.aborted && results.every(Boolean)) setTrialHint({ personal: current, courseId });
    }).catch(() => { /* Unknown entitlement or incomplete history: no redemption prompt. */ });
    return () => controller.abort();
  }, [current, courseId, resumeProgress]);
  const hasLessonRows = Array.isArray(course?.data?.lessons);
  useEffect(() => {
    setCurrentDetail(undefined);
    if (!courseId || hasLessonRows) return;
    const controller = new AbortController();
    void loadPlatformResource('courses', { params: { id: courseId }, includeCourseAccess: true, signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setCurrentDetail(result.items[0]);
    }).catch(() => {});
    return () => controller.abort();
  }, [courseId, hasLessonRows]);

  return {
    loading: Boolean(user && !current),
    retrySchool: user && inShell && roles.learnerFailed ? roles.retry : undefined,
    retry: () => {
      if (inShell && roles.failed && !roles.checking) roles.retry();
      setRevision(value => value + 1);
    },
    failed: current?.failed ?? false,
    course,
    detail: currentDetail?.id === courseId ? currentDetail : undefined,
    accessible,
    records: current?.progress ?? noRecords,
    ownedCourses: current?.ownedCourses,
    studiedCourseIds,
    learnerSelf: inShell ? roles.learnerSelf : standalone?.owner === user ? standalone?.learnerSelf : undefined,
    institutional: Boolean(user && (inShell ? roles.learner : standalone?.owner === user && standalone.learner)),
    trialOnly: trialHint?.personal === current && trialHint?.courseId === courseId,
  };
}
