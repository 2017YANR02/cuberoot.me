import { PAGE_META } from '@/lib/page-meta';
import { fullCubeFocus, white } from '../4x4-beginner/lesson-data';
import { centers, intro, oppositeCenters, overview, parityChapter, whiteYellow } from '../4x4-beginner/shared-chapters';
import { bilingual as t, sectionFromDemo, type OverviewCard, type StudioDocument } from '../components/course-template/studio/studio-model';
import { firstEight, lastFour, reductionFinish, reductionSideCenters, reductionWalkthrough } from './lesson-data';

const pairing = t('八四法配棱', '8–4 edge pairing');
const solve = t('降阶与特殊情况', '3×3 finish and parity');
const heading = t('用八四法复原四阶', 'Solve a 4×4 with the 8–4 method');
const cards: OverviewCard[] = [
  { id: 'centers-card', chapterId: 'centers', title: centers, setup: white[0].demo.setup, focus: whiteYellow,
    note: t('先拼白色中心和它对面的黄色中心', 'Build the white center and the yellow center opposite it') },
  { id: 'side-centers-card', chapterId: 'side-centers', title: reductionSideCenters.title, setup: reductionSideCenters.setup,
    focus: reductionSideCenters.focus, note: t('继续拼完其余四个中心', 'Complete the other four centers') },
  { id: 'pairing-card', chapterId: 'pairing', title: pairing, setup: lastFour.setup, focus: firstEight.focus,
    note: t('先存八条已配棱，再在中间一圈处理最后四条', 'Store eight pairs, then finish the four edges in the middle ring') },
];

export const reductionDocument: StudioDocument = {
  version: 1,
  title: PAGE_META['tutorial/4x4-84'].title,
  chapters: [
    { id: 'intro', title: intro, sections: [sectionFromDemo('overview',
      { title: heading, intro: t('', ''), setup: '', focus: whiteYellow, phases: [] }, { kind: 'cards', cards, navTitle: intro })] },
    oppositeCenters,
    { id: 'side-centers', title: reductionSideCenters.title, sections: [
      overview(reductionSideCenters.title, reductionSideCenters.intro, reductionSideCenters,
        { setup: firstEight.setup, focus: reductionSideCenters.focus }),
      sectionFromDemo('complete-centers', reductionSideCenters, { showPhaseMarkers: true }),
    ] },
    { id: 'pairing', title: pairing, sections: [
      overview(pairing, cards[2].note, firstEight, { setup: reductionFinish.setup, focus: firstEight.focus }),
      sectionFromDemo('first-eight', firstEight, { showPhaseMarkers: true }),
      sectionFromDemo('last-four', lastFour, { showPhaseMarkers: true }),
    ] },
    { ...parityChapter, title: solve, sections: [
      overview(solve, reductionFinish.intro, { setup: reductionFinish.setup, focus: fullCubeFocus }, { setup: '', focus: fullCubeFocus }),
      sectionFromDemo('solve-as-3x3', reductionFinish, { showPhaseMarkers: true }),
      ...parityChapter.sections.slice(1),
    ] },
    { id: 'walkthrough', title: t('完整示范', 'Full walkthrough'), sections: [
      sectionFromDemo('walkthrough', reductionWalkthrough, { showPhaseMarkers: true }),
    ] },
  ],
};
