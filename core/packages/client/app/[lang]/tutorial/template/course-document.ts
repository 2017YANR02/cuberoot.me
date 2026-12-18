import { seesaw } from '../3x3-cross/pair-demos';
import { edgePositionGallery } from '../3x3-cross/edge-position-gallery';
import { PAGE_META } from '@/lib/page-meta';
import { HOME_SCENE_ROT } from '@cuberoot/puzzle-render-core/engine/viewControls';
import type { Demo, PieceFocus } from '../components/course-template/lesson';
import { bilingual as t, sectionFromDemo, type StudioDocument } from '../components/course-template/studio/studio-model';

const sampleWhiteStart = "x2 Rw' U2 Uw' Lw";
const sampleWhiteFocus = { at: ['F5', 'U6'] } satisfies PieceFocus;
const sampleWhiteFinish = { setup: 'x2', focus: { centers: ['w'] } } satisfies Pick<Demo, 'setup' | 'focus'>;

const overviewTitle = t('概览与观察', 'Overview and observation');
const comparisonTitle = t('前后状态对照', 'Before and after');
const demoTitle = { zh: '动作演示', en: 'Move demonstration' };
const shortTitle = { zh: '短公式', en: 'Short sequence' };
const narrationTitle = { zh: '纯文字演示', en: 'Animation with text narration' };
const narratedAlgTitle = { zh: '演示中显示公式', en: 'Show an algorithm during a demonstration' };
const stagesTitle = t('多阶段演示', 'Multi-stage demonstration');
const longTitle = { zh: '带括号的长公式', en: 'Long sequence with groups' };
const observationTitle = { zh: '静态观察', en: 'Static observation' };
const caption = { zh: '这里放当前阶段的一句简短说明', en: 'A short placeholder caption for the current stage.' };

const samples = [
  { id: 'narrated-alg', chapterId: 'demo', title: narratedAlgTitle, setup: sampleWhiteStart, focus: sampleWhiteFocus,
    note: { zh: '观察白条怎样拼成。', en: 'Watch how the white bars come together.' } },
  { id: 'long', chapterId: 'demo', title: longTitle, setup: "2R U2 F Rw'", note: {
    zh: '这里预留较长的说明，用于检查文字换行后的图文比例',
    en: 'A longer placeholder checks how wrapping changes the balance between the image and text.',
  }, focus: { wings: ['w'], centers: ['w'] } },
  { id: 'observation', chapterId: 'overview', title: observationTitle, setup: "U Rw2 F'", note: {
    zh: '一张示意图与简短说明', en: 'One diagram with a short caption.',
  }, focus: { centers: ['y'], wings: ['y'] } },
] satisfies readonly { id: string; chapterId: string; title: Demo['title']; setup: string; focus: PieceFocus; note: Demo['intro'] }[];

const shortDemo: Demo = {
  title: shortTitle,
  intro: { zh: '先后拼出两条白条。', en: 'Make two white bars, one at a time.' },
  setup: samples[0].setup,
  focus: samples[0].focus,
  phases: [
    { title: shortTitle, moves: "Lw'", focus: sampleWhiteFocus, showAlg: true,
      note: { zh: '左边两层一起转。', en: 'Turn both left layers together.' },
      beforeTurnCallouts: [
        { message: { zh: '第一块白色中心块', en: 'The first white center piece' }, targetStickers: ['D9'] },
        { message: { zh: '第二块白色中心块', en: 'The second white center piece' }, targetStickers: ['D5'] },
      ] },
    { title: shortTitle, moves: 'Uw', focus: { centers: ['w'] }, showAlg: true,
      note: { zh: '转上面两层，拼第二条白条。', en: 'Turn both top layers to make the second bar.' },
      callout: { message: { zh: '第一条白条拼好了', en: 'The first white bar is ready' },
        targetStickers: ['D9', 'D5'], afterTurn: true } },
  ],
};

const narrationHeading = t('标题', 'Title');
const narrationBody = t('正文', 'Body');
const narrationDemo: Demo = {
  ...shortDemo,
  title: narrationHeading,
  phases: [
    { title: narrationHeading, note: narrationBody, moves: "Lw'",
      callout: { message: t('宽层转动把两块中心组合在一起', 'Use a wide turn to join the two center pieces'), targetStickers: ['D9', 'D5'] } },
  ],
};

