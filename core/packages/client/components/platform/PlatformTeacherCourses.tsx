'use client';

import MoreToggle from '@/components/MoreToggle';
import { useEffect, useState } from 'react';
import AppLink from '@/components/AppLink';
import { apiUrl } from '@/lib/api-base';
import { platformDisplayText } from '@/lib/platform-types';
import { useT } from '@/hooks/useT';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { ArrowRight } from '@app-foundation/icons/lucide';
import { courseCatalogDetails } from '@/lib/platform-course-catalog';
import { PlatformCourseCover } from './PlatformCourseCatalog';
import type { TeacherProfileCourse as TeacherCourse } from '@/lib/teacher-profile-data';

/** Uses the public course-owner association; the standalone directory still loads on demand. */
export function PlatformTeacherCourses({ teacherId, inline = false, initialCourses }: { teacherId: number; inline?: boolean; initialCourses?: TeacherCourse[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loadedCourses, setCourses] = useState<TeacherCourse[] | null>(null);
  const courses = initialCourses ?? loadedCourses;
  const [failed, setFailed] = useState(false);
  const load = inline || open;
  useEffect(() => {
    if (!load || initialCourses) return;
    const controller = new AbortController();
    setCourses(null); setFailed(false);
    void fetch(apiUrl(`/v1/platform/teachers/${teacherId}/courses?v=3`), { signal: controller.signal, cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error('courses_unavailable');
      const data = await response.json() as { items: TeacherCourse[] };
      if (!controller.signal.aborted) setCourses(data.items);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [load, teacherId, retry, initialCourses]);
  const title = t('开设的在线课程', 'Online courses');
  const content = <div>
    {failed ? <p role="alert">{t('课程暂时无法加载。', 'Courses could not be loaded.')} <button type="button" onClick={() => setRetry(value => value + 1)}>{t('重试', 'Retry')}</button></p>
      : courses === null ? <ContentSkeleton variant="list" label={t('正在加载课程…', 'Loading courses…')} />
        : courses.length === 0 ? <p>{t('尚未发布在线课程。', 'No online courses published yet.')}</p>
          : courses.map(course => {
            const name = platformDisplayText(t(course.titleZh || course.titleEn, course.titleEn || course.titleZh));
            const href = `/platform/courses/${encodeURIComponent(course.slug || course.id)}`;
            if (!inline) return <AppLink key={course.id} href={href} prefetch={false}>{name}</AppLink>;
            const summary = t(course.summaryZh || course.summaryEn || '', course.summaryEn || course.summaryZh || '');
            const details = courseCatalogDetails({ id: course.id, title: name, data: course });
            return <AppLink key={course.id} href={href} prefetch={false}>
              <PlatformCourseCover {...details} sizes="124px" />
              <div>
                <strong>{name}</strong>
                {summary && summary !== name && <p>{summary}</p>}
                {details.lessonCount != null && <small>{t(`${details.lessonCount} 课时`, `${details.lessonCount} ${details.lessonCount === 1 ? 'lesson' : 'lessons'}`)}</small>}
              </div>
              <ArrowRight size={16} aria-hidden />
            </AppLink>;
          })}
  </div>;
  if (inline) return <section className="platform-profile-courses"><h3>{title}</h3>{content}</section>;
  return <details open={open} onToggle={event => setOpen(event.currentTarget.open)} className="directory-scripts">
    <MoreToggle as="summary">{title}</MoreToggle>
    {open && content}
  </details>;
}
