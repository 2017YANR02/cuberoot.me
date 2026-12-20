import { FTO_TOP_VIEW as topView } from '@/lib/fto-eif-image';
import type { Demo, Phase, Text } from '../components/course-template/lesson';
import { bilingual as t, sectionFromDemo, type StudioChapter } from '../components/course-template/studio/studio-model';

// The source checker replays the actual lesson timeline, including setup cuts.
// Keep the printed case code at the start of each phase label.
function example(code: string, moves: string, title: Text, note: Text, options: Pick<Phase, 'setup' | 'ftoFocusStickers'> = {}): Phase {
  const label = t(code + '  ' + title.zh, code + '  ' + title.en);
  return { title: label, moves, note, showAlg: true, stageTitle: { label, showOnCube: false }, ...options };
}
function lesson(set: NonNullable<Demo['ftoSet']>, title: Text, intro: Text, setup: string, phases: Phase[], id: string = set) {
  return sectionFromDemo(id, {
    title, intro, setup, phases, ftoSet: set, focus: {}, sceneRot: id === 'colbt' ? topView : undefined,
  }, {
    captionMode: 'steps', showPhaseMarkers: true,
    links: [{ href: '/alg/fto/' + set, label: t('练习 ' + set.toUpperCase() + ' 公式', 'Practice ' + set.toUpperCase()) }],
  });
}

const choice = "L F L R' L' R F' L'";
const paired = "L R' L' R U' R U R'";
const tee = "R U' R' U";
const fullYellow = "U' R U R L R L'";

// The player follows pieces by home ID. In the shared LBT-12 start, red d2/d7
// occupy f4/d7 and blue e7/e2 occupy e2/f2. The active corner is at f1.
function selection(red: 'd2' | 'd7', blue: 'e7' | 'e2') {
  return { setup: choice, ftoFocusStickers: ['f3', 'f6', 'f8', 'd1', red, blue] as const };
}

