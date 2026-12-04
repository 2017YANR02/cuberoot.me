type Text = { zh: string; en: string };
export type LblExample = { title: Text; caption?: Text; hint: Text; alg: string; setup?: string; startSolved?: boolean; sceneRot?: { x: number; y: number; z: number } };
type Step = { id: string; title: Text; goal: Text; paragraphs: Text[]; examples: LblExample[] };
const text = (zh: string, en: string): Text => ({ zh, en });
// Face the learner squarely, tilted enough to read the top-face pattern.
export const LBL_INITIAL_VIEW = { x: Math.PI / 8, y: -Math.PI / 9, z: 0 };
export const LBL_LEFT_VIEW_YAW = -2 * LBL_INITIAL_VIEW.y;
export const J_LESSON_MASK = 'sim:coll';
/** All LBL demonstrations start with a slight view of the right face. */
export function lblDemoView() {
  return LBL_INITIAL_VIEW;
}
// Match the document: front/right views for right-hand cases, mirrored for left-hand cases.
const DOCUMENT_RIGHT_VIEW = { x: Math.PI / 6, y: -Math.PI / 6, z: 0 };
const DOCUMENT_LEFT_VIEW = { x: Math.PI / 6, y: Math.PI / 6, z: 0 };
export const LESSON_STICKERING: Record<string, string> = {
  daisy: 'Daisy', cross: 'Cross', corners: 'fl', middle: 'f2l',
  'yellow-cross': 'oell', 'yellow-face': 'sim:oll',
  'corner-position': 'sim:coll', 'edge-position': 'll',
};
const example = (zh: string, en: string, alg: string, hintZh: string, hintEn: string, setup?: string): LblExample => ({ title: text(zh, en), hint: text(hintZh, hintEn), alg, setup });
export const RIGHT = "R U R' U'";
export const LEFT = "L' U' L U";
export const CORNER_ALIGNMENT_COPY = {
  alignTop: text('转顶层对齐白角', 'Turn the top to align the white corner'),
  find: text('找顶层的白角', 'Find a white corner in the top layer'),
  placeSide: text('转顶层\n白格朝侧面\n非白格朝前面', 'Turn the top layer\nWhite faces sideways\nThe other side sticker faces front'),
  placeUp: text('转顶层\n把白角转到右前方', 'Turn the top layer\nBring the white corner to the front right'),
  crossAlign: text('转下两层\n让两组颜色交叉对齐', 'Turn the lower two layers\nMatch each color to the center on the other face'),
  crossAligned: text('两组颜色交叉对齐了', 'Both colors match across the two faces'),
};
export const MIDDLE_RIGHT = `U ${RIGHT} y ${LEFT}`;
export const MIDDLE_LEFT = `U' ${LEFT} y' ${RIGHT}`;
export const MIDDLE_RIGHT_SETUP = `y (${MIDDLE_RIGHT})'`;
export const MIDDLE_LEFT_SETUP = `y' (${MIDDLE_LEFT})'`;
export const MIDDLE_FLIPPED_SETUP = `${MIDDLE_RIGHT} U y' ${MIDDLE_RIGHT} y'`;
export const MIDDLE_MISPLACED_SETUP = `${MIDDLE_RIGHT} ${MIDDLE_RIGHT} y2 U2 ${MIDDLE_RIGHT} y'`;
export const RIGHT_SUNE = "R U R' U R U2' R'";
export const LEFT_SUNE = "L' U' L U' L' U2 L";
export const J_ALG = "R U R' F' R U R' U' R' F R2 U' R'";
export const CORNER_POSITION = `${J_ALG} U'`;
export const CORNER_POSITION_COPY = {
  headlightsLeft: text('转体把眼放左', 'Rotate the cube to put the headlights on the left'),
  turnTopForHeadlights: text('转顶层把眼放左', 'Turn the top to put the headlights on the left'),
  applyJ: text('做 J 公式', 'Do the J algorithm'),
  makeHeadlights: text('做一遍 J 公式造眼', 'Do the J algorithm once to create headlights'),
};
export const EDGE_POSITION_LEFT = `${RIGHT_SUNE} U ${LEFT_SUNE} U'`;
export const EDGE_POSITION_RIGHT = `${LEFT_SUNE} U' ${RIGHT_SUNE} U`;
export const LBL_LEARNING_FOCUS: Record<string, Text> = {
  daisy: text('先处理眼前看得到的白棱。同一个视角下，先看二楼，再看一楼和三楼，最后看地下室', 'Work on the white edges you can see first. From the same angle, check the middle floor, then the bottom and top floors, and then the basement.'),
  cross: text('把每个白棱的侧面颜色与中心对齐，转到底面', 'Match each white edge’s side color to its center, then turn it to the bottom face'),
  corners: text('运用右公式与左公式，先处理顶层的白色角块，再处理底层的', 'Use the right and left triggers to work on white corners in the top layer first, then those in the bottom layer'),
  middle: text('通过去右或去左公式，顶层棱块移到中层', 'Use the right or left insertion algorithm to move a top-layer edge into the middle layer'),
  'yellow-cross': text('三种情况（横线，三点半，点），按对应情况做公式', 'Use the matching algorithm for each of the three cases (line, L shape, or dot)'),
  'yellow-face': text('用小鱼公式改变顶层角块朝向', 'Use Sune algorithms to orient the top-layer corners'),
  'corner-position': text('用J公式调整顶层角块位置', 'Use the J algorithm to position the top-layer corners'),
  'edge-position': text('利用小鱼公式的组合调整棱位置', 'Combine Sune algorithms to reposition the edges'),
};
export const LBL_STAGE_GOALS: Record<string, { before: Text; after: Text; summary?: Text }> = {
  structure: { before: text('认识魔方的结构', 'Learn the cube’s structure'), after: text('整体目标：六面各自同色', 'Overall goal: one color on each face') },
  daisy: {
    before: text('黄心朝上', 'Yellow center facing up'), after: text('黄心周围四片白花瓣', 'Four white petals around yellow'),
  },
  cross: {
    before: text('黄心周围的小花', 'Daisy around the yellow center'), after: text('底面白十字，侧面颜色与同色中心对齐', 'White cross below; side colors match their centers'),
    summary: text('小花变成底面的白十字，四个白棱的侧面颜色也与中心对齐', 'The daisy becomes a white cross on the bottom, with all four white edges matching their side centers'),
  },
  corners: {
    before: text('白十字已好，白角未归位', 'White cross solved; corners unfinished'), after: text('白色底层及侧面第一行复原', 'White layer and bottom side rows solved'),
    summary: text('保持白十字，将四个白角归位，复原底层', 'Keep the white cross and solve the four white corners to complete the first layer'),
  },
  middle: {
    before: text('白色底层已好，中层棱未归位', 'First layer solved; middle edges unfinished'), after: text('底层和中层全部复原', 'First two layers solved'),
    summary: text('保持底层，将四条中层棱归位，复原前两层', 'Keep the first layer solved and insert the four middle-layer edges to complete the first two layers'),
  },
  'yellow-cross': {
    before: text('前两层已好，顶棱未全朝黄', 'First two layers solved; yellow edges unfinished'), after: text('顶面形成黄十字', 'Yellow cross on top'),
    summary: text('保持前两层，顶层四条棱和黄心组成黄十字', 'Keep the first two layers solved and form a yellow cross with the four top-layer edges and the yellow center'),
  },
  'yellow-face': {
    before: text('黄十字已好，顶角未全朝黄', 'Yellow cross solved; yellow corners unfinished'), after: text('顶面九格全部朝黄', 'All nine top stickers yellow'),
    summary: text('保持黄十字，将四个顶角翻至黄色朝上', 'Keep the yellow cross and orient all four top corners with yellow facing up'),
  },
  'corner-position': {
    before: text('顶面全黄，侧面顶角还未全部配对', 'Yellow face solved; some top corners still need pairing'), after: text('每个侧面的两个顶角都已同色', 'The two top corners match on each side'),
    summary: text('保持顶面全黄，让每个侧面的两个顶角同色', 'Keep the top yellow and match the two top corners on each side'),
  },
  'edge-position': {
    before: text('侧面顶角已配对，顶棱未归位', 'Top corners paired; top edges unfinished'), after: text('六面全部复原', 'All six faces solved'),
    summary: text('顶层棱块归位，六面全部复原', 'The top-layer edges are in place and all six faces are solved'),
  },
};
export const LBL_BASICS = [
  {
    id: 'centers', mask: 'centers-only', setup: '', alg: 'y y y y x x x x', title: text('中心块', 'Centers'),
    headline: text('6 个中心块，每个有 1 格', '6 centers, each with 1 facelet'),
    hint: text('中心相对位置始终不变：白黄相对、红橙相对、蓝绿相对', 'The centers keep their relative positions: white opposite yellow, red opposite orange, and blue opposite green'),
    next: text('认识角块', 'Meet the corners'),
  },
  {
    id: 'corners', mask: 'corners-only', setup: '', alg: "R R' U U'", title: text('角块', 'Corners'),
    headline: text('8 个角块，每个有 3 格', '8 corners, each with 3 facelets'),
    hint: text('同一个角块上的三个格，总是一起移动', 'The three facelets on a corner always move together'),
    next: text('认识棱块', 'Meet the edges'),
  },
  {
    id: 'edges', mask: 'edges-only', setup: '', alg: "R R' U U'", title: text('棱块', 'Edges'),
    headline: text('12 个棱块，每个有 2 格', '12 edges, each with 2 facelets'),
    hint: text('带白色的棱块，就是做小花用的白棱', 'White edges are the pieces used to make the daisy'),
    next: text('开始做小花', 'Make the daisy'),
  },
];
export const LBL_STEPS: Step[] = [
  {
    id: 'structure', title: text('引言', 'Introduction'),
    goal: text('先认识中心、棱块和角块，再开始做小花', 'Meet the centers, edges and corners before making the daisy'),
    paragraphs: [
      text("中心的颜色决定这一面复原后的颜色；复原后，每面九格同色", "Each center determines its face’s solved color. A solved face has nine stickers of the same color."),
      text("接下来黄心朝上、白心朝下\n一楼是底层，二楼是中层，三楼是顶层；地下室指底面", "Hold yellow up and white down. The first, second and third floors mean the bottom, middle and top layers; the basement means the bottom face."),
      text("可以先跟中文口诀做，不必先背英文记号\nR＝右层，L＝左层，U＝顶层，F＝前层；正对该面看，字母表示顺时针转一下，撇号表示逆时针，2 表示转两下", "You can follow the word cues without memorizing notation first. R means right, L left, U top and F front. Viewed directly from that face, a letter means a clockwise quarter-turn, a prime means counterclockwise, and 2 means a half-turn."),
      text("y／y'＝左／右转体；f／f'＝前面两层一起压／提", "y / y' rotates the whole cube left / right; f / f' lowers / lifts the front two layers together"),
    ],
    examples: [
      { ...example('认识转动', 'Explore the moves', "R R' U U' F F' y y'", '口诀：转一下，再转回来，观察哪些块一起动\n初始魔方已还原，黄心朝上、白心朝下、绿心朝前\n播放观察动作，用步进逐步看，用回到起点恢复初始状态；拖动空白处可以查看背面和底面', 'Turn once, then turn back, and watch which pieces move together. Start solved, with yellow up, white down and green in front. Play or step through the moves, return to the start to reset, and drag the background to inspect the back and bottom.'), startSolved: true },
    ],
  },
  {
    id: 'daisy', title: text('做小花', 'Make the daisy'), goal: text('把四个白棱放到黄心周围，侧面暂时不用对齐', 'Place four white edge stickers around the yellow center; the side colors do not need to match yet'),
    paragraphs: [],
    examples: [
      example('二楼：右手上', 'Middle: lift right', "y' R", '转体，把标出的白格放到前面右侧，再右手上', 'Rotate the cube to put the outlined white sticker on the right side of the front face, then lift with the right face', "F2 R2 B2 L2 R' y"),
      example('二楼：左手上', 'Middle: lift left', "y L'", '转体，把标出的白格放到前面左侧，再左手上', 'Rotate the cube to put the outlined white sticker on the left side of the front face, then lift with the left face', "F2 R2 B2 L2 L y'"),
      example('二楼：顶面挡住', 'Middle: top is occupied', 'U R', '转顶层移开挡路的花瓣，再右手上', 'Turn the top layer to move the blocking petal out of the way, then lift with the right face', "F2 R2 B2 L2 R' U'"),
      example('三楼：压到二楼', 'Top: lower to middle', 'F R', '压前层送到二楼，再右手上', 'Lower the front to bring it to the middle, then lift with the right face', "F R F'"),
      example('一楼：压到二楼', 'Bottom: bring to middle', "F L'", '压前层送到二楼，再左手上', 'Lower the front to bring it to the middle, then lift with the left face', 'F R F U2'),
      example('地下室：上上', 'White down: half turn', "y' R2", '把这条白棱放到右层，做“上上”', 'Put this edge in the right layer and turn the right face twice', 'F2 R2 B2 L2 R2 y'),
    ],
  },
  {
    id: 'cross', title: text('底面十字', 'Bottom cross'), goal: text('白十字在底面，四条侧面颜色也对齐中心', 'Make a bottom white cross with all four side colors matching their centers'),
    paragraphs: [
      text('转下面两层，在前面对齐白棱与中心\n转体，把白棱放到右侧\n做“上上”归位\n用同样的方法处理其余三条白棱，完成白十字', 'Turn the lower two layers to align the white edge with the front center. Rotate the cube to put the edge on the right. Turn the right face twice to insert it. Use the same method for the remaining three white edges to complete the white cross.'),
    ],
    // Both demo and practice complete all four petals. d turns the lower two layers while keeping U fixed;
    // y' puts the aligned front edge on the right, then R2 sends it to the bottom.
    examples: [example('完整演示', 'Complete demonstration', "d y' R2 d y' R2 d2 y' R2 d y' R2", '优先处理前上方的白棱；没有白棱时才转顶层\n转下面两层，在前面对齐，再转体到右侧做“上上”', 'Use the white edge at top-front first; turn the top only if there is none there. Turn the lower two layers to align it at the front, then rotate it to the right and turn the right face twice.', "F2 U R2 U2 B2 U L2 U'")],
  },
  {
    id: 'corners', title: text('底层角块', 'Bottom corners'), goal: text('复原白色底层和侧面第一行', 'Solve the white layer and the bottom row of each side'),
    paragraphs: [],
    examples: [
      { ...example('白朝右', 'White faces right', `U' d ${RIGHT}`, '白朝右，放右前；转下面两层，让目标位置处于正下方，再做右公式', 'White faces right. Place the corner at front-right. Turn the lower two layers to put the target slot directly below the corner, then do the right trigger.'), sceneRot: DOCUMENT_RIGHT_VIEW },
      { ...example('角块在底层', 'Corner in the bottom layer', `y' ${RIGHT}`, '先转体把它放右前方，再做右公式取出', 'Rotate the whole cube to put it at bottom-front-right, then eject it with the right trigger', `${RIGHT} ${RIGHT} ${RIGHT} ${RIGHT} y`), sceneRot: DOCUMENT_RIGHT_VIEW },
      { ...example('白朝左', 'White faces left', `U d ${LEFT}`, '白朝左，放左前；转下面两层，让目标位置处于正下方，再做左公式', 'White faces left. Place the corner at front-left. Turn the lower two layers to put the target slot directly below the corner, then do the left trigger.'), sceneRot: DOCUMENT_LEFT_VIEW },
      { ...example('白朝上', 'White faces up', `U d ${RIGHT} ${RIGHT} ${RIGHT}`, '先转顶层把白角放右前上方，再转下面两层，让目标位置处于正下方，做三遍右公式', 'Turn the top to put the corner at top-front-right. Turn the lower two layers to put the target slot directly below the corner. Do the right trigger three times.'), sceneRot: DOCUMENT_RIGHT_VIEW },
    ],
  },
  {
    id: 'middle', title: text('中层', 'Middle layer'), goal: text('把不带黄色的棱放进中层', 'Insert edges without yellow into the middle layer'),
    paragraphs: [
      text("顶层找非黄棱，放前，同时转下面两层将侧面颜色与中心对齐（形成倒 T），做公式", "Find a top-layer edge without yellow and bring it to the front. Turn the lower two layers together to match its side color with the center (forming an upside-down T), then do the algorithm."),
    ],
    examples: [
      { ...example('去右', 'Insert right', MIDDLE_RIGHT, '去右，则右手拨 → 右公式 → 转体 → 左公式', 'To insert right, flick with your right hand → Right trigger → Rotate the cube → Left trigger', MIDDLE_RIGHT_SETUP), sceneRot: DOCUMENT_RIGHT_VIEW, caption: text('棱心对齐', 'Match edge and center') },
      { ...example('去左', 'Insert left', MIDDLE_LEFT, '去左，则左手拨 → 左公式 → 转体 → 右公式', 'To insert left, flick with your left hand → Left trigger → Rotate the cube → Right trigger', MIDDLE_LEFT_SETUP), sceneRot: DOCUMENT_LEFT_VIEW, caption: text('棱心对齐', 'Match edge and center') },
      { ...example('原地翻转', 'Flipped in place', `${MIDDLE_RIGHT} U y'`, '假想把顶层一条棱当作目标棱，做“去右”把它放入，原来的棱就会被取到顶层\n再对齐，选择“去右”或“去左”归位', 'Imagine inserting a top edge into this slot. Do the right insertion to eject the flipped edge. Then align it and choose the right or left insertion.', MIDDLE_FLIPPED_SETUP), sceneRot: DOCUMENT_RIGHT_VIEW, caption: text('位置对，朝向错', 'Right slot, wrong orientation') },
      { ...example('放错', 'Wrong slot', `y ${MIDDLE_RIGHT}`, '绿橙棱在橙蓝槽里\n先转体把它放右前方，做“去右”把原来的棱取出\n再对齐，选择“去右”或“去左”归位', 'The green-orange edge is in the orange-blue slot. Rotate it to front-right. Use the right insertion to eject it, then align it and choose the right or left insertion.', MIDDLE_MISPLACED_SETUP), sceneRot: DOCUMENT_RIGHT_VIEW, caption: text('先取出，再归位', 'Eject, then insert') },
    ],
  },
  {
    id: 'yellow-cross', title: text('顶面十字', 'Top cross'), goal: text('只看顶层四条棱的黄色，不管角块', 'Look only at the four yellow edge stickers, ignoring the corners'),
    paragraphs: [],
    examples: [
      example('横线', 'Line', `U F ${RIGHT} F'`, '转顶层，把两条黄色棱左右横放\n做压，做右公式，做提', 'Turn the top to hold the two yellow edges left to right. Do F, do the right trigger, then do F\'.'),
      example('三点半', 'L shape', `U f ${RIGHT} f'`, '转顶层，让两条黄色棱在前和右\n做双压，做右公式，做双提', 'Turn the top so the yellow edges are at front and right. Do f, do the right trigger, then do f\'.'),
      example('点', 'Dot', `f ${RIGHT} f'`, '先做双压，做右公式，做双提，变成竖线后，再选择“横线”继续', 'First do f, do the right trigger, then do f\' to form a vertical line, then select “Line” to continue', `(f ${RIGHT} f' U F ${RIGHT} F')'`),
    ],
  },
  {
    id: 'yellow-face', title: text('顶面朝向', 'Top-face orientation'), goal: text('保留黄色十字，观察顶角的非黄格和侧面的黄色鱼鳍', 'Keep the yellow cross and inspect the non-yellow top corners and yellow side fins'),
    paragraphs: [],
    examples: [
      example('3灰：右鱼', '3 gray: Right Sune', `U ${RIGHT_SUNE}`, '转顶层把鱼头放左前，F面鱼鳍朝右，再做右鱼公式', 'Turn the top to put the head at front-left, with the fin on the right of the F face, then do right Sune'),
      example('3灰：左鱼', '3 gray: Left Sune', `U' ${LEFT_SUNE}`, '转顶层把鱼头放右前，F面鱼鳍朝左，再做左鱼公式', 'Turn the top to put the head at front-right, with the fin on the left of the F face, then do left Sune'),
      example('2灰：二碰', '2 gray: Touch yellow', `U ${RIGHT_SUNE}`, '先数顶面非黄格，共2格\n左拇指放在前面左上角，转顶层让拇指碰黄，做右鱼公式', 'Count the non-yellow squares on top: two. Place your left thumb at the front face’s upper-left corner. Turn the top until it touches yellow, then do right Sune.', `(${LEFT_SUNE} U2 ${RIGHT_SUNE})' U'`),
      example('4灰：四不碰', '4 gray: Avoid yellow', `U' ${RIGHT_SUNE}`, '先数顶面非黄格，共4格\n左拇指放在前面左上角，转顶层让拇指不碰黄，做右鱼公式', 'Count the non-yellow squares on top: four. Place your left thumb at the front face’s upper-left corner. Turn the top so it does not touch yellow, then do right Sune.', `(${RIGHT_SUNE} U ${RIGHT_SUNE})' U`),
    ],
  },
  {
    id: 'corner-position', title: text('角位置', 'Position the corners'), goal: text('顶面保持全黄，让每个侧面的两个顶角同色', 'Keep the top yellow and match the two top corners on each side'),
    paragraphs: [
      text("先找眼", "First look for headlights"),
    ],
    examples: [
      example('有眼：眼放左', 'Headlights: Hold on the left', `U ${J_ALG}`,
        [CORNER_POSITION_COPY.turnTopForHeadlights.zh, CORNER_POSITION_COPY.applyJ.zh].join(' → '),
        [CORNER_POSITION_COPY.turnTopForHeadlights.en, CORNER_POSITION_COPY.applyJ.en].join(' → '), `(y ${J_ALG})' d`),
      example('无眼：先造眼', 'No headlights: Create a pair', J_ALG,
        CORNER_POSITION_COPY.makeHeadlights.zh, CORNER_POSITION_COPY.makeHeadlights.en, `(${CORNER_POSITION} U2 ${CORNER_POSITION} U2)'`),
    ],
  },
  {
    id: 'edge-position', title: text('棱位置', 'Position the edges'), goal: text('完成最后三条或四条棱，复原整颗魔方', 'Solve the final three or four edges to finish the cube'),
    paragraphs: [],
    examples: [
      { ...example('对色在左', 'Opposite color on the left', `y' ${EDGE_POSITION_LEFT}`, '转体把墙放后 → 右鱼 → 顶层 U → 左鱼 → 转顶层对齐', 'Rotate the cube to put the wall at the back → Right Sune → U → Left Sune → Align the top'), caption: text('右鱼 → U → 左鱼', 'Right Sune → U → left Sune') },
      { ...example('对色在右', 'Opposite color on the right', `y' ${EDGE_POSITION_RIGHT}`, '转体把墙放后 → 左鱼 → 顶层 U\' → 右鱼 → 转顶层对齐', 'Rotate the cube to put the wall at the back → Left Sune → U\' → Right Sune → Align the top'), caption: text('左鱼 → U\' → 右鱼', 'Left Sune → U\' → right Sune') },
      example('无墙：先造墙', 'No wall: Create a wall', EDGE_POSITION_LEFT, '右鱼 → 顶层 U → 左鱼 → 转顶层对齐', 'Right Sune → U → Left Sune → Align the top', `(${EDGE_POSITION_LEFT} y' ${EDGE_POSITION_LEFT} y)'`),
    ],
  },
];
