import { copy as t, LESSONS, solution, type Question } from '@cuberoot/shared/speed-training';
import type { Phase, PieceFocus, Text } from '../components/course-template/lesson';
import { tracking, predictFirst, pairSetups, checkPrediction, influence, extendOne, crossPlusN, extendedCrosses } from './first-pair';
import { stages } from './stages';
import { observe } from './cross-gallery';
import { fullCrossExamples, practiceScrambles } from './full-cross';
import { blueReplay, whiteReplay } from './cross-replays';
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
    const label = id === 'cross' && key === 'down' ? t('白棱回家', 'Bring a white edge home') : q.title;
    return {
      title: label, note: q.answers[0].why, setup: q.setup, focus: focus(q),
      moves: solution(q), showAlg: true, stageTitle: { label, showOnCube: false },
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
    t('每条白棱都有两种颜色，白色以外的那种叫侧色。白格朝下、侧色对齐中心，这条棱就归位了。四条白棱都归位，白十字就做好了。',
      'Each white edge has a second color called its side color. The edge is solved when white faces down and the side color matches its center. Solve all four to complete the white cross.'),
    ['down', 'sides']),
  sectionFromDemo('move-count', {
    title: t('十字最少要几步？', 'How many moves does a cross take?'),
    intro: t('固定白底，四条白棱共有 190,080 种状态。最短解平均 5.81 步。最常见的是 6 步，约占 51%。最多 8 步，只有 102 种状态需要这么多步。\n如果白底、黄底任选，平均最少 5.39 步。六种底色任选，平均最少 4.81 步。转一面 90° 或 180° 都算一步，转体不计步。',
      'For a white cross there are 190,080 positions. The shortest solution averages 5.81 moves. Six moves is the most common length, at about 51%. Only 102 positions need the maximum of eight moves.\nChoosing the easier of white and yellow lowers the average to 5.39 moves. Choosing from all six colors brings it to 4.81. A quarter turn or half turn counts as one move. Cube rotations do not count.'),
    setup: '', focus: {}, phases: [],
  }, { kind: 'reading', dialogParentId: 'cross',
    links: [{ label: t('查看十字步数分布', 'See the cross move distribution'), href: '/scramble/stats?event=333&set=exact&stage=cross&colors=W' }] }),
  // Same position in two grips. Neither solution includes a cube rotation.
  { ...stages('white-down', t('白心朝下', 'Keep white on the bottom'),
    t('做白十字，从起手到完成都让白色中心朝下。观察时可以左右转体，选好朝前的颜色。',
      'Keep the white center on the bottom from the first move to the last. During inspection, rotate around the vertical axis to choose your front color.'),
    { centers: 'all', wings: ['w'] }, [
      { setup: "z2 R F' z2", moves: "F L'", label: t('错误示范', 'Avoid this'),
        note: t('在顶面拼白十字，找第一对之前还得翻转魔方。', 'Solving on top means flipping the cube before looking for the first pair.'),
        beforeTurnCallouts: [observe(['U4'], '白心朝上，不推荐这样起手', 'White on top. Avoid this grip')], openingCalloutMs: 3200 },
      { setup: "z2 R F'", moves: "F R'", label: t('正确示范', 'Recommended'),
        sceneRotBeforeTurn: { x: -Math.PI / 7, y: -Math.PI / 7, z: 0 },
        note: t('同一个打乱，起手就让白心朝下，做完可以直接找第一对。', 'Same scramble. Start with white down and go straight into your first pair.'),
        beforeTurnCallouts: [observe(['U4'], '白心朝下，保持这个方向', 'White on the bottom. Keep it there')], openingCalloutMs: 3200 },
    ]), customContent: [{ id: 'white-down-tip', type: 'grip-reminder', data: {} }] },
  sectionFromDemo('find', {
    title: t('找到十字', 'Find the cross edges'),
    intro: t('拖动魔方观察各面，点出四条白棱。每找到一条，看看它的侧色对应哪个中心。',
      'Drag to look around. Tap all four white edges and match each side color to a center.'),
    setup: '', focus: {}, phases: [],
  }, { kind: 'reading', customContent: [{ id: 'find-white', type: 'find-white-edges', data: {} }] }),
];

const blindCase = { setup: "x2 y B2 L' R F'", moves: "F R' L B2", showAlg: false, openingCalloutMs: 3500 };

