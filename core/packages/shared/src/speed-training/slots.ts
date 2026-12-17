import { copy as t, choice as a, fromFinish, turn, type Question } from './question';

const addCorner = "D R U' R' D'";
const addEdge = "D' R U R' D";
const cornerSteps = [
  turn('D', '把缺角的家移到右前', 'Bring the missing corner slot to front right'),
  turn("R U' R'", '从右前放进白红绿角', 'Insert the white–red–green corner at front right'),
  turn("D'", '还原底层，让角遇到红绿棱', 'Restore the bottom and meet red–green'),
];
const edgeSteps = [
  turn("D'", '让白橙绿角去左边等', 'Park white–orange–green on the left'),
  turn("R U R'", '把橙绿棱带进右前', 'Bring orange–green into the front right'),
  turn('D', '把白橙绿角送回来', 'Return the white–orange–green corner'),
];
const cornerFocus = { wings: ['w', 'rg'], corners: ['wrg'] };
const edgeFocus = { wings: ['w', 'og'], corners: ['wog'] };
const all = { wings: ['w', 'rg', 'og', 'ob', 'rb'], corners: ['w'] };

export const SLOT_QUESTIONS: Question[] = [
  {
    id: 'zero', angle: 'left', title: t('还没动手就有半槽', 'A half slot before turning'),
    setup: fromFinish(addCorner + " F' U F R' U R L U L'"), goal: 'pair', slots: ['FL'], focus: cornerFocus,
    ask: t('十字已经好了。哪一块也正好在自己家里？', 'The cross is done. Which other piece is already home?'),
    hint: t('看左前的红绿棱。红色对着红心，绿色也要对着绿心。', 'Check the front-left edge. Red must match red, and green must match green.'),
    answers: [
      a(t('红绿棱', 'Red–green edge'), t('左前的棱已经归位，角还没回家。这就是 0 步半槽。动手前可以多计划怎样补角。', 'The front-left edge is home but its corner is missing. That is a zero-move half slot. Use inspection to plan the corner.')),
      a(t('白红绿角', 'White–red–green corner'), t('白红绿角还在上面。看角的三种颜色，它要到左前下方。', 'The corner is on top. All three colours point to the bottom front left.')),
      a(t('橙绿棱', 'Orange–green edge'), t('橙绿棱在顶层，应该回到右前。找一条两个颜色都对准中心的中层棱。', 'Orange–green is on top. It belongs at front right. Look for a middle edge matching both centres.')),
    ],
    steps: cornerSteps,
  },
  {
    id: 'borrow-corner', angle: 'left', title: t('棱在家，补一个角', 'Keep the edge and add a corner'),
    setup: fromFinish(addCorner + " F' U F R' U R"), goal: 'double', slots: ['FL', 'BL'],
    focus: { wings: ['w', 'rg', 'rb'], corners: ['wrg', 'wrb'] },
    ask: t('左前的红绿棱不能动。怎样借右前的空槽补角？', 'Keep the front-left red–green edge still. How can you borrow the front-right slot?'),
    hint: t('先转底层，把缺角的位置从左前移到右前。放好角后记得还回去。', 'Move the bottom gap from front left to front right. Bring it back with the new corner.'),
    answers: [
      a(addCorner, t("D 把缺角的位置挪到右边。R U' R' 插入角，D' 带它回家。中层红绿棱从头到尾没动。", "D brings the gap right, R U' R' inserts the corner and D' takes it home. The red–green edge stays still.")),
      a("R U' R'", t('角进了右前，红绿棱却在左前。先把家的底层部分借过来。', 'The corner goes to front right, but the edge is at front left. Bring the bottom part of its home over first.'), "R U' R'"),
      a("D R U' R'", t("角已经放进去了，就差 D'。只借不还，十字还没有对齐。", "The corner is in. The missing D' is what returns it and restores the cross."), "D R U' R'"),
    ],
    steps: cornerSteps,
  },
  {
    id: 'borrow-edge', title: t('角在家，补一条棱', 'Keep the corner and add an edge'),
    setup: fromFinish(addEdge + " L' U L L U L' R' U R"), goal: 'pair', slots: ['FR'], focus: edgeFocus,
    ask: t('白橙绿角已经在右前。放橙绿棱前，先把谁藏起来？', 'White–orange–green is home at front right. What should you hide before inserting orange–green?'),
    hint: t('开右边的门会带走里面的角。先让它在左边等一等。', 'Opening the right slot moves its corner. Let the corner wait on the left.'),
    answers: [
      a(t("用 D' 藏好白橙绿角", "Park the corner with D'"), t("先移开不能丢的角，做 R U R' 放好棱，再用 D 把角带回。钥匙孔也可以这样补棱。", "Park the corner, use R U R' to place the edge and bring the corner back with D. Keyhole also works for edges.")),
      a(t('直接转右面', 'Turn the right face immediately'), t('打开右面会带走原来的角。棱虽然来了，角又得重新找。', 'The edge comes in but the original corner comes out. Now you have to find it again.'), "R U R'"),
      a(t('先把橙绿棱转走', 'Move the orange–green edge away'), t('等会儿要用的就是橙绿棱。先保护已经在家的那一块。', 'You need the orange–green edge for the insertion. Protect the piece that is already home.'), "U R U R'"),
    ],
    steps: edgeSteps,
  },
  {
    id: 'one-half', angle: 'left', title: t('数一数左边的槽', 'Count the slots on the left'),
    setup: fromFinish(addCorner + " F' U F R' U R"), goal: 'double', slots: ['FL', 'BL'], focus: all,
    ask: t('十字之外，左后有完整一对，左前只有棱。现在最多算几槽？', 'Beyond the cross, the back left is complete and the front left has its edge. How many slots count?'),
    hint: t('先数完整的家。再看其他家里，有没有单独归位的角或棱。', 'Count complete homes first. Then look in the other slots for a solved corner or edge.'),
    answers: [
      a(t('一槽半', 'One and a half'), t('完整一对加上另一个槽里的红绿棱，正好是 1.5。下一步补上白红绿角，就有两对。', 'One full pair plus the red–green edge in a different slot makes 1.5. Add its corner to get two pairs.')),
      a(t('只有一槽', 'Only one'), t('别漏看红绿棱。虽然同槽的角还没有来，这条棱也能单独算半槽。', 'Remember red–green. An edge alone can count as the extra half.')),
      a(t('两槽', 'Two'), t('两槽要求两组棱角都归位。白红绿角还在上面。', 'Two full slots need both corners and both edges. White–red–green is still upstairs.')),
    ],
    steps: cornerSteps,
  },
  {
    id: 'two-halves', title: t('两个半槽能拼成一对吗？', 'Can two halves make a pair?'),
    setup: fromFinish(addEdge), goal: 'f2l', focus: all,
    ask: t('左边两槽都好了。右前只有角，右后只有棱。最多达到哪个目标？', 'Both left slots are solved. Front right has only a corner and back right only an edge. Which goal is met?'),
    hint: t('要算完整一对，角和棱必须在同一个家里。', 'For a complete pair, the corner and edge must share a home.'),
    answers: [
      a(t('两槽半', 'Two and a half'), t('两个半槽分属不同的家，不能拼成第三对。这里已经达到 2.5，但还没到 3。', 'The two halves belong to different homes. They meet the 2.5 target but do not make a third pair.')),
      a(t('三槽', 'Three'), t('角在右前，棱在右后。每个家都还缺一块，不能合算成一对。', 'The corner is in front and the edge behind. Both homes are missing a piece.')),
      a(t('三槽半', 'Three and a half'), t('先找三组完整棱角对。这里完整的只有左前和左后。', 'First find three full pairs. Only front left and back left are complete.')),
    ],
    steps: edgeSteps,
  },
  {
    id: 'three-half', title: t('四条棱都对了', 'All four edges are home'),
    setup: fromFinish("R U R' U' R U R' U' R U R' U'"), goal: 'f2l', focus: all,
    ask: t('四条中层棱都已归位。前两层已经好了吗？', 'All four middle edges are home. Are the first two layers finished?'),
    hint: t('找到右前下方的角。白色在下面吗？', 'Check the bottom front-right corner. Is white on the bottom?'),
    answers: [
      a(t('还差右前角，是三槽半', 'Front-right corner missing, 3.5'), t("四条棱加三个角就是三槽半。跟住白橙绿角，前两组做完，最后做 R U R' 就停。再转顶层对完成前两层没有帮助。", "Four edges and three corners make 3.5 slots. Track the white–orange–green corner through two repeats, then stop after R U R'. The last U' would only turn the top.")),
      a(t('已经全好', 'All done'), t('右前下方的角是灰的。找到亮着的白橙绿角，把它送回来。', 'The bottom front-right corner is grey. Bring the highlighted white–orange–green corner back.')),
      a(t('只算三槽', 'Just three'), t('除了三个完整槽，右前的橙绿棱也已经到家。', 'In addition to three pairs, orange–green is already home at front right.')),
    ],
    steps: [turn("R U R' U'", '第一遍，找白橙绿角', 'First, find white–orange–green'), turn("R U R' U'", '第二遍，跟着角走', 'Second, track it'), turn("R U R'", '角到家就停', 'Stop when the corner is home')],
  },
  {
    id: 'block', title: t('先拼一个小方块', 'Build a little block first'),
    setup: fromFinish("B2 D' L F2", "z2 L U L' F' U F R U R'"), goal: 'pair', slots: ['BR'],
    focus: { wings: ['w', 'ob'], corners: ['wob'] },
    ask: t("试着想象 B2 D'。右后会多出什么？", "Picture B2 D'. What appears at the back right?"),
    hint: t('找白橙、白蓝两条棱，再找橙蓝棱和白橙蓝角。它们能一起到家。', 'Find white–orange and white–blue, then orange–blue and its white corner. They can go home together.'),
    answers: [
      a(t('两条底棱和完整一对', 'Two cross edges and one pair'), t("后面半圈再转底层，右后就有一个 2×2×2 小方块。剩下的 L F2 都碰不到它，十字和第一对一起完成。", "B2 D' builds a 2×2×2 block at the back right. Neither L nor F2 touches it. Finish the cross with the first pair already in place.")),
      a(t('只有两条底棱', 'Only two cross edges'), t('再看一眼橙蓝棱和下面的白橙蓝角。它们也一起归位了。', 'Check the orange–blue edge and white–orange–blue corner below it. Both are home too.')),
      a(t('完整十字', 'A complete cross'), t('白红和白绿还没进底层。先保护右后，再做左面和前面。', 'White–red and white–green still need to come down. Preserve the back right while turning left and front.')),
    ],
    steps: [turn("B2 D'", '右后拼出小方块', 'Build the back-right block'), turn('L', '白红归位', 'Place white–red'), turn('F2', '白绿收尾，整块保留', 'Finish with white–green and keep the block')],
  },
  {
    id: 'double', title: t('闭眼接两对', 'Plan two pairs blind'),
    setup: fromFinish("R U R' L' U L"), goal: 'f2l', focus: all,
    ask: t("后面两对都好了。右前做 R U R'，接什么能把左前也做好？", "Both back slots are done. After R U R' at front right, what solves front left?"),
    hint: t('先看左前的目标棱角在第一组动作后会在哪里。左面逆转开门。', 'Predict where the front-left pieces land after the first group. Open with a counterclockwise left turn.'),
    answers: [
      a("L' U L", t('先说出右边三步，再说左边三步。慢一点把两段连上，两对都对了再加速。', 'Call the right three moves and then the left three. Join them slowly. Speed up once both pairs are right.')),
      a("L' U' L", t('开门和关门都对了，中间的顶层方向反了。', 'Opening and closing are correct. The top goes the other way.'), "R U R' L' U' L"),
      a("L U L'", t('这个方向打开的是左后，左前还缺一对。先找清楚槽位。', 'This opens the back left. The front left is still missing a pair. Locate the slot first.'), "R U R' L U L'"),
    ],
    steps: [turn("R U R'", '做右前，眼睛看左前那一对', 'Do front right and track the next pair'), turn("L' U L", '左前接上，不停顿', 'Continue straight into front left')],
  },
];
