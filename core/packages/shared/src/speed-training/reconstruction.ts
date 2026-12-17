import { copy as t, choice as a, turn, type Question } from './question';

// /recon/3093, WCA scramble (not the short equivalent scramble). Changing the
// inspection and replacing the wide turn gives exactly the same 54 stickers at
// the end of the first segment. All locations below refer to this teaching grip.
export const GENG_SCRAMBLE = "F L' U' B2 R2 B' D2 B' D2 F2 R2 D' F' L' B2 F2 D2 F' R";
export const GENG_START = GENG_SCRAMBLE + " y'";
export const GENG_FIRST = GENG_START + " F' L R2'";
export const GENG_OFFSET = GENG_FIRST + " D' R U R";
export const GENG_XC = GENG_OFFSET + " U' R' U R D";
const firstPair = { wings: ['y', 'rb'], corners: ['yrb'] };
const placeRed = [
  turn("D'", '把最后的空位借到右边', 'Bring the last gap to the right'),
  turn('R', '黄红蓝角从右前转到右后', 'Move the corner from front right to back right'),
  turn('U', '把角转回右前上方', 'Return the corner to the top front right'),
  turn('R', '继续同方向，放下黄红', 'Continue in the same direction to drop yellow–red'),
];
const keyhole = [
  turn("U'", '把目标角送到左后上方', 'Move the corner to the top back left'),
  turn("R' U R", '从右后把角送到底层', 'Insert the corner at the back right'),
  turn('D', '对齐十字，让角与红蓝棱会合', 'Align the cross and join the red–blue edge'),
];

