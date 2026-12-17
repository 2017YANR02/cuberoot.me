import { copy as t, LESSONS, solution, type Question } from '@cuberoot/shared/speed-training';
import type { Phase, PieceFocus, Text } from '../components/course-template/lesson';
import { sectionFromDemo } from '../components/course-template/studio/studio-model';

const examples = [...LESSONS.cross, ...LESSONS.slot, ...LESSONS.recon];
const example = (id: string) => examples.find(item => item.id === id)!;
const focus = (q: Question): PieceFocus => ({ centers: 'all', ...q.focus });

/** In a set of examples, the next position is independent of the previous answer.
 * Preserve one timeline within each example so a child can scrub back to any move. */
function gallery(id: string, title: Text, intro: Text, ids: string[]) {
  const first = example(ids[0]);
  const phases = ids.map((key): Phase => {
    const q = example(key);
    return {
      title: q.title, note: q.answers[0].why, setup: q.setup, focus: focus(q),
      moves: solution(q), showAlg: true, stageTitle: { label: q.title, showOnCube: false },
    };
  });
  return sectionFromDemo(id, { title, intro, setup: first.setup, focus: focus(first), phases },
    { captionMode: 'steps', independentStages: true });
}

function walkthrough(id: string, title: Text, intro: Text, key: string, blind = false) {
  const q = example(key);
  const phases = q.steps.map(({ moves, label }, index): Phase => ({
    title: label, note: index === 0 ? q.hint : index === q.steps.length - 1 ? q.answers[0].why : t('', ''),
    moves, showAlg: !blind,
  }));
  return sectionFromDemo(id, { title, intro, setup: q.setup, focus: focus(q), phases },
    { captionMode: blind ? 'narration' : 'steps', showPhaseMarkers: true });
}

export const crossBasics = [
  gallery('cross', t('十字', 'Cross'),
    t('一条棱有两种颜色。白色都朝下，另外四种颜色也分别对准中心，才算做好白十字。', 'Each edge has two colours. A white cross needs white facing down and all four sides matching their centres.'),
    ['down', 'sides']),
  sectionFromDemo('white-down', {
    title: t('白心朝下', 'White center down'),
    intro: t('从白顶绿前开始。拿着整颗魔方绕着绿心转半圈，绿心还在前，白心就到了下面。', 'Start with white up and green in front. Roll the whole cube halfway around green. Green stays in front and white moves down.'),
    setup: '', focus: { centers: 'all', wings: ['w'] },
    phases: [{ moves: 'z2', title: t('整颗一起转', 'Rotate the whole cube'), showAlg: true,
      note: t('现在橙心在右，红心在左。以后说左、右，都从你眼前的方向看。', 'Orange is now on your right and red on your left. Left and right are always relative to your grip.') }],
  }, { captionMode: 'steps' }),
  walkthrough('find', t('找到十字', 'Find the cross edges'),
    t('先找白色中心，再找白橙、白绿、白红和白蓝。每找到一条，就说出它另一种颜色的中心在哪里。', 'Find the white centre, then the four white edges. For each one, point to the centre matching its other colour.'), 'chain'),
];

export const crossPractice = [
  gallery('examples', t('十字实例', 'Cross examples'),
    t('找出已经在家的棱，指一指下一条要落在哪里。拖回开头，试着把整条路线说出来。', 'Spot the edges already home and point to the next landing spot. Rewind and describe the route.'),
    ['down', 'side', 'sides', 'chain', 'return']),
  gallery('training', t('十字训练', 'Cross training'),
    t('每次先想好前两步。哪条棱要让路？哪一步负责把它带回来？', 'Plan the first two turns. Which edge needs to move aside? Which turn will bring it back?'),
    ['home', 'space', 'blind']),
  walkthrough('blind', t('十字盲拧', 'Blindfolded cross'),
    t('先不限时，按顺序说出四个动作。闭眼做完，睁眼只检查底面和四个侧色。漏哪一步，下次就把它念出来。', 'Take your time. Say the four actions, close your eyes and turn. Check the bottom and the four sides. Say any missed move aloud on the next try.'), 'blind', true),
];

export const crossAdvanced = [
  gallery('cross-plus-one', t('从半槽到第一对', 'From a half slot to the first pair'),
    t('十字做好后，任意一个槽里只要有一块归位，就达到了半槽目标。把另一块补到同一槽，第一对就好了。', 'After the cross, one correctly placed corner or edge meets the half-slot goal. Add its partner in the same slot to complete the first pair.'),
    ['zero', 'borrow-corner', 'borrow-edge']),
  gallery('xcross', t('拓展十字', 'Xcross'),
    t('先试一题小方块，再看 2.93 秒比赛解法的三个选择。先保护红蓝棱，再把黄红蓝角留在上面，最后借空槽补角。', 'Build a block, then explore three decisions from the 2.93 solve. Save red–blue, keep the corner up and use an empty slot to join them.'),
    ['block', 'save-edge', 'split', 'keyhole']),
  gallery('multi-cross', t('从两对到四对', 'From two pairs to four'),
    t('只把同一槽里全部归位的棱和角算作一对。观察时先想好下一对，能连起来再提速。', 'Count only a corner and edge solved in the same slot as a pair. Plan the next pair, then join the moves before adding speed.'),
    ['one-half', 'two-halves', 'three-half', 'double']),
];
