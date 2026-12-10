'use client';

import { useCallback, useState } from 'react';
import { parseAsString, useQueryStates } from 'nuqs';
import { ArrowRight } from '@app-foundation/icons/lucide';
import AlgPlayer from '@/components/AlgPlayer/AlgPlayer';
import Link from '@/components/AppLink';
import { T } from '@/i18n/tr';
import { renderFtoEifSvg } from '@/lib/fto-eif-image';
import { PAGE_META } from '@/lib/page-meta';
import CourseOverview from '../components/CourseOverview';
import InteractiveTutorial, { CUBE_FRAMING_EDGE, LessonPane, type CourseChapter, type CoursePosition } from '../components/InteractiveTutorial';
import useTeachingFollow from '../components/useTeachingFollow';
import { basics, layerByLayer } from './lesson-data';
import type { Chapter, Lesson } from './lesson-model';
import { videoChapters as chapters } from './video-cases';
import '../components/course-template/course-template.css';

const overviewTitle = { zh: '概览', en: 'Overview' };
const referencesTitle = { zh: '参考资料', en: 'Sources' };
const stageReadingPauseMs = 2200;
const tingmanVideo = 'https://www.youtube.com/watch?v=6GIyEJP5FO8';

function Demo({ lesson }: { lesson: Lesson }) {
  const [position, setPosition] = useState(0);
  const [ready, setReady] = useState(false);
  let total = 0;
  const starts = lesson.phases.map(({ alg }) => {
    const start = total;
    total += alg ? alg.split(' ').length : 0;
    return start;
  });
  const active = lesson.phases[starts.findLastIndex(start => start <= position)];
  const { paneProps, playbackProps } = useTeachingFollow(position, lesson.id);
  return <LessonPane layout="B" captionProps={{ ...paneProps, className: 'four-reduction-caption' }} cube={
    <div className="course-cube" data-course-cube data-ready={ready} data-drag-enabled={ready} {...playbackProps}>
      <AlgPlayer puzzle="fto" set="" setup={lesson.setup} startSolved={!lesson.setup} fillPane
        sceneRot={lesson.view} controlMode={total ? 'full' : 'none'}
        maxFramingEdge={CUBE_FRAMING_EDGE} alg={lesson.phases.map(({ alg }) => alg).join(' ')}
        stepMarkers={starts.slice(1)} pauseAfterSteps={starts} pauseAtStart sectionPauseMs={stageReadingPauseMs}
        moveDurationMs={550} onReady={() => setReady(true)} onStepChange={setPosition} />
    </div>
  }>
    <div className="course-copy four-reduction-phases" data-current-step="true"
      data-course-narration aria-live="polite" aria-atomic="true">
      <h2><T {...active.title} /></h2>
      <p><T {...active.note} /></p>
      {active.alg && <p className="four-reduction-note"><code dir="ltr">{active.alg}</code></p>}
      {lesson.sourceSeconds !== undefined && <p>
        <a href={tingmanVideo + '&t=' + lesson.sourceSeconds + 's'} target="_blank" rel="noreferrer">
          <T zh="查看原片" en="Watch this part of the video" /> · {Math.floor(lesson.sourceSeconds / 60)}:{String(lesson.sourceSeconds % 60).padStart(2, '0')}
        </a>
      </p>}
      {lesson.id === 'layers' && <p><Link href="/alg/fto/notation">
        <T zh="查看八个面的转动记号" en="See the notation for all eight faces" />
      </Link></p>}
    </div>
  </LessonPane>;
}

function Diagram({ setup }: { setup: string }) {
  return <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: renderFtoEifSvg(setup) }} />;
}

const readingClass = 'four-reduction-reading course-copy';
const sourceLinks = [
  ['Tingman', 'How to Solve the FTO (Full Beginner Tutorial)', tingmanVideo],
  ['Larch-Cube', '转面八面体 FTO 竞速教程', 'https://www.bilibili.com/video/BV1vuTj6dExh/'],
  ['Cubelelo', 'A Beginner’s Guide to Solving the FTO', 'https://www.cubelelo.com/blogs/cubing/a-beginners-guide-to-solving-the-fto-face-turning-octahedron'],
  ['OnlineCube', 'How to Solve the FTO?', 'https://onlinecube.com/fto/'],
] as const;

const followAlongTitle = { zh: '摆出第一盘', en: 'Set up the first example' };
const followAlong: Lesson = {
  id: 'follow-along', title: followAlongTitle, setup: '',
  view: chapters[0].lessons[0].view,
  phases: [{ alg: chapters[0].lessons[0].setup, title: followAlongTitle, note: {
    zh: '拿一颗已复原的 FTO，摆成播放器的朝向。按下一步逐转跟做，就会得到「拼白色中心」的第一盘。其他小节会按原片切换示范状态。',
    en: 'Start with a solved FTO and match the player grip. Step through the turns to set up the first white-center example. Other sections change boards where the video does.',
  } }],
};