export const speedChapter: StudioChapter = {
  id: 'speed', title: t('进阶识别与选式', 'Recognition and algorithm choice'),
  sections: [
    sectionFromDemo('overview', {
      title: t('最后三个角，分两次看还是一次看？', 'One look or two for the last three triples?'),
      intro: t(
        '拼好前两组白角后，先做后二中心（L2C），再补第三角（LBT）。剩下三组可以先用 1LP 配对，再用 TCP 收尾。熟悉以后，认出完整情况就能用 1L3T 一次做完。图中黄面已经全黄，侧面还差一步。',
        'With two white triples built, finish the last two centers (L2C), then the last bottom triple (LBT). For the last three triples, pair with 1LP and finish with TCP, or recognize the whole case and use 1L3T. Here the yellow face is complete but the sides still need an algorithm.',
      ),
      setup: fullYellow, focus: {}, sceneRot: topView, phases: [],
    }, { kind: 'comparison', after: { setup: '', focus: {}, sceneRot: topView } }),
    lesson('l2c', t('后二中心，先变成 4-2', 'L2C, make a 4-2 split'), t(
      '图上方的六边形是灰面，下方是绿面。每面有三个棱块和三个中心块。先看棱块，再看相邻的中心块。以下两段连着做。',
      'The upper hexagon is the grey face, the lower one green. Each has three edges and three centers. Read the edges first, then the centers next to them. Play these two phases in sequence.',
    ), "R F R' F R F' R' F R F' R'", [
      example('21-02', "R F R' F' R F R' F'", t('把少数色拼到一起', 'Join the minority colors'), t(
        '绿面有两条绿棱，灰面有一条。把同一组四步做两遍。做完后，每面各有四块本色，两块异色紧挨着。',
        'Two green edges are on the green face and one on grey. Repeat the four turns twice. Each face now has four matching pieces and two adjacent pieces of the other color.',
      )),
      example('42-03', "R F' R'", t('用外侧棱色选收尾式', 'Check the outside edge stickers'), t(
        '对照公式图，上图外缘从左上顺时针读到红、黄、黄，下图为红、蓝、紫。做完三步，检查两个六边形都同色，前面拼好的两组白角也还在。',
        'Read clockwise from the upper left on each diagram. The outer stickers are red, yellow, yellow above and red, blue, purple below. After three moves, check both solid hexagons and the two earlier white triples.',
      )),
    ]),
    lesson('lbt', t('第三角，四种搭配选一种', 'LBT, four ways to choose a pair'), t(
      '黄顶红前。目标角要配一红一蓝，手里各有两块，能组成四对。点下面任一题号回到同一局面。画面只保留目标角、选中的两块和黄棱的颜色。先试自己最熟、换手少的那对。',
      'Hold yellow up and red in front. The corner needs one red and one blue triangle. Two of each give four choices. Each heading restarts the same position. Only the target corner, the selected centers and the yellow edges keep their colors. Try a familiar pair with few regrips.',
    ), choice, [
      example('LBT-12', "L F R' L R L' F' L'", t('顶面红，侧面蓝', 'Red on top, blue on the side'), t(
        '先认准黄面上的红块，再找蓝面上的蓝块。跟着这两块走，看看最后怎样夹住白角。这是本例四条路线里步数最少的一条。',
        'Track the red triangle on the yellow face and the blue one on the blue face. Watch them meet the white corner. This is the shortest of these four options.',
      ), { ftoFocusStickers: selection('d2', 'e7').ftoFocusStickers }),
      example('LBT-16', "U' R U R' F' L R' L R L F", t('侧面红，侧面蓝', 'Both on the sides'), t(
        '蓝块不变，这次改用红面上的红块。只换一块，插入前的准备动作也会改变。',
        'Keep the blue triangle and switch to the red one on the red face. Changing a single choice changes the preparation for the insert.',
      ), selection('d7', 'e7')),
      example('LBT-32', "Fw' L' F R U' R' U F' L Fw", t('侧面红，顶面蓝', 'Red on the side, blue on top'), t(
        "保留上例的红块，换成顶面的蓝块。这次先用双层 Fw' 调整位置，最后用 Fw 收回。",
        "Keep the previous red but use the blue on top. Open with the wide turn Fw' and finish with Fw.",
      ), selection('d7', 'e2')),
      example('LBT-40', "F' L R' L R F' R U' R' U F L F", t('顶面红，顶面蓝', 'Both on top'), t(
        '两块都在顶面。比较前面三种做法，遇到自己不顺手的组合可以当场换一对。四个例子只需选一个做。',
        'Both triangles start on top. Compare with the other three. If the grip feels awkward, try another pairing. In a solve, execute just one of the four.',
      ), selection('d2', 'e2')),
    ]),
    lesson('lbt', t('COLBT，顺便处理顶角', 'COLBT, orient the top corners too'), t(
      '仍然拿黄顶红前。选好红蓝两块后，再看三个顶角上的黄色贴片。角块朝向也和图一致时，可以同时完成两个目标。',
      'Keep yellow up and red in front. After choosing red and blue, check the yellow stickers on the top corners. If their orientation also matches, you can do both jobs together.',
    ), "L' R' L R", [
      example('CO-01', "R' L' R L", t('检查三处黄色', 'Check three yellow tips'), t(
        '第三角归位后，三个顶角的黄色都朝顶面。这一步只要求顶角朝向正确，其他情况仍要继续检查中心和角块的排列。',
        'The bottom triple is complete and all three yellow corner stickers face up. In general you still need to check how the centers and corners are permuted.',
      )),
    ], 'colbt'),
    lesson('1lp', t('1LP，数缺几个黄色中心块', '1LP, count missing yellow centers'), t(
      '只看黄色。缺一个中心块就把侧面的黄色中心块拿到前面，缺两个就把它们放到后面。目标是 6c，前面一对黄色在顶面，后面两对翻到侧面。',
      'Track yellow only. With one missing center, hold that yellow center at the front. With two missing, hold them at the back. Aim for 6c, with the front yellow pair on top and the two rear pairs facing out.',
    ), paired + " U' R U R'", [
      example('1', "R U' R' U", t('黄面完整也能做配对', 'Start from a solid yellow face'), t(
        '图 1 的三个黄色中心块都在顶面。做一次 H，观察两边各有一对黄色翻到外面。下一节第一例就从这里继续。',
        'All three yellow centers start on top. One H puts two yellow pairs on the sides. Continue from here with the first TCP example.',
      )),
      example('3', "F' U' R U R' F'", t('前面缺一块', 'One missing at the front'), t(
        "看顶面靠近自己的中心位置。原表写 (U') H' U'，换到播放器的 EIF 拿法，前后两次调整都写作 F'。",
        "Look at the center nearest you. The sheet says (U') H' U'. In the EIF player, both adjustments are F'.",
      ), { setup: paired + " F R U' R' U F" }),
      example('6a', "F' R' L R L' F Fo'", t('后面缺两块', 'Two missing at the back'), t(
        '对比 6a 与 6c。两侧都能看到黄色中心块，还要看旁边的角贴片。两边都已经配好时直接进入 TCP。',
        'Compare 6a with 6c. Both have yellow centers on the sides, so check their neighboring corner stickers. If both pairs are complete, move on to TCP.',
      ), { setup: paired + " Fo F' L R' L' R F" }),
    ]),
    lesson('tcp', t('TCP，依次看三个特征', 'TCP, read three clues'), t(
      '看左后、右后、前方三组角和中心是否同色。零组或三组同色记“偶”，一组记“奇”。再找蓝色中心块在顶面左边、右边，还是已经在前面（无）。最后看左右侧哪边的角块和邻块连色，记左、右或无。',
      'Compare corner and center colors at back left, back right and front. Zero or three matches mean even, one means odd. Find the blue center on the upper left, upper right or already in front (none). Finally read the matching side as left, right or none.',
    ), paired, [
      example('Ts0', 'H S', t('偶无无', 'Even, none, none'), t(
        '三组都连色，蓝色中心块在前面，两侧都没有连色。做完 H，再做 S，检查八个面。',
        'All three pairs match. Blue is already in front and neither side matches. Play H then S and check all eight faces.',
      )),
      example('Tc+', "H'", t('偶右右', 'Even, right, right'), t(
        "三组都连色。蓝色中心块在顶面右边，右侧也连色。这次只用 H' 就能完成。",
        "All three pairs match. The blue center is on the upper right and the right side matches. H' finishes this case.",
      ), { setup: tee }),
      example('Tb+', "Fo Ro U Rw' U' R U Rw R U' R", t('奇无右', 'Odd, none, right'), t(
        '只有一组连色。蓝色中心块已经在前面，右侧连色。与 Ts+ 对照时，别漏看前两块中心的相对位置。',
        'Just one pair matches. Blue is in front and the right side matches. To distinguish this from Ts+, compare the two centers on top.',
      ), { setup: "Fo Ro R' U R' Rw' U' R' U Rw U' Ro' Fo'" }),
    ]),
    lesson('1l3t', t('1L3T，读懂三位名称', '1L3T, read the three symbols'), t(
      '第一位按黄色形状分成 12 组。第二位看中心，s 已归位，c 顺时针归位，a 逆时针归位，b、r、l 分别交换后、右、左两块。第三位看角，0 已归位，+ 顺时针归位，- 逆时针归位。',
      'The first letter picks one of 12 yellow shapes. For centers, s means solved, c and a solve clockwise and anticlockwise, and b, r, l swap the back, right and left pairs. For corners, 0 means solved, + clockwise and - anticlockwise.',
    ), fullYellow, [
      example('Oc+', "L R' L' R' U' R' U", t('全黄，中心和角都顺时针归位', 'Solid yellow, both cycles clockwise'), t(
        '看到满黄先记 O。再看侧面，中心是 c，角是 +。和还原图 Os0 相比，差别都在黄面外侧。',
        'A solid yellow face gives O. The sides show c for centers and + for corners. Compare this with solved Os0. All the differences lie outside the yellow face.',
      )),
      example('Vc+', "R' F' R' L R L' F R L R' L' U' R U", t('形状变成 V', 'Change the shape to V'), t(
        '后面两个黄角翻到侧面，中心和角的排列仍是 c 和 +。只差第一位，就要另选做法。',
        'The two rear yellow tips face out. Center and corner cycles remain c and +. The new first letter calls for a different solution.',
      ), { setup: "U' R' U L R L' R' F' L R' L' R F R" }),
      example('Jr+', "Fo' F L R' L' Rw L R' L' R Rs' F'", t('J 形，右边两中心交换', 'J shape, right center swap'), t(
        '第三位仍是 +。第二位变成 r，对应观察法里的“奇右”。认全三位再开始做。',
        'The last symbol is still +. The second is now r, the odd-right center pattern. Read all three before turning.',
      ), { setup: "Fo' F Rs R' L R L' Rw' L R L' F' Fo" }),
    ]),
    sectionFromDemo('sources', {
      title: t('来源与练习说明', 'Sources and practice notes'), focus: {}, setup: '', phases: [],
      intro: t(
        "第三角选式根据选手实战讲解整理，四选一演示用《FTO-LBT-2026-beta4》前两页的同色块重建。其他例题取自《FTO后二中心公式》《FTO-COLBT》、一图流速通系列（符号体系 2.0、1LP 4.0、TCP 5.0）、Hakuken's TCP、《1L3T 命名系统介绍》、L3T 2.8、1L3T 2026 beta6.2 和 LowCubes。TCP 观察法由 @2017SUNN02 提供。公式详情页底部可核对原式、出处和收尾调整，也能自己输入公式校验。",
        "The four-way example applies a player's selection advice to diagrams on pp. 1–2 of FTO-LBT-2026-beta4. Other sources are FTO后二中心公式, FTO-COLBT, the notation 2.0, 1LP 4.0 and TCP 5.0 sheets, Hakuken's TCP, the 1L3T naming guide, L3T 2.8, 1L3T 2026 beta6.2 and LowCubes. TCP recognition is credited to @2017SUNN02. Open a case for the original algorithms, adjustments and checker.",
      ),
    }, { kind: 'reading', links: [
      { href: '/alg/fto', label: t('打开 FTO 公式库', 'Open the FTO library') },
      { href: '/alg/fto/notation', label: t('对照 CIF 和 EIF 记号', 'Compare CIF and EIF notation') },
      { href: '/alg/fto/tcp/c6', label: t('用 Ts0 试一次校验', 'Check an algorithm for Ts0') },
    ] }),
  ],
};
