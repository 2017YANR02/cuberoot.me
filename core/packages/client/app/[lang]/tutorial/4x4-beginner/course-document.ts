import { PAGE_META } from '@/lib/page-meta';
import {
  crossCheckpoint, crossSections, firstThreeWhiteEdges, fullCubeFocus,
  pairEdgesSectionId, pairRemainingEdges, pairSameSlice, sideFocus, walkthrough, white,
} from './lesson-data';
import { bilingual as t, sectionFromDemo, type CubeSnapshot, type OverviewCard, type StudioDocument } from '../components/course-template/studio/studio-model';
import { after323, pairing323, yauWalkthrough } from './pairing-323';
import { centers, intro, oppositeCenters, overview, parityChapter, whiteYellow } from './shared-chapters';

const cross = t('白十字和侧中心', 'Cross and side centers');
const pairing = pairing323.title;
const heading = t('用 Yau Method 复原四阶', 'Solve a 4×4 with the Yau method');
const crossReady = { setup: pairRemainingEdges.setup, focus: { centers: 'all', wings: ['w'] } } satisfies CubeSnapshot;
const paired = { setup: after323, focus: { centers: 'all', wings: 'all' } } satisfies CubeSnapshot;
const pairEdges = sectionFromDemo(pairEdgesSectionId, pairRemainingEdges);
// Retain the scene IDs used by existing editor exports when adding replay scenes.
const pairEdgesReplayIds = ['replay-start', 'replay-pair', 'replay-lift'];
pairEdges.scenes = pairEdges.scenes.map((scene, index) => {
  if (index < 6) return scene;
  if (index === 6) return { ...scene, id: `${pairEdgesSectionId}-replacement-opening` };
  const replayId = pairEdgesReplayIds[index - 10];
  const sceneNumber = index < 10 ? index : index - pairEdgesReplayIds.length;
  return { ...scene, id: `${pairEdgesSectionId}-${replayId ?? `scene-${sceneNumber}`}` };
});

const cards: OverviewCard[] = [
  { id: 'centers-card', chapterId: 'centers', title: centers, setup: white[0].demo.setup, focus: whiteYellow,
    note: t('先拼一对白黄相对中心。', 'Build the two opposite centers.') },
  { id: 'cross-card', chapterId: 'cross', title: cross, setup: crossCheckpoint + ' z', focus: sideFocus,
    note: t('先做三条白棱，再拼侧中心并补完十字。', 'Build three white edges, solve the side centers, then finish the cross.') },
  { id: 'pairing-card', chapterId: 'pairing', title: pairing, setup: pairing323.setup, focus: fullCubeFocus,
    note: pairing323.intro },
];

export const fourDocument: StudioDocument = {
  version: 1,
  title: PAGE_META['tutorial/4x4-beginner'].title,
  chapters: [
    { id: 'intro', title: intro, sections: [sectionFromDemo('overview', { title: heading, intro: t('', ''), setup: '', focus: whiteYellow, phases: [] }, { kind: 'cards', cards, navTitle: intro })] },
    oppositeCenters,
    { id: 'cross', title: cross, sections: [
      overview(cross, cards[1].note, { setup: firstThreeWhiteEdges.setup + ' z', focus: whiteYellow }, { ...crossReady, setup: crossReady.setup + ' x2' }),
      ...crossSections.map(({ id, demo }) => sectionFromDemo(id, demo)),
    ] },
    { id: 'pairing', title: pairing, sections: [
      overview(pairing, pairing323.intro, { setup: pairing323.setup, focus: pairing323.focus }, paired),
      sectionFromDemo('pair-323', pairing323, { showPhaseMarkers: true }),
      { ...pairEdges, navTitle: t('配棱-异层（补充）', 'Different layers (reference)') },
      sectionFromDemo('same-slice-pair', pairSameSlice, { navTitle: t('配棱-同层（补充）', 'Same layer (reference)') }),
    ] },
    parityChapter,
    { id: 'walkthrough', title: walkthrough.title, sections: [
      sectionFromDemo('walkthrough-323', yauWalkthrough, { showPhaseMarkers: true }),
      sectionFromDemo('walkthrough', {
        ...walkthrough,
        title: t('补充示范：逐对配棱', 'Reference solve: pairing one edge at a time'),
        intro: t('用原来的完整例子复习逐对配棱。Yau 主线的后八棱使用 3–2–3。',
          'Review individual pairing in the original full solve. The main Yau walkthrough uses 3–2–3.'),
      }, { showPhaseMarkers: true }),
    ] },
  ],
};