const courseChapters: readonly CourseChapter[] = [
  { id: 'intro', title: overviewTitle, sections: [{
    id: 'overview', title: overviewTitle,
    index: select => <CourseOverview
      heading={{ zh: '第一次复原转面八面体（FTO）', en: 'Your first Face-Turning Octahedron solve' }}
      introduction={{
        zh: '从认识三种块开始，按 Tingman 视频的六步学 Ben 法。每节摆好当节的示范状态，可以播放或单步跟转。点小节里的时间可回看原片。',
        en: 'Identify the three piece types, then work through the six Bencisco stages from the Tingman video. Play or step through each example and use its timestamp to find the explanation in the original video.',
      }}
      items={[
        { id: 'white-center', title: chapters[0].title, diagram: <Diagram setup={chapters[1].lessons[0].setup} />,
          note: { zh: '先认白棱和小三角，把中间拼成六边形。', en: 'Turn the white edges and triangles into a hexagon.' } },
        { id: 'white-triples', title: chapters[1].title, diagram: <Diagram setup={chapters[3].lessons[0].setup} />,
          note: { zh: '配两组白角，借空槽拼侧中心，再补最后一组。', en: 'Make two triples, use the gap to solve the side centers, then fill it.' } },
        { id: 'pair-formation', title: chapters[4].title, diagram: <Diagram setup={chapters[5].lessons[0].setup} />,
          note: { zh: '先配顶层三对，再翻黄面和归位三角。', en: 'Make the last three pairs, orient yellow, and finish the triangles.' } },
      ]}
      select={select}
      actions={<button type="button" className="four-reduction-button btn-primary" onClick={() => select('basics')}>
        <T zh="从拿法与记号开始" en="Start with grip and moves" /><ArrowRight size={16} aria-hidden="true" />
      </button>} />,
  }] },
  ...[{ ...basics, lessons: [...basics.lessons, followAlong] }, ...chapters, layerByLayer].map(({ id, title, lessons }: Chapter): CourseChapter => ({
    id, title,
    sections: lessons.map(lesson => {
      const sectionId = lesson.id === id ? 'demo' : lesson.id;
      return { id: sectionId, title: lesson.title, stage: () => <Demo key={lesson.id} lesson={lesson} /> };
    }),
  })),
  { id: 'references', title: referencesTitle, sections: [{
    id: 'sources', title: referencesTitle,
    content: <div className={readingClass}>
      <h2><T {...referencesTitle} /></h2>
      <p><T zh="Ben 法主线按 Tingman 的视频编排，用本站 EIF 记号播放。也可对照 Larch-Cube 的中文教程和 Cubelelo 的梯形、三元组图解。另学层先法参考 OnlineCube。"
        en="The Bencisco sequence and two-look finish follow Tingman. Larch-Cube’s Chinese chapters and Cubelelo’s illustrated trapezoids and triples provide another view. The OnlineCube layer-by-layer examples use the same notation as this course." /></p>
      <ul>{sourceLinks.map(([author, title, url]) => <li key={url}>
        <a href={url} target="_blank" rel="noreferrer">{author} · {title}</a>
      </li>)}</ul>
      <p><Link href="/alg/fto"><T zh="在公式库查更多顶层案例" en="Find more last-layer cases in the alg library" /></Link></p>
    </div>,
  }] },
];

export default function Page() {
  const [{ step, section }, setLocation] = useQueryStates({ step: parseAsString, section: parseAsString });
  const chapterIndex = Math.max(0, courseChapters.findIndex(chapter => chapter.id === step));
  const sections = courseChapters[chapterIndex].sections;
  const location = { chapterIndex, sectionId: sections.find(item => item.id === section)?.id ?? sections[0].id };
  const navigate = useCallback(({ chapterIndex, sectionId }: CoursePosition, chapterChanged: boolean) => {
    const chapter = courseChapters[chapterIndex];
    void setLocation({
      step: chapterIndex === 0 ? null : chapter.id,
      section: sectionId === chapter.sections[0].id ? null : sectionId,
    }, { history: chapterChanged ? 'push' : 'replace' });
  }, [setLocation]);

  return <InteractiveTutorial title={PAGE_META['tutorial/fto-beginner'].title}
    puzzle="fto" chapters={courseChapters} location={location} onNavigate={navigate}
    catalogHref="/tutorial?puzzle=fto" practiceEnabled={false} compactLandscapeHeader />;
}
