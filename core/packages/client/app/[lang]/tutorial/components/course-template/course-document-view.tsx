import type { CourseChapter } from '../InteractiveTutorial';
import { chapterOverview, CourseOverview, Observation, Playback } from './CourseSections';
import { previewDemo, type StudioDocument, type StudioSelection } from './studio/studio-model';

export function courseDocumentChapters(document: StudioDocument, preview?: StudioSelection & { fromScene: number }): CourseChapter[] {
  return document.chapters.filter(chapter => chapter.sections.length).map(chapter => ({
    id: chapter.id, title: chapter.title,
    sections: chapter.sections.map(section => {
      const { demo, id } = section;
      const title = section.navTitle ?? demo.title;
      if (section.kind === 'comparison') {
        const overview = chapterOverview({ title: demo.title, before: demo, after: section.after, note: demo.intro });
        return { ...overview, id, title: section.navTitle ?? overview.title };
      }
      if (section.kind === 'observation' || (section.kind === 'animation' && !section.scenes.length)) {
        return { id, title, stage: () =>
          <Observation title={demo.title} note={demo.intro} setup={demo.setup} focus={demo.focus} stickerPaint={demo.stickerPaint} /> };
      }
      if (section.kind === 'cards') {
        return { id, title, index: (select: (chapterId: string, sectionId?: string) => void) =>
          <CourseOverview heading={demo.title} introduction={demo.intro.zh || demo.intro.en ? demo.intro : undefined}
            items={section.cards} select={cardId => {
              const target = section.cards.find(card => card.id === cardId);
              if (target?.chapterId) select(target.chapterId, target.sectionId);
            }} /> };
      }
      const start = chapter.id === preview?.chapterId && id === preview.sectionId ? preview.fromScene : 0;
      const playback = start > 0 ? previewDemo(section, start) : { ...demo, phases: section.scenes };
      return { id, title, stage: () => <Playback key={id} demo={playback} captionMode={section.captionMode}
        showPhaseMarkers={section.showPhaseMarkers} /> };
    }),
  }));
}
