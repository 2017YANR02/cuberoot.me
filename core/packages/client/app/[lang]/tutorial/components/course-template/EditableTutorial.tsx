'use client';

import dynamic from 'next/dynamic';
import { CourseExtrasContext, type CourseRenderers } from './CourseExtras';
import { useMemo } from 'react';
import { parseAsBoolean, useQueryState } from 'nuqs';
import { Pencil } from '@app-foundation/icons/lucide';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { tr } from '@/i18n/tr';
import { useIsAdmin } from '@/lib/auth-store';
import InteractiveTutorial from '../InteractiveTutorial';
import { courseDocumentChapters } from './course-document-view';
import { CourseCubeProvider } from './CourseSections';
import type { StudioCourse, StudioDocument } from './studio/studio-model';
import { tutorialCubeConfig } from './tutorial-cube-config';
import { useLessonLocation } from './useLessonLocation';

const TutorialStudio = dynamic(() => import('./studio/TutorialStudio'), { ssr: false, loading: () => <ClientLoadStatus /> });

export default function EditableTutorial({ course, source, defaultChapterIndex = 0, renderers }: {
  course: StudioCourse; source: StudioDocument; defaultChapterIndex?: number; renderers?: CourseRenderers;
}) {
  const { context, puzzle, orientation } = tutorialCubeConfig(course);
  const chapters = useMemo(() => courseDocumentChapters(source, undefined, course), [source, course]);
  const { location, navigate } = useLessonLocation(chapters, defaultChapterIndex, puzzle === 'fto');
  const [editing, setEditing] = useQueryState('edit', parseAsBoolean.withDefault(false));
  const isAdmin = useIsAdmin();
  const canEdit = isAdmin || (course !== 'template' && process.env.NODE_ENV === 'development');
  const editLabel = tr({ zh: '编辑教程', en: 'Edit tutorial' });

  return <CourseExtrasContext.Provider value={renderers ?? {}}>{canEdit && editing
      ? <TutorialStudio key={course} course={course} source={source}
          initialSelection={{ chapterId: chapters[location.chapterIndex].id, sectionId: location.sectionId }}
          onExit={() => void setEditing(null)} />
      : <CourseCubeProvider value={context}>
          <InteractiveTutorial key={chapters.length} title={source.title} puzzle={puzzle} orientation={orientation}
            chapters={chapters} location={location} onNavigate={navigate}
            headerAction={canEdit ? <button type="button" className="course-header-edit" aria-label={editLabel} onClick={() => void setEditing(true)}>
              <Pencil size={14} aria-hidden="true" /><span>{editLabel}</span>
            </button> : undefined}
            catalogHref={`/tutorial?puzzle=${puzzle}`} practiceEnabled={false} compactLandscapeHeader />
        </CourseCubeProvider>}</CourseExtrasContext.Provider>;
}
