import { PAGE_META } from '@/lib/page-meta';
import {
  crossCheckpoint, crossSections, firstThreeWhiteEdges, firstWhiteBar, firstYellowBar, fixCenterOrder, fullCubeFocus,
  oll, pairEdgesSectionId, pairRemainingEdges, pairSameSlice, pll, secondWhiteBar, secondYellowBar, sideFocus, walkthrough, white, yellow,
} from './lesson-data';
import { bilingual as t, sectionFromDemo, type CubeSnapshot, type OverviewCard, type StudioDocument } from '../components/course-template/studio/studio-model';

const centers = t('白黄中心', 'White and yellow centers');
const cross = t('白十字和侧中心', 'Cross and side centers');
const pairing = t('配棱和特殊情况', 'Edge pairing and parity');
const parity = t('四阶特殊情况', '4×4 parity');
const intro = t('引言', 'Introduction');
const heading = t('用 Yau Method 复原四阶', 'Solve a 4×4 with the Yau method');
const whiteYellow = { centers: ['w', 'y'] };
const crossReady = { setup: pairRemainingEdges.setup, focus: { centers: 'all', wings: ['w'] } } satisfies CubeSnapshot;
const paired = { setup: '', focus: { centers: 'all', wings: 'all' } } satisfies CubeSnapshot;
const secondWhite = sectionFromDemo(white[1].id, secondWhiteBar);
const exampleStart = secondWhite.scenes.findIndex(scene => scene.inspection);
const sceneNames = [t('观察底面', 'Observe the bottom'), t('错误示范', 'Wrong turn'), t('保护白条', 'Protect the white bar'), t('合成第二条', 'Join the second bar')];
secondWhite.scenes = secondWhite.scenes.map((scene, index) => ({ ...scene, name: sceneNames[index - exampleStart] }));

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

const overview = (title: ReturnType<typeof t>, note: ReturnType<typeof t>, before: CubeSnapshot, after: CubeSnapshot) =>
  sectionFromDemo('overview', { ...before, title, intro: note, phases: [] }, { kind: 'comparison', after });
const cards: OverviewCard[] = [
  { id: 'centers-card', chapterId: 'centers', title: centers, setup: white[0].demo.setup, focus: whiteYellow,
    note: t('先拼一对白黄相对中心。', 'Build the two opposite centers.') },
  { id: 'cross-card', chapterId: 'cross', title: cross, setup: crossCheckpoint + ' z', focus: sideFocus,
    note: t('先做三条白棱，再拼侧中心并补完十字。', 'Build three white edges, solve the side centers, then finish the cross.') },
  { id: 'pairing-card', chapterId: 'pairing', title: pairing, setup: crossReady.setup, focus: fullCubeFocus,
    note: t('配完十二条棱。按三阶复原时遇到特殊情况，就用对应公式处理。', 'Pair all twelve edges. If parity appears while solving as a 3×3, use the matching algorithm.') },
];

export const fourDocument: StudioDocument = {
  version: 1,
  title: PAGE_META['tutorial/4x4-beginner'].title,
  chapters: [
    { id: 'intro', title: intro, sections: [sectionFromDemo('overview', { title: heading, intro: t('', ''), setup: '', focus: whiteYellow, phases: [] }, { kind: 'cards', cards, navTitle: intro })] },
    { id: 'centers', title: centers, sections: [
      overview(centers, t('各拼两条白条和黄条，分别合成白色中心和它对面的黄色中心。', 'Make two bars of each color, then join them to build the white and yellow centers on opposite faces.'), { setup: firstWhiteBar.setup, focus: whiteYellow }, { setup: 'x2', focus: whiteYellow }),
      sectionFromDemo(white[0].id, firstWhiteBar), secondWhite,
      sectionFromDemo(white[2].id, white[2].demo), sectionFromDemo('yellow-bar', firstYellowBar),
      sectionFromDemo(yellow[0].id, secondYellowBar), sectionFromDemo(yellow[1].id, yellow[1].demo),
    ] },
    { id: 'cross', title: cross, sections: [
      overview(cross, cards[1].note, { setup: firstThreeWhiteEdges.setup + ' z', focus: whiteYellow }, { ...crossReady, setup: crossReady.setup + ' x2' }),
      ...crossSections.map(({ id, demo }) => sectionFromDemo(id, demo)),
    ] },
    { id: 'pairing', title: t('配其余棱', 'Pair the remaining edges'), sections: [
      overview(t('配其余棱', 'Pair the remaining edges'), pairRemainingEdges.intro, crossReady, paired),
      pairEdges, sectionFromDemo('same-slice-pair', pairSameSlice),
    ] },
    { id: 'finish', title: parity, sections: [
      overview(parity, t('中心和棱都配好后，四阶已降阶成三阶。把每组中心和每对翼棱各当成一块，按你熟悉的三阶方法复原。',
        'With the centers built and the edges paired, the 4×4 is reduced to a 3×3. Treat each center and each edge pair as one piece and solve as usual.'),
      { setup: oll[0].demo.setup, focus: fullCubeFocus }, { setup: '', focus: fullCubeFocus }),
      sectionFromDemo('fix-centers', fixCenterOrder),
      ...[...oll, ...pll].map(({ id, demo }) => sectionFromDemo(id, demo, { captionMode: 'steps' })),
    ] },
    { id: 'walkthrough', title: walkthrough.title, sections: [sectionFromDemo('walkthrough', walkthrough, { showPhaseMarkers: true })] },
  ],
};