export const crossPractice = [
  gallery('examples', t('分步热身', 'Warm-up'),
    t('找出已经在家的棱，指一指下一条要落在哪里。拖回开头，试着把整条路线说出来。', 'Spot the edges already home and point to the next landing spot. Rewind and describe the route.'),
    ['down', 'side', 'sides', 'chain', 'return']),
  gallery('training', t('十字训练', 'Cross training'),
    t('每次先想好前两步。哪条棱要让路？哪一步负责把它带回来？', 'Plan the first two turns. Which edge needs to move aside? Which turn will bring it back?'),
    ['home', 'space', 'blind']),
  sectionFromDemo('repeat-training', {
    title: t('用 CubeDB 练习', 'Practice with CubeDB'),
    intro: t("在 CubeDB 点 Random 生成打乱，用 Find Cross 选 White。切换观察方向，挑一条少转背面的解法。先做好白十字，按解法从后往前做逆转动，摆出练习状态。例如解法是 F R'，就用 R F' 摆题。先不限时，能连贯做完后再计时。",
      "In CubeDB, generate a scramble with Random and choose White under Find Cross. Rotate the view to find a solution with fewer back turns. Start from a solved white cross and undo the solution in reverse order. For F R', set up with R F'. Practice untimed until you can execute smoothly, then time it."),
    setup: '', focus: {}, phases: [],
  }, { kind: 'reading', dialogParentId: 'training', links: [{ label: t('在本站练习十字', 'Practice the cross on CubeRoot'), href: '/timer?training=%2Falg%2F3x3%2Fcross' }] }),
  fullCrossExamples,
  practiceScrambles,
  sectionFromDemo('execution', {
    title: t('怎样选起手？', 'Choosing a grip'),
    intro: t("观察时用 y 转体，尽量让白棱集中在右面和前面。试着在 8 步内完成十字，途中不转体，背面最多转一次，换手不超过两次。单独练习 R F'，再用上手起手练 R2' F2 和 F' R'。收尾时回到中手，方便接第一组 F2L。",
      "Try y rotations during inspection to bring white edges to the right and front. Aim for eight moves or fewer, no rotations, at most one back turn and at most two regrips. Practice R F' on its own, then try R2' F2 and F' R' from a U grip. Finish in home grip to start the first F2L pair."),
    setup: '', focus: {}, phases: [],
  }, { kind: 'reading', dialogParentId: 'full-cross' }),
  walkthrough('blind', t('十字盲拧', 'Blindfolded cross'),
    t('先不限时，按顺序说出四个动作。闭眼做完，睁眼只检查底面和四个侧色。漏哪一步，下次就把它念出来。', 'Take your time. Say the four actions, close your eyes and turn. Check the bottom and the four sides. Say any missed move aloud on the next try.'), 'blind', true),
  stages('blind-progression', t('从两棱到四棱', 'From two edges to four'),
    t("白底红前，做 B2 L' R F'。用同一题练三次。每次先想好一段，再闭眼做完这一段。",
      "With white down and red in front, set up B2 L' R F'. Try the same cross three times. Plan each part before closing your eyes to execute it."),
    { centers: ['w'], wings: ['w'] }, [
      { ...blindCase, label: t('2+2', '2+2'),
        note: t('先想红和绿，做完再睁眼找蓝和橙。', 'Plan red and green. Open your eyes to find blue and orange.'),
        beforeTurnCallouts: [observe(['R1', 'F1'], '先看红和绿，放下红会把绿带到哪里？', 'Where will green go when you insert red?')],
        pause: { afterMove: 2, durationMs: 4000, targetStickers: [],
          message: t('现在睁眼，找左前的蓝和顶层的橙', 'Open your eyes. Find blue at the front left and orange on top') } },
      { ...blindCase, label: t('3+1', '3+1'),
        note: t('这次先想红、绿、蓝。只留橙给第二次观察。', 'Plan red, green and blue. Leave only orange for the second look.'),
        beforeTurnCallouts: [observe(['B1'], '第一步也会带动蓝，先想好蓝的落点', 'The first move also shifts blue. Predict where it goes')],
        pause: { afterMove: 3, durationMs: 3000, targetStickers: [],
          message: t('只剩橙，它应该和哪条棱相对？', 'Only orange remains. Which edge goes opposite it?') } },
      { ...blindCase, label: t('完整十字', 'Full cross'),
        note: t('观察时连最后一步也想好，闭眼做完四棱，再检查侧色。', 'Include the last turn in your plan. Check the side colors only after finishing all four edges.'),
        beforeTurnCallouts: [observe([], '想好四条棱的顺序，再一口气做完', 'Plan all four edges, then solve them without stopping')] },
    ], 'blind'),
  ...whiteReplay,
  ...blueReplay,
];

export const crossAdvanced = [
  tracking,
  predictFirst,
  pairSetups,
  checkPrediction,
  influence,
  gallery('cross-plus-one', t('从半槽到第一对', 'From a half slot to the first pair'),
    t('十字做好后，任意一个槽里只要有一块归位，就达到了半槽目标。把另一块补到同一槽，第一对就好了。', 'After the cross, one correctly placed corner or edge meets the half-slot goal. Add its partner in the same slot to complete the first pair.'),
    ['zero', 'borrow-corner', 'borrow-edge']),
  gallery('xcross', t('拓展十字', 'Xcross'),
    t('十字完成的同时，第一组 F2L 也归位了，这就是拓展十字。先试一题小方块，再看 2.93 秒比赛解法中怎样保护红蓝棱、留角和补角。', 'An Xcross solves the first F2L pair as the cross is completed. Build a block, then see how the 2.93-second solve preserves red–blue, keeps the corner on top and inserts it through an empty slot.'),
    ['block', 'save-edge', 'split', 'keyhole']),
  extendOne,
  gallery('multi-cross', t('从两对到四对', 'From two pairs to four'),
    t('同一槽的棱和角都归位才算一组。Cross+2 要提前想好十字和接下来的两组，XXcross 则在十字完成时已经做好了两组。', 'Count a pair only when both pieces are in their slot. For Cross+2, plan the cross and the next two pairs. With an XXcross, two pairs are already solved when the cross is done.'),
    ['one-half', 'two-halves', 'three-half', 'double']),
  crossPlusN,
  extendedCrosses,
];
