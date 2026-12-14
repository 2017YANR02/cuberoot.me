import { T } from '@/i18n/tr';
import FtoPlayback from './FtoPlayback';
import SectionLinks from './SectionLinks';
import { tutorialCubeConfig } from './tutorial-cube-config';
import type { CourseChapter } from '../InteractiveTutorial';
import { chapterOverview, CourseOverview, DiagramGallery, Observation, Playback } from './CourseSections';
import { previewDemo, sectionNavigationTitle, type StudioCourse, type StudioDocument, type StudioSelection } from './studio/studio-model';

export function courseDocumentChapters(document: StudioDocument, preview?: StudioSelection & { fromScene: number; toScene?: number }, course?: StudioCourse): CourseChapter[] {
  const relocateFocus = preview && tutorialCubeConfig(course ?? 'template').markers?.relocateFocus;
  return document.chapters.filter(chapter => chapter.sections.length).map(chapter => ({
    id: chapter.id, title: chapter.title,
    sections: chapter.sections.map(section => {
      const { demo, id } = section;
      const title = sectionNavigationTitle(section);
      if (section.kind === 'gallery') {
        return { id, title, index: () => <DiagramGallery section={section} /> };
      }
      if (section.kind === 'reading') {
        return { id, title, content: <div className="four-reduction-reading course-copy">
          <h2><T {...demo.title} /></h2>
          <p><T {...demo.intro} /></p>
          <SectionLinks links={section.links} />
        </div> };
      }
      if (section.kind === 'comparison') {
        const overview = chapterOverview({ title: demo.title, before: demo, after: section.after, note: demo.intro });
        return { ...overview, id, title };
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
      const range = chapter.id === preview?.chapterId && id === preview.sectionId ? preview : undefined;
      const start = range?.fromScene ?? 0;
      const playback = start > 0 || range?.toScene !== undefined
        ? previewDemo(section, start, range?.toScene, relocateFocus) : { ...demo, phases: section.scenes };
      if (course === 'fto-beginner') return { id, title, stage: () =>
        <FtoPlayback key={chapter.id + '/' + id} demo={playback} captionMode={section.captionMode} showPhaseMarkers={section.showPhaseMarkers} links={section.links} /> };
      return { id, title, stage: () => <Playback key={id} demo={playback} captionMode={section.captionMode}
        showPhaseMarkers={section.showPhaseMarkers} /> };
    }),
  }));
}
