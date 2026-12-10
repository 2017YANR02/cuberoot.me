'use client';

import { useMemo } from 'react';
import InteractiveTutorial from '../InteractiveTutorial';
import { courseDocumentChapters } from './course-document-view';
import { CourseCubeProvider } from './CourseSections';
import type { StudioCourse, StudioDocument } from './studio/studio-model';
import { useLessonLocation } from './useLessonLocation';

const ORIENTATION = "z2 y'";
const SCHEME = 'ygrwbo';

export default function EditableTutorial({ course, source, defaultChapterIndex = 0 }: {
  course: StudioCourse; source: StudioDocument; defaultChapterIndex?: number;
}) {
  const chapters = useMemo(() => courseDocumentChapters(source), [source]);
  const { location, navigate } = useLessonLocation(chapters, defaultChapterIndex);
  return <CourseCubeProvider order={4} scheme={SCHEME} orientation={ORIENTATION}>
          <InteractiveTutorial title={source.title} puzzle="4x4" orientation={ORIENTATION}
            chapters={chapters} location={location} onNavigate={navigate}
            catalogHref="/tutorial?puzzle=4x4" practiceEnabled={false} compactLandscapeHeader />
        </CourseCubeProvider>;
}
