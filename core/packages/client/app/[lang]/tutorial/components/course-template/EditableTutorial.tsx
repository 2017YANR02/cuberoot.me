'use client';

import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import { parseAsBoolean, useQueryState } from 'nuqs';
import { Pencil } from '@app-foundation/icons/lucide';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { T } from '@/i18n/tr';
import { useIsAdmin } from '@/lib/auth-store';
import InteractiveTutorial from '../InteractiveTutorial';
import { courseDocumentChapters } from './course-document-view';
import { CourseCubeProvider } from './CourseSections';
import type { StudioCourse, StudioDocument } from './studio/studio-model';
import { useLessonLocation } from './useLessonLocation';

const TutorialStudio = dynamic(() => import('./studio/TutorialStudio'), { ssr: false, loading: () => <ClientLoadStatus /> });
const ORIENTATION = "z2 y'";
const SCHEME = 'ygrwbo';

export default function EditableTutorial({ course, source, defaultChapterIndex = 0 }: {
  course: StudioCourse; source: StudioDocument; defaultChapterIndex?: number;
}) {
  const chapters = useMemo(() => courseDocumentChapters(source), [source]);
  const { location, navigate } = useLessonLocation(chapters, defaultChapterIndex);
  const [editing, setEditing] = useQueryState('edit', parseAsBoolean.withDefault(false));
  const isAdmin = useIsAdmin();
  const canEdit = isAdmin || (course === '4x4-beginner' && process.env.NODE_ENV === 'development');

  return canEdit && editing
      ? <TutorialStudio key={course} course={course} source={source}
          initialSelection={{ chapterId: chapters[location.chapterIndex].id, sectionId: location.sectionId }}
          onExit={() => void setEditing(null)} />
      : <CourseCubeProvider order={4} scheme={SCHEME} orientation={ORIENTATION}>
          <InteractiveTutorial title={source.title} puzzle="4x4" orientation={ORIENTATION}
            chapters={chapters} location={location} onNavigate={navigate}
            headerAction={canEdit ? <button type="button" className="course-header-edit" onClick={() => void setEditing(true)}>
              <Pencil size={14} aria-hidden="true" /><T zh="编辑教程" en="Edit tutorial" />
            </button> : undefined}
            catalogHref="/tutorial?puzzle=4x4" practiceEnabled={false} compactLandscapeHeader />
        </CourseCubeProvider>;
}
