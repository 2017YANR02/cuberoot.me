import type { Supplement, Text } from '../components/course-template/lesson';
import { bilingual as t, sectionFromDemo, type ComparisonDiagram } from '../components/course-template/studio/studio-model';

const one = t('一步还原', 'One move');
const two = t('两步还原', 'Two moves');
const three = t('三步还原', 'Three moves');
const swap = t('交换还原顺序', 'Swap the order');
const alternative = t('另一种解法', 'Another solution');
const fromMiddle = t('白绿棱在中层，转 90° 让白格朝下。',
  'Turn the middle-layer white–green edge 90° to bring white to the bottom.');
const fromTop = t('白格朝上，转 180° 让它朝下。', 'White faces up, so use a half turn to bring it down.');

type Case = Pick<ComparisonDiagram, 'setup' | 'note' | 'explanation' | 'groupStart'> & { id?: string };

// Solved white sticker IDs follow the pieces through the setup and every move.
const white = { blue: 'U1', red: 'U5', green: 'U7' };

function guide(afterMove: number, color: keyof typeof white, zh: string, en: string) {
  return { afterMove, durationMs: 3000, targetStickers: [white[color]], message: t(zh, en) };
}

function example(setup: string, moves: string, note: Text, supplement?: Supplement, pause?: Supplement['pause']): Case {
  return { setup: 'x2 y ' + setup, note, explanation: { moves, supplement, pause } };
}

function stage(title: Text, first: Case, ...others: Case[]): Case[] {
  return [{ ...first, groupStart: { title, tone: 'neutral' } }, ...others];
}

function pairSection(id: string, title: Text, intro: Text, wings: string[], cases: Case[]) {
  return sectionFromDemo(id, {
    title, intro, setup: '', focus: {}, phases: [],
    sceneRot: { x: Math.PI / 5, y: -Math.PI / 7, z: 0 },
  }, {
    kind: 'gallery',
    diagrams: cases.map((item, index) => ({
      ...item, id: item.id ?? id + '-' + (index + 1), title: t('', ''), order: 3, opacity: .26,
      hideUnselected: true, focus: { centers: ['w'], wings },
    })),
  });
}

function independent(setup: string, moves: string) {
  return example(setup, moves, t('左右两面互不影响，先做哪条棱都可以。', 'The two sides move independently. Either edge can go first.'), {
    label: swap, moves: moves.split(' ').reverse().join(' '),
    note: t('先做白蓝棱，再做白绿棱，结果相同。', 'Solving white–blue before white–green gives the same result.'),
  });
}

// Legacy Cross diagrams 165–177. The solved pair is shown in Edge pairs.
export const seesaw = pairSection('seesaw', t('跷跷板', 'Seesaw'),
  t('两条侧色相对的白棱通常可以独立还原。观察十字时，可以优先找这样的组合。',
    'White edges with opposite side colors can often be solved independently. Look for these pairs first during inspection.'),
  ['wb', 'wg'], [
    ...stage(one, example('R', "R'", fromMiddle), example('R2', 'R2', fromTop)),
    ...stage(two,
      independent("L' R", "R' L"),
      independent('L R', "R' L'"), independent("L' R2", 'R2 L'), independent('L2 R2', 'R2 L2')),
    ...stage(three, example("D' B F' R", "R' F B'",
      t("两条白棱的相对位置一直是对的。只需一步 R'，就能把两个坏块同时变成好块。",
        "The two white edges stay in the correct relative positions throughout. A single R' turns both bad edges into good edges."), undefined,
      guide(1, 'blue', '两条白棱都变成了好块，相对位置没变',
        'Both edges are now good and still opposite each other'))),
  ]);

function wrongOrder(moves: string, note: Text, pause?: Supplement['pause']): Supplement {
  return { label: t('如果交换顺序呢？', 'What if we swap the moves?'), moves, note, pause };
}

// Keep diagram IDs stable when reordering cases in the gallery.
function vCase(id: number, setup: string, moves: string, note = t('', ''), pause?: Supplement['pause'], supplement?: Supplement): Case {
  return { ...example(setup, moves, note, supplement, pause), id: 'v-shape-' + id };
}

