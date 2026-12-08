'use client';

import { PAGE_META } from '@/lib/page-meta';
import InteractiveTutorial, { type CourseChapter } from '../components/InteractiveTutorial';
import { chapterOverview, CourseOverview, Playback } from './CourseSections';
import {
  crossCheckpoint, crossSections, firstThreeWhiteEdges, firstWhiteBar, firstYellowBar, fixCenterOrder, fullCubeFocus,
  oll, ORIENTATION, pairEdgesSectionId, pairRemainingEdges, pairSameSlice,
  pll, secondWhiteBar, sideFocus, walkthrough, white, yellow, type Demo,
} from './lesson-data';
import { useLessonLocation } from './useLessonLocation';
import './reduction-course.css';

const introTitle = { zh: '引言', en: 'Introduction' };
const pairingTitle = { zh: '配其余棱', en: 'Pair the remaining edges' };
const parityTitle = { zh: '四阶特殊情况', en: '4×4 parity' };
const whiteCrossReady = { setup: pairRemainingEdges.setup, focus: { centers: 'all', wings: ['w'] } } satisfies Pick<Demo, 'setup' | 'focus'>;
const overview = [
  { id: 'centers', title: { zh: '白黄中心', en: 'White and yellow centers' }, setup: white[0].demo.setup,
    focus: { centers: ['w', 'y'] },
    note: { zh: '先拼一对白黄相对中心。', en: 'Build the two opposite centers.' } },
  { id: 'cross', title: { zh: '白十字和侧中心', en: 'Cross and side centers' }, setup: crossCheckpoint + ' z',
    focus: sideFocus,
    note: { zh: '先做三条白棱，再拼侧中心并补完十字。', en: 'Build three white edges, solve the side centers, then finish the cross.' } },
  { id: 'pairing', title: { zh: '配棱和特殊情况', en: 'Edge pairing and parity' }, setup: whiteCrossReady.setup,
    focus: fullCubeFocus,
    note: { zh: '配完十二条棱。按三阶复原时遇到特殊情况，就用对应公式处理。', en: 'Pair all twelve edges. If parity appears while solving as a 3×3, use the matching algorithm.' } },
];

function demoSections(lessons: readonly { id: string; demo: Demo }[], captionMode: 'steps' | 'narration' = 'steps'): CourseChapter['sections'] {
  return lessons.map(({ id, demo }) => ({
    id, title: demo.title, stage: () => <Playback key={id} demo={demo} captionMode={captionMode} />,
  }));
}

const chapters: readonly CourseChapter[] = [
  { id: 'intro', title: introTitle, sections: [{
    id: 'overview', title: introTitle,
    index: select => <CourseOverview
      heading={{ zh: '用 Yau Method 复原四阶', en: 'Solve a 4×4 with the Yau method' }}
      items={overview} select={select} />,
  }] },
  { id: 'centers', title: overview[0].title, sections: [
    chapterOverview({
      title: overview[0].title,
      before: { setup: firstWhiteBar.setup, focus: { centers: ['w', 'y'] } },
      after: { setup: 'x2', focus: { centers: ['w', 'y'] } },
      note: { zh: '各拼两条白条和黄条，分别合成白色中心和它对面的黄色中心。', en: 'Make two bars of each color, then join them to build the white and yellow centers on opposite faces.' },
    }),
    { id: white[0].id, title: firstWhiteBar.title, stage: () => <Playback demo={firstWhiteBar} captionMode="narration" /> },
    ...demoSections([{ id: white[1].id, demo: secondWhiteBar }, white[2], { id: 'yellow-bar', demo: firstYellowBar }, ...yellow], 'narration'),
  ] },
  { id: 'cross', title: overview[1].title, sections: [
    chapterOverview({
      title: overview[1].title,
      before: { setup: firstThreeWhiteEdges.setup + ' z', focus: { centers: ['w', 'y'] } },
      after: { ...whiteCrossReady, setup: whiteCrossReady.setup + ' x2' },
      note: overview[1].note,
    }),
    ...demoSections(crossSections, 'narration'),
  ] },
  { id: 'pairing', title: pairingTitle,
    sections: [
      chapterOverview({
        title: pairingTitle,
        before: whiteCrossReady,
        after: { setup: '', focus: { centers: 'all', wings: 'all' } },
        note: pairRemainingEdges.intro,
      }),
      ...demoSections([
        { id: pairEdgesSectionId, demo: pairRemainingEdges },
        { id: 'same-slice-pair', demo: pairSameSlice },
      ], 'narration'),
    ] },
  { id: 'finish', title: parityTitle, sections: [
    chapterOverview({
      title: parityTitle,
      before: { setup: oll[0].demo.setup, focus: fullCubeFocus },
      after: { setup: '', focus: fullCubeFocus },
      note: {
        zh: '中心和棱都配好后，四阶已降阶成三阶。把每组中心和每对翼棱各当成一块，按你熟悉的三阶方法复原。',
        en: 'With the centers built and the edges paired, the 4×4 is reduced to a 3×3. Treat each center and each edge pair as one piece and solve as usual.',
      },
    }),
    ...demoSections([{ id: 'fix-centers', demo: fixCenterOrder }], 'narration'),
    ...demoSections([...oll, ...pll]),
  ] },
  { id: 'walkthrough', title: walkthrough.title, sections: [
    { id: 'walkthrough', title: walkthrough.title,
      stage: () => <Playback demo={walkthrough} captionMode="narration" showPhaseMarkers /> },
  ] },
];

export default function Page() {
  const { location, navigate } = useLessonLocation(chapters);

  return <InteractiveTutorial title={PAGE_META['tutorial/4x4-beginner'].title} puzzle="4x4"
    orientation={ORIENTATION} chapters={chapters} location={location} onNavigate={navigate}
    catalogHref="/tutorial?puzzle=4x4" practiceEnabled={false} compactLandscapeHeader />;
}
