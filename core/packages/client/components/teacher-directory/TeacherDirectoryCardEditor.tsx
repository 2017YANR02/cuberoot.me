'use client';

import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import type { TeacherProfileCourse } from '@/lib/teacher-profile-data';
import { localDirectoryText } from '@/lib/teacher-directory-presentation';

export function CourseCardEditor({ courses, courseId, onChange }: {
  courses?: TeacherProfileCourse[];
  courseId?: string;
  onChange: (courseId?: string) => void;
}) {
  const t = useT();
  const lang = useLang();
  const all = { value: '', label: t('全部已发布课程', 'All published courses') };
  const items = [all, ...(courses ?? []).map(course => ({
    value: course.id, label: localDirectoryText(course.titleZh, course.titleEn, lang),
  }))];
  const picked = items.find(item => item.value === (courseId ?? ''));
  return <div className="studio-course-controls">
    {courses === undefined ? <p role="status">{t('正在加载课程…', 'Loading courses…')}</p> : !courses.length ? <>
      <p>{t('课程发布后会出现在这里。', 'Your courses will appear here after publication.')}</p>
      <AppLink className="platform-button" href="/platform/instructor/courses">{t('管理课程', 'Manage courses')}</AppLink>
    </> : <>
      <CompactSelect ariaLabel={t('展示课程', 'Courses to show')} value={courseId ?? ''}
        label={picked?.label ?? t('所选课程暂不可展示', 'Selected course is unavailable')}
        items={items} onChange={value => onChange(value || undefined)} showArrow />
      {!picked && <p>{t('可重新选择要展示的课程。', 'Choose another course to display.')}</p>}
    </>}
  </div>;
}