// Legacy Cross diagrams 181–203, with the cube held in the orientation of each diagram.
export const vShape = pairSection('v-shape', t('V 形', 'V shape'),
  t('两条白棱的侧色相邻时，把它们放到相邻的位置，注意相对顺序。',
    'When two white edges have adjacent side colors, place them next to each other in the correct relative order.'),
  ['wr', 'wg'], [
    ...stage(one, vCase(1, 'R', "R'"), vCase(2, 'R2', 'R2')),
    ...stage(two,
      vCase(6, 'F2 R2', 'R2 F2'),
      vCase(3, "D' F' R'", 'R F',
        t('白底朝下，从上往下看，绿在红的逆时针方向。白红棱在左边，所以白绿棱要落在前面。',
          'With white down, look from above. Green goes one step counterclockwise from red. With red on the left, green belongs in front.'),
        guide(1, 'green', '用 R 把白绿棱带到前面，再用 F 转到底面', 'R brings white–green to the front so F can bring it down')),
      vCase(4, 'D B R', "R' B'",
        t("R' 把白红棱送到底面右侧，同时把白绿棱带到中层。红在右，绿就要在后。",
          "R' puts red on the bottom right and brings white–green into the middle layer. With red on the right, green belongs at the back."),
        guide(1, 'green', "白绿棱正好到了右后方，用 B' 转到底面", "White–green is at the back right, ready for B'")),
      vCase(9, "F' R", "R' F",
        t("R' 还原白绿棱，顺便把白红棱从顶层带到中层。绿在右，红就要在前。",
          "R' solves white–green and brings white–red down to the middle. With green on the right, red belongs in front."),
        guide(1, 'red', '用 F 把白红棱放到白绿棱的顺时针方向', 'F places red one step clockwise from green')),
      vCase(5, "R' F'", 'F R',
        t('两条白棱都在右面。先用 F 把白红棱送到底面前方，转 R 时就不会把它带走。',
          'Both edges are in the right layer. F puts white–red at the bottom front, out of the way of R.'),
        guide(1, 'green', '现在转 R，白绿棱就落在白红棱右边', 'R now places green to the right of red'),
        wrongOrder('R F', t('先还原白绿棱会把白红棱带到顶层，下一步 F 就无法还原白红棱。',
          'Solving white–green first takes white–red to the top, where F cannot solve it.'),
          guide(1, 'red', '白红棱被 R 带到了右上方', 'R moved white–red to the top right'))),
      vCase(7, "R2 F'", 'F R2',
        t('白红棱要落在前面。先用 F 把它转下去，避免 R2 把它带到后面。',
          'Red belongs in front. Bring it down with F before R2 can move it to the back.'),
        guide(1, 'green', '红在前，用 R2 把绿放到右边', 'Red is in front, so R2 puts green on the right'),
        wrongOrder("R2 B'", t("再转 B'，两个白格都朝下了，但绿在红的顺时针方向，顺序反了。",
          "After B', both white stickers face down, but green is clockwise from red. The order is reversed."),
          guide(1, 'red', '先转 R2，白红棱就被带到了后面', 'Starting with R2 moves white–red to the back'))),
      vCase(8, 'D B R2', "R2 B'",
        t('这次白绿棱在前面，直接转 F 会让红绿顺序颠倒。先用 R2 还原白红棱，顺便把白绿棱带到后面。',
          'This time green is in front. Starting with F would reverse the order. R2 solves white–red and moves white–green to the back.'),
        guide(1, 'green', "红在右，用 B' 把绿放到后面，顺序就对了", "Red is on the right, so B' puts green at the back"),
        { label: alternative, moves: 'U2 L2 F',
          note: t('也可以保留白绿棱的位置。用 U2 把白红棱移到左上方，再用 L2 转到底面左侧。做完 U2 后，两条棱互不影响，也可以做 U2 F L2。',
            'You can also keep green in front. U2 moves white–red to the top left, then L2 brings it down on the left. After U2 the edges move independently, so U2 F L2 also works.'),
          pause: guide(2, 'green', '红在左，绿就可以直接用 F 转到前面', 'With red on the left, F puts green in front') })),
    ...stage(three,
      vCase(10, "R' F' R'", 'R F R',
        t('第一步 R 把两条白棱都带到中层。白红棱在前，白绿棱在后，最后要让红在前、绿在右。',
          'R brings both edges into the middle, red in front and green in back. Red needs to finish in front and green on the right.'),
        guide(1, 'red', '先用 F 把红转下去，再转 R 就只会带动绿', 'Bring red down with F so R moves only green')),
      vCase(11, "D R2 B R'", "R B' R2",
        t('用 R 把白绿棱带到右后方，白红棱暂时留在顶层。先把绿放到后面，最后用 R2 把红放到右边。',
          'R brings green to the back right and leaves red on top. Place green at the back first, then use R2 to put red on the right.'),
        guide(1, 'green', "先用 B' 还原绿，否则 R2 会把绿带回前面", "Solve green with B' before R2 takes it back to the front"),
        { label: alternative, moves: "R' D2 F",
          note: t("R' 先还原白红棱，把白绿棱带到前面。要让绿落在前面，红就得从右边移到左边。",
            "R' solves red and brings green to the front. To keep green in front, red must move from right to left."),
          pause: guide(1, 'red', '用 D2 把红移到左边，再用 F 把绿转下去', 'D2 moves red to the left so F can bring green down') }),
      vCase(12, "R F' R", "R' F R'",
        t("两条都是坏块。先用 R' 把白红棱带到右前方，再用 F 还原它，顺便把白绿棱带到同一个位置。",
          "Both are bad edges. R' brings red to the front right. F solves red and brings green into the same spot."),
        guide(2, 'green', "红已在前，用 R' 把绿放到右边", "Red is in front, so R' puts green on the right"),
        { label: alternative, moves: "F R' F",
          note: t("也可以先用 F 把白绿棱带到右前方。R' 还原白绿棱的同时，把白红棱带到右前方。",
            "F brings green to the front right. R' solves green and brings red into the same spot."),
          pause: guide(2, 'red', '绿已在右，用 F 把红放到前面', 'Green is on the right, so F puts red in front') })),
  ]);