export const RECON_QUESTIONS: Question[] = [
  {
    id: 'two-at-once', angle: 'left', title: t('先找能一起走的块', 'Find pieces that can travel together'),
    setup: GENG_START, goal: 'checkpoint', focus: firstPair,
    turnPrompt: t('复现比赛的前两步。放好黄橙、黄蓝，顺手把红蓝棱送回家。', 'Recreate the first two moves. Place yellow–orange, yellow–blue and the red–blue edge.'),
    ask: t('白顶橙前。哪两步能放好黄橙、黄蓝，还把红蓝棱送回家？', 'White up, orange front. Which two moves place yellow–orange, yellow–blue and the red–blue edge?'),
    hint: t('黄蓝在前上，第一步让它去左边。红蓝棱就在蓝心下面。', 'Yellow–blue is at top front. Send it left. Red–blue is already next to the blue centre.'),
    answers: [
      a("F' L", t("F' 先放黄橙，也把黄蓝带到左前。一个 L 同时放好黄蓝和左后的红蓝棱。", "F' drops yellow–orange and carries yellow–blue to front left. L places yellow–blue and the red–blue edge at the back left.")),
      a("L F'", t('两步对调，左面转的时候黄蓝还在前上。等它到了左边，车已经走了。', 'With L first, yellow–blue is still at the top front. It misses its ride on the left.'), "L F'"),
      a('F L', t('第一个 F 让黄蓝往右走，接着的 L 碰不到它。', 'F sends yellow–blue to the right, out of reach of L.'), 'F L'),
    ],
    steps: [turn("F'", '放黄橙，带黄蓝到左前', 'Place yellow–orange and carry yellow–blue left'), turn('L', '放黄蓝，顺便留下红蓝棱', 'Place yellow–blue and save red–blue')],
  },
  {
    id: 'green', title: t('右上那条棱', 'The edge at top right'),
    setup: GENG_START + " F' L", goal: 'checkpoint', focus: firstPair,
    turnPrompt: t('复现下一步。把黄绿放到底下，黄红带到顶层。', 'Recreate the next move. Place yellow–green and lift yellow–red to the top.'),
    ask: t('怎样让黄绿落到底下，同时把黄红带到顶层？', 'Which turn places yellow–green and lifts yellow–red to the top?'),
    hint: t('黄绿和黄红在右面的两头，交换它们的位置。', 'The two edges are opposite each other on the right. Swap their positions.'),
    answers: [
      a("R2'", t("半圈刚好交换上下。R2 和 R2' 的结果相同，撇号在这里提示手指转动方向。", "A half turn exchanges top and bottom. R2 and R2' end in the same state. The mark suggests a finger direction.")),
      a("R'", t('只转四分之一圈，黄绿停在中层，黄色也没有朝下。', 'A quarter turn leaves yellow–green in the middle with yellow facing sideways.'), "R'"),
      a('U2', t('黄红还停在右下。先找到能同时转动这两条棱的面。', 'Yellow–red stays at bottom right. Find the face that turns both edges.'), 'U2'),
    ],
    steps: [turn("R2'", '让黄绿和黄红交换位置', 'Exchange yellow–green and yellow–red')],
  },
  {
    id: 'save-edge', title: t('多看下一对', 'Look one pair ahead'),
    setup: GENG_FIRST, goal: 'half', slots: ['BL'], focus: firstPair,
    ask: t('只看这三条路，哪条能完成十字，还保住左后的红蓝棱？', 'Which of these finishes the cross while keeping the red–blue edge at back left?'),
    hint: t('试着想象 B2。左后的红蓝棱会跟着后面一起走吗？', 'Imagine B2. Will it take the red–blue edge along with it?'),
    answers: [
      a("D' R2 D", t("D' 把空位送到右边，R2 放黄红，D 回正。红蓝棱一直没动。下一题再想怎么救出它的角。", "D' brings the gap over, R2 drops yellow–red and D restores the bottom. The saved edge never moves. Now consider its corner.")),
      a("U' B2", t('十字确实好了，而且少一步。但 B2 把已经在家的红蓝棱从左后带到了右后。', 'The cross is done in one fewer move, but B2 carries red–blue from its home at back left to back right.'), "U' B2"),
      a('R2 D', t("缺少 D'，右下已有的黄绿会被 R2 带走。先挪空位，再放黄红。", "Without D', R2 dislodges the yellow–green edge. Move the gap first."), 'R2 D'),
    ],
    steps: [turn("D'", '把空位移到右下', 'Move the gap to bottom right'), turn('R2', '黄红落下', 'Drop yellow–red'), turn('D', '先看保棱的简化方案', 'Align for the edge-saving alternative')],
  },
  {
    id: 'split', title: t('拆开这个半圈', 'Split the half turn'),
    setup: GENG_FIRST, goal: 'checkpoint', focus: firstPair,
    turnPrompt: t('复现比赛中的四步。放下黄红，把黄红蓝角留在顶层，黄色朝侧面。先别对齐底层。', 'Recreate four moves. Drop yellow–red, keeping its corner on top with yellow facing sideways. Leave the bottom offset.'),
    ask: t("这次想让黄红蓝角留在顶层，黄色朝侧面。D' 之后选哪段？", "Keep the yellow–red–blue corner on top with yellow facing sideways. What comes after D'?"),
    hint: t('把 R2 拆成两个同方向的 R。中间推一下顶层，把角送回右前上方。', 'Split R2 into two R turns in the same direction. Use the top in between to save the corner.'),
    answers: [
      a('R U R', t("两次 R 方向相同。U 把角挪开，最后的 R 继续送黄红下去。换成 U' 或 U2，角上的黄色会朝上。", "Both R turns go the same way. U saves the corner, then R drops yellow–red. U' or U2 would put yellow on top.")),
      a("R U R'", t("习惯动作容易多加一个撇号。R' 把黄红送回右上，十字少了一条棱。", "The familiar trigger is tempting. R' sends yellow–red back to the top right, leaving one edge missing."), "D' R U R'"),
      a('R2', t('这样黄红能落下，但黄红蓝角会被压到底层。把半圈拆开就有机会把角留下。', 'Yellow–red drops in, but the corner is trapped below. Splitting the half turn gives you time to save it.'), "D' R2"),
    ],
    steps: placeRed,
  },
  {
    id: 'offset', angle: 'bottom', title: t('十字真的好了吗？', 'Is the cross finished?'),
    setup: GENG_OFFSET, goal: 'half', slots: ['BL'], focus: firstPair,
    ask: t('四条黄棱都朝下了。现在怎样能对齐侧色？', 'All four yellow edges face down. What aligns the sides now?'),
    hint: t('橙心在前，黄橙在左下。想想底层往哪边转。', 'Orange is in front. Yellow–orange is at bottom left. Which way should the bottom turn?'),
    answers: [
      a(t('还差一个 D', 'One D is missing'), t('只做十字，现在就能用 D 收尾。比赛里先借着这个错位插角，等角就位再做 D。', 'D finishes a plain cross now. In the solve, the offset is used to insert a corner before doing D.')),
      a(t('已经完成', 'Already finished'), t('底面形状对了，四个侧面都还差一格。看看橙心下面的绿色。', 'The shape is right, but each side is one position off. Look for green underneath orange.')),
      a(t("还差一个 D'", "One D' is missing"), t("D' 会把黄橙带到后面。让黄橙从左边来前面，要用 D。", "D' takes yellow–orange to the back. Use D to bring it from left to front."), "D'"),
    ],
    steps: [turn('D', '只做十字时，在这里对齐', 'For a plain cross, align now')],
  },
  {
    id: 'keyhole', angle: 'left', title: t('让角和棱会合', 'Join the corner and edge'),
    setup: GENG_OFFSET, goal: 'pair', slots: ['BL'], focus: firstPair,
    ask: t("回到还没对齐的时候。U' R' U R 做完，怎样让黄红蓝角回到红蓝棱下方？", "Return to the offset position. After U' R' U R, how do you bring the corner under red–blue?"),
    hint: t('红蓝棱在左后，角刚进右后。只动底层，让角去找棱。', 'The edge is at back left and the corner has just landed at back right. Move only the bottom.'),
    answers: [
      a('D', t('角从右后到左后，与红蓝棱合上。这个 D 还顺手把十字对齐，一步完成两件事。', 'The corner goes from back right to back left to meet its edge. The same D aligns the cross.')),
      a("D'", t("方向反了。D' 把角带到右前，和目标棱隔着一条对角线。", "D' takes the corner to front right, diagonally opposite its edge."), "U' R' U R D'"),
      a('U', t('角已经在底层，转顶面碰不到它。找一层只带角、不带棱。', 'The corner is on the bottom, out of reach of U. Find a layer that moves it without moving the edge.'), "U' R' U R U"),
    ],
    steps: keyhole,
  },
  {
    id: 'influence', title: t('多一步，省一次停顿', 'Set up the next pair'),
    setup: GENG_XC, goal: 'triple', slots: ['BL', 'FR', 'BR'], focus: { wings: ['y', 'og', 'rg'], corners: ['yog', 'yrg'] },
    ask: t("放完橙绿就想接 R' U' R 做红绿。哪条路能直接接上？", "Which orange–green insertion lets you go straight into R' U' R for red–green?"),
    hint: t('把眼睛从橙绿移开，盯住红绿棱。比较它最后在前上还是左上。', 'Look away from orange–green. Track the red–green edge. Does it end up at top front or top left?'),
    answers: [
      a("U F' U F", t("开头多推一下，把红绿棱留在前上。橙绿放好，就能直接接 R' U' R。这叫预控。", "The extra U leaves the red–green edge at top front. Go straight into R' U' R. This is influencing the next pair.")),
      a("F' U2 F", t("橙绿也能做好，可红绿棱到了左上。照接 R' U' R，第三对就没法归位。", "Orange–green is solved too, but red–green lands at top left. R' U' R will no longer solve the third pair."), "F' U2 F R' U' R"),
      a("U F' U' F", t("中间的 U' 走反了，橙绿没有合好。先看橙绿，再跟踪红绿。", "The middle U' goes the wrong way, missing orange–green. Check that pair before tracking red–green."), "U F' U' F R' U' R"),
    ],
    steps: [turn("U F' U F", '放橙绿，眼睛跟着红绿', 'Insert orange–green while tracking red–green'), turn("R' U' R", '接着放红绿', 'Follow with red–green')],
  },
  {
    id: 'last-pair', angle: 'left', title: t('最后一对不停手', 'Flow into the last pair'),
    setup: GENG_XC + " U F' U F R' U' R", goal: 'f2l', focus: { wings: ['y', 'ob'], corners: ['yob'] },
    ask: t('三对已经做好。剩下的黄橙蓝角要去哪个槽？', 'Three pairs are done. Where does the yellow–orange–blue corner belong?'),
    hint: t('找到橙心和蓝心，沿着它们相交的那条边往下看。', 'Find orange and blue. Follow the line where their faces meet down to the bottom.'),
    answers: [
      a(t('左前', 'Front left'), t('橙心在前，蓝心在左。先把橙蓝棱带出来，再配对入槽。练这两段时，手放慢一点，尽量别在中间停。', 'Orange is in front and blue is on the left. Extract the edge, then pair and insert it. Slow down enough to avoid a pause.')),
      a(t('左后', 'Back left'), t('左后是红蓝，第一对已经住在这里。找另一边的橙心。', 'Back left is red–blue, the first pair. Look for orange on the other side.')),
      a(t('右前', 'Front right'), t('右面是绿心。目标角上有蓝色，应该在左边。', 'Green is on the right. The target corner has blue, so it belongs on the left.')),
    ],
    steps: [turn("U' L' U L", '把橙蓝棱带出来', 'Bring out orange–blue'), turn("U' F U' F'", '合上最后一对', 'Complete the last pair')],
  },
];
