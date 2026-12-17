import { copy as t, choice as a, fromFinish, MIX, solution, turn, WHITE_DOWN, type Question } from './question';

function cross(q: Omit<Question, 'setup' | 'goal' | 'focus'>): Question {
  return { ...q, setup: fromFinish(solution(q), WHITE_DOWN + ' ' + MIX), goal: 'cross', focus: { wings: ['w'] } };
}

/** Single source for the public course illustrations, quizzes and hands-on checks.
 * These are teaching positions, not claimed optimal solutions or competition scrambles. */
export const CROSS_QUESTIONS: Question[] = [
  cross({
    id: 'down', title: t('白橙棱回家', 'Bring white–orange home'),
    ask: t('白橙棱在右上方。怎样一步送到底下？', 'White–orange is at the top right. How can it reach the bottom in one move?'),
    hint: t('找到右面的橙色中心。白橙棱要从它上面走到它下面。', 'Find the orange centre on the right. The edge must go from above it to below it.'),
    answers: [
      a(t('右面转半圈  R2', 'Right half turn  R2'), t('白色已经朝上。右面转半圈，白色就朝下，橙色也和中心对齐。', 'White faces up. Half a turn puts white down and lines orange up with its centre.')),
      a(t('右面转一下  R', 'Right quarter turn  R'), t('只转四分之一圈，白橙还停在中层。再来一个 R 才到底下。', 'One quarter turn leaves the edge in the middle. One more R takes it down.'), 'R'),
      a(t('顶面转半圈  U2', 'Top half turn  U2'), t('转顶面只能让它在上面绕圈。看它和橙色中心的距离。', 'A top turn takes it around the roof. Look at the distance to the orange centre.'), 'U2'),
    ],
    steps: [turn('R2', '沿着橙色中心转半圈', 'Turn halfway around orange')],
  }),
  cross({
    id: 'side', angle: 'left', title: t('从中层滑下来', 'Slide down from the middle'),
    ask: t('白绿棱在左前，白色朝左。转哪一下？', 'White–green is at front left, white facing left. Which turn drops it in?'),
    hint: t("正对绿心看，把左边的白色转到底下。符号 ' 表示逆时针。", "Look straight at green. Take the left sticker down. The ' mark means counterclockwise."),
    answers: [
      a("F'", t('绿心是轴。白格从左边落到底面，另外三条白棱都没动。', 'Turn around green. White drops from the left to the bottom, leaving the other three edges alone.')),
      a('F', t('这个方向把白格送到了上面。对着要转的那一面判断顺逆。', 'This sends white up. Decide the direction by looking straight at the face you turn.'), 'F'),
      a('L', t('白格在左面，绕左心转仍然朝左，还会带走白红棱。', 'White stays on the left face, and the white–red edge moves out too.'), 'L'),
    ],
    steps: [turn("F'", '白格从左边往下走', 'Take white down from the left')],
  }),
  cross({
    id: 'sides', angle: 'bottom', title: t('十字要看侧面', 'Check all four sides'),
    ask: t('底下有白十字了。还要做哪一步？', 'There is a white cross underneath. What is left to do?'),
    hint: t('拖动魔方看底下。白绿棱现在在橙心下方，应该去哪？', 'Drag to see underneath. White–green sits under orange. Where does it belong?'),
    answers: [
      a(t("底层一起转  D'", "Turn the bottom  D'"), t('白绿从右边转到前面。四条棱排队的顺序已经对了，一起转就能全部对齐。', 'White–green moves from right to front. The order is already right, so all four line up together.')),
      a(t('不用再转', 'Already done'), t('四格白色朝下只是第一关。前面绿心下方现在是红色，侧面也要同色。', 'White facing down is only the first check. The sticker below the green centre is red. Match the sides too.')),
      a(t('底层转半圈  D2', 'Turn halfway  D2'), t('半圈会把白绿送到左边。它和绿心只差四分之一圈。', 'A half turn sends white–green to the left. It is only a quarter turn from green.'), 'D2'),
    ],
    steps: [turn("D'", '盯着白绿，一起对齐', 'Track white–green and align all four')],
  }),
  cross({
    id: 'chain', title: t('一步帮两块', 'Help two edges at once'),
    ask: t('怎样先放白绿，又把白橙带到右边？', 'Which first turn places white–green and brings white–orange to the right?'),
    hint: t('白橙在前上，白绿在右前。找一个能同时带动它们的面。', 'White–orange is at upper front and white–green at front right. Find their shared face.'),
    answers: [
      a('F', t("前面转一下，两块一起走。白绿落到底下，白橙到了右前，接一个 R' 就好。", "Turn the front. White–green drops in and white–orange comes to front right, ready for R'.")),
      a("F'", t('白绿往上走，白橙跑到左边。先看白色要往哪儿落。', 'White–green goes up and white–orange goes left. Start with where white should land.'), "F'"),
      a('R2', t('右面带不动前上方的白橙棱。先找两块共同经过的面。', 'The right face misses the upper-front edge. Look for the face both edges share.'), 'R2'),
    ],
    steps: [turn('F', '放好白绿，带出白橙', 'Place white–green and bring white–orange across'), turn("R'", '白橙落到底下', 'Drop white–orange in')],
  }),
  cross({
    id: 'return', title: t('借一下，再放回', 'Borrow and restore'),
    ask: t("先做 R' F 放好白绿。怎样送回白橙？", "R' F places white–green. Which move restores white–orange?"),
    hint: t('把第一步当成开门。门是怎么打开的，就反方向关上。', 'The first turn opens the door. Close it by undoing that turn.'),
    answers: [
      a('R', t("白橙先让到右后，F 没碰到它。用 R 撤回第一步，原来的三条白棱也都保住了。", "White–orange waits at back right, out of the way of F. Undo the first turn with R and all three old edges are safe.")),
      a("R'", t('再往同一方向转会把白橙带到顶层。要把刚才让开的那一块送回原处。', 'Turning the same way again lifts white–orange to the top. Bring it back the way it came.'), "R' F R'"),
      a("F'", t('这样会把刚刚放好的白绿拿出来。回想最先动了哪个面。', 'This removes the white–green edge you just placed. Remember which face moved first.'), "R' F F'"),
    ],
    steps: [turn("R'", '把白橙暂放右后', 'Park white–orange at back right'), turn('F', '送白绿到底下', 'Drop white–green in'), turn('R', '把白橙带回来', 'Bring white–orange back')],
  }),
  cross({
    id: 'home', title: t('让空位来接它', 'Bring the gap over'),
    ask: t('白绿在右上，右下已有白橙。怎样用 R2 接住白绿？', 'White–green is at the top right, above white–orange. How can R2 drop it into the gap?'),
    hint: t('前面少一条白棱。先把这个空位转到右边，再把底层转回来。', 'The front slot is missing a white edge. Bring that gap to the right, then return the bottom.'),
    answers: [
      a("D R2 D'", t('让空位去接白绿，做完再归位。记成“借、放、还”，就不容易少最后一步。', 'Bring the gap to white–green, drop it in and restore the bottom. Say “borrow, place, return”.')),
      a('R2', t('白绿到底下了，但白橙被顶走了。先把右下变成空位。', 'White–green comes down but white–orange comes out. Make room at the bottom right first.'), 'R2'),
      a('D R2', t("四条白棱都朝下了，绿色却还在橙心下面。最后的 D' 把它们一起送回家。", "White faces down but green is still under orange. The last D' takes everyone home."), 'D R2'),
    ],
    steps: [turn('D', '让右下空出来', 'Open the bottom-right gap'), turn('R2', '接住白绿', 'Drop white–green in'), turn("D'", '送回绿心下面', 'Return it under green')],
  }),
  cross({
    id: 'space', title: t('给下一块让路', 'Make room for the next edge'),
    ask: t('做完第一个 F，白红在前下。还想再做 F，先怎么办？', 'After the first F, white–red sits at bottom front. How can you make room for another F?'),
    hint: t('前面马上会转第二次。把刚放好的白红挪开，给白蓝让路。', 'The front will turn again. Move white–red away so white–blue can come down.'),
    answers: [
      a(t('转开底层  D', 'Clear the front with D'), t('白红从前下去右下，下一次 F 刚好放白蓝。顺序都对了，最后用 D2 一起对齐。', 'White–red moves to the right so F can drop white–blue in. Once the order is right, align all four with D2.')),
      a(t('再做一次  F', 'Do another F'), t('连做两次 F 会把白红推回中层。先清空落点。', 'Two F turns in a row push white–red back into the middle. Clear the landing spot first.'), 'F F'),
      a(t('转开顶层  U', 'Move the top with U'), t('白红已经在下面，转顶层不能把它挪开。', 'White–red is already at the bottom. U cannot move it aside.'), 'F U F'),
    ],
    steps: [turn('F', '放白红，同时把白蓝带到中层', 'Drop white–red and bring white–blue to the middle'), turn('D', '白红让路', 'Move white–red away'), turn('F', '放白蓝', 'Drop white–blue'), turn('D2', '四条一起对齐', 'Align all four together')],
  }),
  cross({
    id: 'blind', title: t('闭眼前，说出路线', 'Call the route before closing your eyes'),
    ask: t("白红先用 L' 归位，白蓝接着用右面放。哪条路线没漏步？", "Place white–red with L', then use the right face for white–blue. Which route has every move?"),
    hint: t('白蓝的家在后面。右面转半圈之前，先把后面的空位借过来。', 'White–blue belongs at the back. Bring the back gap over before the half turn.'),
    answers: [
      a("L' D' R2 D", t("先默念“红、借、蓝、还”。记住 D' 和 D 是一对，闭眼做完再检查四个侧面。", "Say “red, borrow, blue, return”. Keep D' and D together in your plan. Try it blind and check the sides.")),
      a("L' R2 D", t("漏了 D'，右下的白橙会被 R2 带出去。先说出空位在哪里。", "Without D', R2 takes white–orange out. Name the gap before turning."), "L' R2 D"),
      a("L' D' R2", t('只差还原底层。闭眼前，把最后对齐也算进计划。', 'The last alignment is missing. Include it in your plan before closing your eyes.'), "L' D' R2"),
    ],
    steps: [turn("L'", '白红归位', 'Place white–red'), turn("D'", '借后面的空位', 'Borrow the back gap'), turn('R2', '放白蓝', 'Place white–blue'), turn('D', '还原底层', 'Restore the bottom')],
  }),
];
