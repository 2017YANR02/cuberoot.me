'use client';

import { PAGE_META } from '@/lib/page-meta';
import InteractiveTutorial, { type CourseChapter } from '../../components/InteractiveTutorial';
import { chapterOverview, CourseOverview, Observation, Playback } from '../CourseSections';
import { firstThreeWhiteEdges, firstWhiteBar, ORIENTATION, pairSameSlice, white, type Demo, type PieceFocus } from '../lesson-data';
import { useLessonLocation } from '../useLessonLocation';
import '../reduction-course.css';

const introTitle = { zh: '引言', en: 'Introduction' };
const demoTitle = { zh: '动作演示', en: 'Move demonstration' };
const shortTitle = { zh: '短公式', en: 'Short sequence' };
const narrationTitle = { zh: '纯文字演示', en: 'Animation with text narration' };
const narratedAlgTitle = { zh: '演示中显示公式', en: 'Show an algorithm during a demonstration' };
const phaseMarkersTitle = { zh: '阶段进度标记', en: 'Stage markers' };
const stageTitleSample = { zh: '画布阶段标题', en: 'Title on the cube canvas' };
const longTitle = { zh: '带括号的长公式', en: 'Long sequence with groups' };
const observationTitle = { zh: '静态观察', en: 'Static observation' };
const caption = { zh: '这里放当前阶段的一句简短说明', en: 'A short placeholder caption for the current stage.' };

const samples = [
  { id: 'short', title: shortTitle, setup: white[0].demo.setup, focus: white[0].demo.focus,
    note: { zh: '观察白条怎样拼成。', en: 'Watch how the white bars come together.' } },
  { id: 'long', title: longTitle, setup: "2R U2 F Rw'", note: {
    zh: '这里预留较长的说明，用于检查文字换行后的图文比例',
    en: 'A longer placeholder checks how wrapping changes the balance between the image and text.',
  }, focus: { wings: ['w'], centers: ['w'] } },
  { id: 'observation', title: observationTitle, setup: "U Rw2 F'", note: {
    zh: '一张示意图与简短说明', en: 'One diagram with a short caption.',
  }, focus: { centers: ['y'], wings: ['y'] } },
] satisfies readonly { id: string; title: Demo['title']; setup: string; focus: PieceFocus; note: Demo['intro'] }[];

const shortDemo: Demo = {
  title: shortTitle,
  intro: { zh: '先后拼出两条白条。', en: 'Make two white bars, one at a time.' },
  setup: samples[0].setup,
  focus: samples[0].focus,
  phases: [
    { ...white[0].demo.phases[0], focus: white[0].demo.focus, showAlg: true,
      note: { zh: '左边两层一起转。', en: 'Turn both left layers together.' },
      beforeTurnCallouts: [
        { message: { zh: '第一块白色中心块', en: 'The first white center piece' }, targetStickers: ['D9'] },
        { message: { zh: '第二块白色中心块', en: 'The second white center piece' }, targetStickers: ['D5'] },
      ] },
    { ...white[1].demo.phases[0], focus: white[1].demo.focus, showAlg: true,
      note: { zh: '转上面两层，拼第二条白条。', en: 'Turn both top layers to make the second bar.' },
      callout: { message: { zh: '第一条白条拼好了', en: 'The first white bar is ready' },
        targetStickers: ['D9', 'D5'], afterTurn: true } },
  ],
};

const narrationHeading = { zh: '标题', en: 'Title' };
const narrationDemo: Demo = {
  ...firstWhiteBar,
  title: narrationHeading,
  phases: firstWhiteBar.phases.map(phase => ({
    ...phase,
    title: narrationHeading,
    note: { zh: '正文', en: 'Body' },
  })),
};

const phaseMarkersDemo: Demo = {
  setup: white[0].demo.setup,
  title: phaseMarkersTitle,
  intro: { zh: '先拼两条白条，再合成白色中心。', en: 'Build two white bars, then join them into the white center.' },
  focus: { centers: ['w'] },
  phases: white.flatMap(({ demo }) => demo.phases),
};

