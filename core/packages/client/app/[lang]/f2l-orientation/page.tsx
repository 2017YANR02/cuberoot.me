'use client';

import { Suspense } from 'react';
import { PAGE_META } from '@/lib/page-meta';
import InteractiveTutorial, { type CourseChapter } from '../tutorial/components/InteractiveTutorial';
import { CourseCubeProvider, Playback } from '../tutorial/components/course-template/CourseSections';
import { useLessonLocation } from '../tutorial/components/course-template/useLessonLocation';
import '../tutorial/components/canvas-texture.css';
import Guided from './Guided';
import Practice from './Practice';
import { cube, insertion, lessons, t } from './lessons';

function demo(id: keyof typeof lessons, zh: string, en: string) {
  return { id, title: t(zh, en), stage: () => <Playback demo={lessons[id]} captionMode={id === 'solve' ? 'steps' : 'narration'} /> };
}

const chapters: CourseChapter[] = [
  {
    id: 'edge', title: t('认识棱', 'Find an edge'), sections: [
      demo('follow', '跟着红绿棱走', 'Follow the edge'),
      { id: 'find', title: t('点一点，找两格', 'Find both stickers'), stage: () => <Guided activity="find" /> },
    ],
  },
  {
    id: 'f2l', title: t('F2L 棱', 'F2L edges'), sections: [
      demo('home', '认识四条 F2L 棱', 'Meet the four edges'),
      demo('top', '顶层看 U 格', 'Top layer'),
      { id: 'opposite', title: t('试一试，橙绿棱', 'Try orange-green'), stage: () => <Guided activity="opposite" /> },
      demo('middle', '中层看 F 格或 B 格', 'Middle layer'),
      { id: 'neighbor', title: t('试一试，右前槽', 'Try front right'), stage: () => <Guided activity="neighbor" /> },
    ],
  },
  {
    id: 'yellow', title: t('黄棱', 'Yellow edges'), sections: [
      demo('yellow', '只找黄色', 'Look for yellow'),
      { id: 'yellow-check', title: t('试一试，黄红棱', 'Try yellow-red'), stage: () => <Guided activity="yellow" /> },
    ],
  },
  {
    id: 'turns', title: t('转体', 'Rotations'), sections: [
      demo('spin', '顶层 F2L 棱', 'F2L edge on top'),
      demo('slots', '中层 F2L 棱', 'F2L edge in the middle'),
      demo('spinYellow', '转体和黄棱', 'Rotating yellow edges'),
      demo('flip', '转面和色向', 'Face turns'),
    ],
  },
  {
    id: 'apply', title: t('实战', 'Apply it'), sections: [
      demo('solve', '实战中怎么用', 'Solve a pair'),
      insertion,
    ],
  },
  {
    id: 'practice', title: t('综合训练', 'Practice'), sections: [
      { id: 'f2l-drill', title: t('判断 F2L 棱', 'F2L edges'), stage: () => <Practice mode="f2l" /> },
      { id: 'yellow-drill', title: t('判断黄棱', 'Yellow edges'), stage: () => <Practice mode="yellow" /> },
      { id: 'rotation', title: t('预判转体', 'Predict rotations'), stage: () => <Practice mode="rotation" /> },
    ],
  },
];

function Course() {
  const { location, navigate } = useLessonLocation(chapters, 0, true);
  return <CourseCubeProvider value={cube}>
    <InteractiveTutorial title={PAGE_META['f2l-orientation'].title} puzzle="3x3" orientation=""
      chapters={chapters} location={location} onNavigate={navigate} catalogHref="/tutorial?puzzle=3x3"
      practiceEnabled={false} compactLandscapeHeader />
  </CourseCubeProvider>;
}

export default function Page() {
  return <Suspense><Course /></Suspense>;
}
