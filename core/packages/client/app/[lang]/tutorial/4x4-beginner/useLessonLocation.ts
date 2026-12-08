import { useCallback, useEffect } from 'react';
import { parseAsString, useQueryStates } from 'nuqs';
import type { CourseChapter, CoursePosition } from '../components/InteractiveTutorial';

const lessonStep = (chapterIndex: number) => `lesson-${chapterIndex + 1}`;

export function useLessonLocation(chapters: readonly CourseChapter[], defaultChapterIndex = 0) {
  const [{ step, section }, setLocation] = useQueryStates({ step: parseAsString, section: parseAsString });
  const requestedIndex = chapters.findIndex((_, index) => step === lessonStep(index));
  const chapterIndex = requestedIndex < 0 ? defaultChapterIndex : requestedIndex;
  const chapter = chapters[chapterIndex];
  const firstSection = chapter.sections[0].id;
  const sectionId = (requestedIndex < 0 ? undefined : chapter.sections.find(item => item.id === section)?.id)
    ?? firstSection;
  const canonicalStep = lessonStep(chapterIndex);
  const canonicalSection = sectionId === firstSection ? null : sectionId;

  useEffect(() => {
    if (step !== canonicalStep || section !== canonicalSection) {
      void setLocation({ step: canonicalStep, section: canonicalSection });
    }
  }, [step, section, canonicalStep, canonicalSection, setLocation]);

  const navigate = useCallback(({ chapterIndex, sectionId }: CoursePosition, chapterChanged: boolean) => {
    const step = lessonStep(chapterIndex);
    const section = sectionId === chapters[chapterIndex].sections[0].id ? null : sectionId;
    void setLocation({ step, section }, { history: chapterChanged ? 'push' : 'replace' });
  }, [chapters, setLocation]);

  return { location: { chapterIndex, sectionId }, navigate };
}