const longDemo: Demo = {
  title: longTitle,
  intro: {
    zh: '这里放一段较长的小节说明。窄屏时可以看到标题、正文和公式各自如何换行。',
    en: 'This deliberately longer introduction lets you see how the heading, reading area, and sequence wrap independently on smaller screens.',
  },
  setup: samples[1].setup,
  focus: samples[1].focus,
  phases: [
    { title: { zh: '阶段一的标题占位', en: 'Placeholder heading for the first stage' }, moves: ["2R U2 F' Rw", "U' 2R2 U F2", "Rw' U2 R F'"], note: {
      zh: '这里是两句占位说明。第二句用来检查说明变长以后，公式和图示之间的间距。',
      en: 'The first placeholder sentence sits below the sequence. This second sentence checks how the reading area handles an explanation that wraps over several lines.',
    } },
    { title: { zh: '阶段二', en: 'Second stage' }, moves: "Rw U2 Rw' U 2R F' U2", note: caption },
    { title: { zh: '阶段三', en: 'Third stage' }, moves: "F2 U' Rw2 B2 U2 2R'", note: caption },
  ],
  result: { zh: '末尾说明占位', en: 'Placeholder for the final note.' },
};

const chapters: readonly CourseChapter[] = [
  { id: 'overview', title: introTitle, sections: [{
    id: 'overview', title: introTitle,
    index: select => <CourseOverview
      heading={{ zh: '章节标题占位', en: 'Sample chapter heading' }}
      introduction={{
        zh: '这里放一两句概览文字。下方三张图示使用相同尺寸，可以检查不同长度说明的排列。',
        en: 'A short introduction sits above three equally sized diagrams. Each entry shows a different length of supporting text.',
      }}
      items={samples} select={id => select('demo', id)} />,
  }] },
  { id: 'demo', title: demoTitle, sections: [
    chapterOverview({
      title: demoTitle,
      before: shortDemo,
      after: white[2].demo,
      note: { zh: '概览正文，用一句话说明从起始状态到本章目标。', en: 'Overview text that explains the chapter goal in one sentence.' },
    }),
    { id: 'short', title: shortTitle, stage: () => <Playback key="short" demo={shortDemo} captionMode="narration" /> },
    { id: 'long', title: longTitle, stage: () => <Playback key="long" demo={longDemo} /> },
    { id: 'observation', title: observationTitle, stage: () =>
      <Observation title={observationTitle} setup={samples[2].setup} focus={samples[2].focus}
        note={{ zh: '这里放一条观察提示', en: 'One short observation prompt goes here.' }} /> },
    { id: 'examples', title: narrationTitle, stage: () => <Playback demo={narrationDemo} captionMode="narration" /> },
    { id: 'narrated-alg', title: narratedAlgTitle, stage: () => <Playback demo={narratedAlgDemo} captionMode="narration" /> },
    { id: 'stage-markers', title: phaseMarkersTitle,
      stage: () => <Playback demo={phaseMarkersDemo} captionMode="narration" showPhaseMarkers /> },
    { id: 'stage-title', title: stageTitleSample,
      stage: () => <Playback demo={firstThreeWhiteEdges} captionMode="narration" /> },
  ] },
];

const narratedAlgDemo: Demo = {
  ...pairSameSlice,
  setup: pairSameSlice.setup + ' y',
  sceneRot: { x: Math.PI / 12, y: Math.PI / 9, z: 0 },
  phases: [
    { title: { zh: '随转体切换视角', en: 'Change view during a cube rotation' }, moves: "y'",
      sceneRotAfterTurn: pairSameSlice.sceneRot,
      note: { zh: '镜头随转体一起换到右前视角。', en: 'The view shifts toward front right during the cube rotation.' } },
    ...pairSameSlice.phases.slice(0, 3).map(phase => ({
      ...phase,
      inspection: undefined,
      title: narrationHeading,
      note: { zh: '正文', en: 'Body' },
    })),
  ],
};

export default function TemplatePreview() {
  const { location, navigate } = useLessonLocation(chapters, 1);

  return <InteractiveTutorial title={PAGE_META['tutorial/4x4-beginner/template'].title} puzzle="4x4"
    orientation={ORIENTATION} chapters={chapters} location={location} onNavigate={navigate}
    catalogHref="/tutorial?puzzle=4x4" practiceEnabled={false} compactLandscapeHeader />;
}
