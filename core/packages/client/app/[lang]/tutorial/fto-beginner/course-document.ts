import { PAGE_META } from '@/lib/page-meta';
import { bilingual as t, sectionFromDemo, type StudioDocument } from '../components/course-template/studio/studio-model';
import { chapterOverviewStates, lessonFocus, phaseFocus } from './chapter-overviews';
import { basics, layerByLayer } from './lesson-data';
import type { Lesson } from './lesson-model';
import { videoChapters } from './video-cases';
import { whiteCenterSteps } from './white-center-method';
import { speedChapter } from './speed';

const overviewTitle = t('概览', 'Overview');
const basicsOverview = chapterOverviewStates(basics);

function lessonSection(chapterId: string, lesson: Lesson) {
  const links = lesson.id === 'layers'
    ? [{ href: '/alg/fto/notation', label: t('查看八个面的转动记号', 'See the notation for all eight faces') }]
    : undefined;

  return sectionFromDemo(lesson.id === chapterId ? 'demo' : lesson.id, {
    title: lesson.title, setup: lesson.setup, sceneRot: lesson.view, intro: t('', ''), focus: {}, ftoFocusStickers: lessonFocus(chapterId, lesson),
    phases: lesson.phases.map(({ title, note, alg, ftoPieceFocus }, index) => ({
      title, note, ftoPieceFocus, ftoFocusStickers: phaseFocus(lesson, index), moves: alg, showAlg: Boolean(alg),
      stageTitle: lesson.phases.length > 1 ? { label: title, showOnCube: false } : undefined,
    })),
  }, { links });
}

export const ftoDocument: StudioDocument = {
  version: 1,
  title: PAGE_META['tutorial/fto-beginner'].title,
  chapters: [
    { id: 'intro', title: t('引言', 'Introduction'), sections: [sectionFromDemo('overview', {
      title: t('第一次复原转面八面体（FTO）', 'Your first Face-Turning Octahedron solve'),
      intro: t(
        '从认识三种块开始，按 Tingman 的六步演示学 Ben 法。每节都从对应的示范状态开始，可以播放或单步跟转。',
        'Identify the three piece types, then work through the six Bencisco stages demonstrated by Tingman. Play or step through each example from its starting state.',
      ), setup: '', focus: {}, phases: [],
    }, { kind: 'cards', navTitle: overviewTitle,
      cards: [
        { id: 'basics', chapterId: 'intro', sectionId: 'basics', title: basics.title, setup: '', focus: {},
          note: t('先认识三种块，再练习单层、宽层和转体记号。', 'Identify the three piece types and practice face, wide, and whole-puzzle turns.') },
        { id: 'white-center', chapterId: 'white-center', title: videoChapters[0].title, setup: videoChapters[1].lessons[0].setup, focus: {},
          note: t('先认白棱和三角块，把中间拼成六边形。', 'Turn the white edges and triangles into a hexagon.') },
        { id: 'white-triples', chapterId: 'white-triples', title: videoChapters[1].title, setup: videoChapters[3].lessons[0].setup, focus: {},
          note: t('配两组白角，借空槽拼侧中心，再补最后一组。', 'Make two triples, use the gap to solve the side centers, then fill it.') },
        { id: 'pair-formation', chapterId: 'pair-formation', title: videoChapters[4].title, setup: videoChapters[5].lessons[0].setup, focus: {},
          note: t('先配顶层三对，再翻齐黄面并归位三角块。', 'Make the last three pairs, orient yellow, and finish the triangles.') },
      ],
    }), sectionFromDemo('basics', {
      ...basicsOverview.before, title: basics.title, intro: basicsOverview.note, phases: [],
    }, { kind: 'comparison', navTitle: basics.title, after: basicsOverview.after }),
    ...basics.lessons.map(lesson => lessonSection(basics.id, lesson))] },
    ...[...videoChapters, layerByLayer].map(chapter => {
      const { before, after, note } = chapterOverviewStates(chapter);
      return {
        id: chapter.id, title: chapter.title,
        sections: [
          sectionFromDemo('overview', { ...before, title: chapter.title, intro: note, phases: [] }, { kind: 'comparison', after }),
          ...(chapter.id === 'white-center'
            ? whiteCenterSteps(chapter)
            : chapter.lessons.map(lesson => lessonSection(chapter.id, lesson))),
        ],
      };
    }),
    speedChapter,
  ],
};
