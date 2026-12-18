import type { ReactNode } from 'react';
import ReadingFit from '../ReadingFit';
import { SectionDialogs, SectionDialogLinks, type DialogEntry } from './SectionDialogs';
import IndependentPlayback from './IndependentPlayback';
import CourseExtras from './CourseExtras';
import { T } from '@/i18n/tr';
import PuzzlePlayback from './PuzzlePlayback';
import SectionLinks from './SectionLinks';
import { tutorialCubeConfig } from './tutorial-cube-config';
import type { CourseChapter } from '../InteractiveTutorial';
import { chapterOverview, CourseOverview, DiagramGallery, Observation, Playback } from './CourseSections';
import { dialogParent, previewDemo, type StudioSection, sectionNavigationTitle, type StudioCourse, type StudioDocument, type StudioSelection } from './studio/studio-model';

type Select = (chapterId: string, sectionId?: string) => void;
type Screen = { id: string; title: StudioSection['demo']['title'] } & (
  { content: ReactNode } | { index: (select: Select) => ReactNode } | { stage: (select: Select) => ReactNode }
);

function renderDialog(screen: Screen, select: Select) {
  if ('stage' in screen) return screen.stage(select);
  return <section className="course-reading" data-course-reading data-tutorial-layout="E">
    {'index' in screen ? screen.index(select) : <ReadingFit>{screen.content}</ReadingFit>}
  </section>;
}

export function courseDocumentChapters(document: StudioDocument, preview?: StudioSelection & { fromScene: number; toScene?: number }, course?: StudioCourse): CourseChapter[] {
  const relocateFocus = preview && tutorialCubeConfig(course ?? 'template').markers?.relocateFocus;
  return document.chapters.filter(chapter => chapter.sections.length).map(chapter => {
    function build(section: StudioSection, hasDialogs = false): Screen {
      const { demo, id } = section;
      const title = sectionNavigationTitle(section);
      const extra = section.customContent?.length ? <CourseExtras section={section} step={0} /> : null;
      if (section.kind === 'gallery') {
        return { id, title, index: () => <DiagramGallery section={section} /> };
      }
      if (section.kind === 'reading') {
        return { id, title, content: <div className="four-reduction-reading course-copy">
          <h2><T {...demo.title} /></h2>
          <p><T {...demo.intro} /></p>
          <SectionDialogLinks />
          {extra}
          <SectionLinks links={section.links} />
        </div> };
      }
      if (section.kind === 'comparison') {
        const overview = chapterOverview({ title: demo.title, before: demo, after: section.after, note: demo.intro, extra });
        return { ...overview, id, title };
      }
      if (section.kind === 'observation' || (section.kind === 'animation' && !section.scenes.length)) {
        return { id, title, stage: () =>
          <Observation title={demo.title} note={demo.intro} setup={demo.setup} focus={demo.focus} stickerPaint={demo.stickerPaint}>{extra}</Observation> };
      }
      if (section.kind === 'cards') {
        return { id, title, index: (select: (chapterId: string, sectionId?: string) => void) =>
          <CourseOverview heading={demo.title} introduction={demo.intro.zh || demo.intro.en ? demo.intro : undefined}
            actions={hasDialogs ? <><SectionDialogLinks />{extra}</> : extra}
            items={section.cards} select={cardId => {
              const target = section.cards.find(card => card.id === cardId);
              if (target?.chapterId) select(target.chapterId, target.sectionId);
            }} /> };
      }
      const range = chapter.id === preview?.chapterId && id === preview.sectionId ? preview : undefined;
      const start = range?.fromScene ?? 0;
      if (section.independentStages) return { id, title, stage: () =>
        <IndependentPlayback key={chapter.id + '/' + id + '/' + start} section={section} course={course}
          from={start} to={range?.toScene ?? section.scenes.length} /> };
      const playback = start > 0 || range?.toScene !== undefined
        ? previewDemo(section, start, range?.toScene, relocateFocus) : { ...demo, phases: section.scenes };
      if (course === 'fto-beginner') return { id, title, stage: () =>
        <PuzzlePlayback puzzle="fto" section={section} key={chapter.id + '/' + id} demo={playback} captionMode={section.captionMode} showPhaseMarkers={section.showPhaseMarkers} links={section.links} /> };
      return { id, title, stage: () => <Playback key={id} section={section} demo={playback} captionMode={section.captionMode}
        showPhaseMarkers={section.showPhaseMarkers} /> };
    }

    const sections = chapter.sections.filter(section => !dialogParent(section, chapter)).map((section): Screen => {
      const dialogs = chapter.sections.filter(item => dialogParent(item, chapter) === section);
      const screen = build(section, dialogs.length > 0);
      if (!dialogs.length) return screen;
      const wrap = (children: ReactNode, select: Select) => {
        const entries: DialogEntry[] = dialogs.map(item => ({
          id: item.id, title: sectionNavigationTitle(item), animated: item.kind === 'animation' && !!item.scenes.length,
          render: close => renderDialog(build(item), (chapterId, sectionId) => {
            close();
            select(chapterId, sectionId);
          }),
        }));
        return <SectionDialogs key={section.id} entries={entries}
          initial={chapter.id === preview?.chapterId ? preview.sectionId : undefined}>{children}</SectionDialogs>;
      };
      if ('stage' in screen) return { ...screen, stage: select => wrap(screen.stage(select), select) };
      if ('index' in screen) return { ...screen, index: select => wrap(screen.index(select), select) };
      return { id: screen.id, title: screen.title, index: select => wrap(<ReadingFit>{screen.content}</ReadingFit>, select) };
    });
    return { id: chapter.id, title: chapter.title, sections };
  });
}