const stagesDemo: Demo = {
  ...shortDemo,
  title: stagesTitle,
  intro: t('这里用一两句话概括各阶段的要点。', 'Summarize the stages here in one or two sentences.'),
  focus: { centers: ['w'] },
  phases: [
    { title: t('阶段一', 'Stage one'), note: caption, moves: "Lw'",
      beforeTurnCallouts: shortDemo.phases[0].beforeTurnCallouts,
      supplement: {
        label: t('查看补充演示', 'Watch supplementary demo'), moves: "Lw' Uw",
        note: t('从第一阶段的起点连续演示前两步。', 'Watch the first two moves from the start of stage one.'),
        pause: { afterMove: 1, durationMs: 3000, targetStickers: ['D9', 'D5'],
          message: t('观察第一步后两块白色中心块的位置。', 'Look at the two white center pieces after the first move.') },
      },
      stageTitle: { label: t('阶段一', 'Stage one'), colors: ['U', 'B'],
        summary: t('这里放第一阶段的说明', 'Add the first stage description here.') } },
    { title: t('阶段二', 'Stage two'), note: caption, moves: 'Uw',
      callout: shortDemo.phases[1].callout,
      stageTitle: { label: t('阶段二', 'Stage two'), colors: ['U', 'F'],
        summary: t('这里放第二阶段的说明', 'Add the second stage description here.') } },
    { title: t('阶段三', 'Stage three'), note: caption, moves: 'U2 Rw',
      stageTitle: { label: t('阶段三', 'Stage three'), colors: ['U', 'R'],
        summary: t('这里放第三阶段的说明', 'Add the third stage description here.') } },
  ],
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
    { title: t('阶段二', 'Second stage'), moves: "Rw U2 Rw' U 2R F' U2", note: caption },
    { title: t('阶段三', 'Third stage'), moves: "F2 U' Rw2 B2 U2 2R'", note: caption },
  ],
  result: { zh: '末尾说明占位', en: 'Placeholder for the final note.' },
};

const narratedAlgDemo: Demo = {
  ...shortDemo,
  setup: sampleWhiteStart + ' y',
  sceneRot: { ...HOME_SCENE_ROT, y: Math.PI / 9 },
  phases: [
    { title: t('随转体切换视角', 'Change view during a cube rotation'), moves: "y'",
      sceneRotAfterTurn: HOME_SCENE_ROT,
      note: t('镜头随转体一起换到右前视角。', 'The view shifts toward front right during the cube rotation.') },
    ...shortDemo.phases,
  ],
};

export const templateDocument: StudioDocument = {
  version: 1,
  title: PAGE_META['tutorial/template'].title,
  chapters: [
    { id: 'overview', title: overviewTitle, sections: [
      sectionFromDemo('overview', {
        title: t('章节标题占位', 'Sample chapter heading'),
        intro: t('这里放一两句概览文字。下方三张图示使用相同尺寸，可以检查不同长度说明的排列。',
          'A short introduction sits above three equally sized diagrams. Each entry shows a different length of supporting text.'),
        setup: '', focus: {}, phases: [],
      }, { kind: 'cards', navTitle: t('章节入口', 'Chapter links'),
        cards: samples.map(sample => ({ ...sample, sectionId: sample.id })) }),
      sectionFromDemo('comparison', { ...shortDemo, title: comparisonTitle, phases: [],
        intro: t('概览正文，用一句话说明从起始状态到本章目标。', 'Overview text that explains the chapter goal in one sentence.'),
      }, { kind: 'comparison', navTitle: comparisonTitle, after: sampleWhiteFinish }),
      edgePositionGallery('gallery', t('多图对照', 'Side-by-side diagrams')),
      { ...seesaw, id: 'gallery-cases', navTitle: t('可播放的多图对照', 'Playable diagrams'),
        diagrams: seesaw.diagrams!.slice(0, 6) },
      sectionFromDemo('observation', {
        ...samples[2], intro: t('这里放一条观察提示', 'One short observation prompt goes here.'), phases: [],
      }, { kind: 'observation' }),
    ] },
    { id: 'demo', title: demoTitle, sections: [
      sectionFromDemo('examples', narrationDemo, { navTitle: narrationTitle }),
      sectionFromDemo('narrated-alg', narratedAlgDemo, { navTitle: narratedAlgTitle }),
      sectionFromDemo('long', longDemo, { captionMode: 'steps' }),
    ] },
    { id: 'stages', title: stagesTitle, sections: [
      sectionFromDemo('stage-title', stagesDemo, { showPhaseMarkers: true }),
    ] },
  ],
};
