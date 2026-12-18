import { bilingual as t } from '../components/course-template/studio/studio-model';
import { blank, card, cue, gallery, group, guidedCard, observe, stickers } from './cross-gallery';

const detour = t('如果先转到顶层呢？', 'What if we go up first?');

const detourAnchor = (kind: 'opening' | 'pause', fraction: number) => ({
  sceneId: 'technique-replace-detour-main', kind, move: kind === 'opening' ? 0 : 1, fraction,
});

export const replacement = gallery('replace', t('替换', 'Replacement'),
  t('如果有多个底面块，它们的相对位置不一定正确。将其中一个作为参考块，用非底面块替换非参考的底面块。',
    'When several white edges face down, their relative positions may be incorrect. Choose one as a reference, then replace another bottom edge with a white edge that is not facing down.'), [
    guidedCard(205, "F D' F' R", "R' F D F'",
      t('选蓝作参考块，用绿替换红。', 'Use blue as the reference and replace red with green.'),
      [
        observe(['R1', 'B1'], '白红棱和白蓝棱都是底面块', 'The white-red and white-blue edges are both bottom edges'),
        observe(['R1', 'B1'], '但是它们的相对位置不正确', 'But their relative positions are incorrect'),
        observe(['B1'], '选其一作为参考块，这里选蓝', 'Pick one as the reference. Here we choose blue'),
        observe(['L1'], '白橙块只需一步就能复原，顺带将白绿变为好块', 'One move solves white-orange and turns white-green into a good edge'),
      ], {
        teachingCues: [
          { kind: 'callout', id: 'demo-pause-1', start: 1, end: 2, targetStickers: [stickers.green],
            message: t('白绿成为好块，复原白绿，替换白红', 'White-green is now a good edge. Solve it to replace white-red') },
          { kind: 'callout', id: 'demo-pause-2', start: 3, end: 4, targetStickers: [stickers.red],
            message: t('原先的底面块白红被替换出来', 'White-red has been pushed out of its spot on the bottom') },
        ],
        observationPauses: [
          { beforeMove: 1, durationMs: 3000 },
          { beforeMove: 2, durationMs: 3000 },
        ],
      }),
    guidedCard(207, "F D' R' F' R", "R' F R D F'",
      t('橙和蓝一起作参考块，用绿替换红。', 'Use orange and blue together as references and replace red with green.'),
      [
        { targetStickers: ["R1","L1","B1"],
          message: t("三个底面块，橙和蓝的相对位置正确，一起作参考块", "Three bottom edges. Orange and blue are in the right order, so use both as references"),
          position: { tail: "top", x: 0.6688414228723404, y: 0.8077227004030918 } },
        { targetStickers: ["L1","B1"],
          message: t("白红占据了白绿的位置，用白绿替换白红", "White-red is in the spot for white-green. Replace it with white-green"),
          position: { tail: "top", x: 0.4015957446808511, y: 0.8502758918924535 } },
      ], {
        teachingCues: [
          { kind: 'callout', id: "demo-pause-1", start: 1, end: 2, targetStickers: ["U7"],
            message: t("暂时移开橙，绿就能转到前面替换红", "Move orange aside so green can replace red at the front"),
            position: { tail: "bottom", x: 0.7615525265957447, y: 0.33344252566073806 } },
          { kind: 'callout', id: "demo-pause-2", start: 3, end: 4, targetStickers: ["U3"],
            message: t("红已换出，接着复原橙", "Red is out. Now put orange back") },
          { kind: 'callout', id: "demo-pause-3", start: 5, end: 6, targetStickers: ["U5"],
            message: t("最后剩下白红单独复原即可", "Only white-red is left. Solve it on its own"),
            position: { tail: "bottom", x: 0.2446808510638298, y: 0.42120848310754655 } },
        ],
        observationPauses: [
          { beforeMove: 1, durationMs: 3000 },
          { beforeMove: 2, durationMs: 3000 },
          { beforeMove: 3, durationMs: 3000 },
        ],
      }),
    guidedCard('replace-detour', "B R' F' D2 U' R", "R' U D2 F R B'",
      t('反例：绿是唯一的底面块，却用蓝把它替换出来。', 'Counterexample: Blue replaces green even though green is the only edge with white facing down.'),
      [
        { targetStickers: ['F1'],
          message: t('绿是底面块，可以作为参考块', 'Green is a bottom edge, so we can use it as the reference'),
          position: { tail: 'top', x: 0.6902011303191489, y: 0.8174883254030918 },
          timing: { start: detourAnchor('opening', 0), end: detourAnchor('opening', 0.5) } },
      ], {
        openingCalloutMs: 8000,
        teachingCues: [
          { kind: 'callout', id: 'demo-pause-1', start: 1, end: 2, targetStickers: [stickers.green],
            message: t('蓝成为了新的底面块，以蓝作为参考块', 'Blue is now on the bottom. Use it as the reference'),
            timing: { start: detourAnchor('pause', 0), end: detourAnchor('pause', 1 / 3) },
            position: { tail: 'top', x: 0.6781499335106383, y: 0.8068500275307513 } },
          { kind: 'callout', id: 'demo-pause-4', start: 5, end: 6, targetStickers: [stickers.green],
            message: t('剩下的绿棱和橙棱可以 2 步还原', 'Solve the remaining green and orange edges in two moves'),
            position: { tail: 'bottom', x: 0.6914893617021276, y: 0.26695316395861035 } },
          { kind: 'callout', id: '69d650ed-3fc7-4e34-945d-e9c136fb0585', start: 0, end: 1, targetStickers: [],
            message: t('现在给出用蓝替换绿，蓝作为参考块的另解', 'Now try replacing green with blue and using blue as the reference'),
            timing: { start: detourAnchor('opening', 0.5), end: detourAnchor('opening', 1) },
            position: { tail: 'top', x: 0.5770861037234043, y: 0.7962117296584109 } },
          { kind: 'callout', id: '8e659e67-89fe-4b53-96c9-15b10b97085b', start: 1, end: 2, targetStickers: [],
            message: t('可以发现此时红绿的相对位置正确（V形）', 'Red and green are now in the correct relative positions (V shape)'),
            timing: { start: detourAnchor('pause', 1 / 3), end: detourAnchor('pause', 2 / 3) },
            position: { tail: 'top', x: 0.5824468085106383, y: 0.7908992686170212 } },
          { kind: 'callout', id: '7ef080e6-f50e-4684-b7f5-d4779624c4d2', start: 1, end: 2, targetStickers: [],
            message: t('这些都是决定替换参考块时设计好的', 'We planned all of this when we decided to switch reference edges'),
            timing: { start: detourAnchor('pause', 2 / 3), end: detourAnchor('pause', 1) },
            position: { tail: 'top', x: 0.5691073803191489, y: 0.8121691764669215 } },
        ],
        observationPauses: [
          { beforeMove: 1, durationMs: 9000 },
          { beforeMove: 4, durationMs: 3000 },
        ],
      }),
  ], t('替换', 'replace'));

export const down = gallery('down', t('往下放，坏变好', 'Move down and turn bad edges good'),
  t('尽量让白棱靠近底面。转动前也看看其他白棱，能否顺手把坏块变成好块？',
    'Move white edges toward the bottom when possible. Before turning, check whether the same move can turn a bad edge into a good one.'), [
    ...group(t('正例', 'Examples'),
      card(209, "D R D'", "D R'",
        t("绿、橙、蓝的顺序已经正确。用 D 把空位转到右边，白红棱就能直接落下。",
          'Green, orange and blue are in order. D brings the empty slot to the right so red can go straight down.'),
        cue(1, 'red', "右边空出来了，用 R' 放下红", "The right slot is open for R'"),
        { label: detour, moves: "R U R' F2", note: t("R 把红送到顶层，还带走了绿。要先用 U 移开红，再用 R' 放回绿，最后用 F2 放下红。",
          "R lifts red to the top and displaces green. U clears red, R' restores green and F2 brings red down."),
          pause: cue(1, 'red', '红离底面更远了，绿也被带走了', 'Red moved farther away and green was displaced') }),
      card(213, "R D' F", "F' D R'",
        t("绿在底层，白格朝前。F' 把它带到中层，D 把它该去的空位转到右边，R' 再放下绿。",
          "Green is on the bottom with white facing front. F' brings it to the middle, D moves its slot to the right and R' inserts it."),
        cue(1, 'green', '绿已经变成好块，转底层把空位对准它', 'Green is now good. Turn the bottom to line up its slot'),
        { label: detour, moves: "F2 U' R' F R", note: t("F2 把绿送到了顶层，白格仍朝侧面。还要用 U' 调整位置，再借右面把它带到中层。",
          "F2 lifts green to the top with white still facing sideways. It takes U' and a right turn to bring it to the middle."),
          pause: cue(1, 'green', '转了半圈，绿还是坏块', 'Green is still a bad edge after the half turn') }),
      card(217, "R D' F'", "F D R'",
        t("绿的白格朝前。用 F 把它转到右前方，再用 D 把空位移到右边，最后用 R' 放下绿。",
          "White faces front on the green edge. F moves it to the front right. D lines up its slot and R' inserts it."),
        cue(1, 'green', '绿从顶层来到中层，只差对准空位', 'Green is in the middle. Line up the empty slot next'))),
    ...group(t('反例', 'Counterexamples'),
      guidedCard(211, "F' R2 U F", "F' U' R2 F",
        t('先把绿送到顶层，让 R2 一步放下绿、带回红。',
          'Lift green so R2 can solve it and bring red to the front.'),
        [
          observe([stickers.orange], '从上往下看，绿要在橙的顺时针方向，也就是右边', 'Looking down, green belongs one step clockwise from orange, on the right'),
          observe(['F1'], '直接放下绿，会占了红的位置', "Dropping green straight down would take red's spot"),
          observe(['R1'], '直接放下红，又会把橙带走', 'Dropping red at the back would displace orange'),
        ], { pauses: [
          cue(1, 'green', "F' 把绿送到顶层，再用 U' 对准右边的空位", "F' lifts green. U' lines it up over the right slot"),
          cue(2, 'red', '看右后方的红，R2 放下绿时会把它带到哪儿？',
            'Watch red at the back right. Where will R2 take it as green goes down?'),
          cue(3, 'red', 'R2 放下绿，把红迁移到右前方，接 F 就能放下', 'R2 solves green and relocates red to the front right for F'),
        ] }),
      guidedCard(215, "R B R' U F2", "F2 U' R B' R'",
        t('橙虽然回到顶层，红却能一步归位。', 'Lifting orange lets us solve red in one move.'),
        [
          observe(['L1'], '橙在底层，白格朝前，是个坏块', 'Orange is on the bottom with white facing forward, so it is a bad edge'),
          observe(['R1'], '红就在正上方，转 F2 可以直接放下', 'Red is directly above its slot. F2 solves it'),
        ], { pauses: [
          cue(1, 'orange', "只剩橙了，用 U' 把它移到右上方", "Only orange remains. Move it to the top right with U'"),
          cue(2, 'orange', '橙要去后面，转 R 把它带到右后方', 'Orange belongs at the back. R takes it to the back right'),
          cue(3, 'green', "绿暂时藏在前面，转 B' 放下橙就不会碰到它", "Green is tucked away in front, clear of B' as orange goes down"),
          cue(4, 'green', "橙已归位，转 R' 把绿送回去", "Orange is in place. R' restores green"),
        ] }),
      guidedCard(219, "R' L' F' D' L'", 'L D F L R',
        t('让蓝暂时变坏，放下红时再顺手把它变好。',
          'Let blue turn bad for a moment. Solving red will make it good again.'),
        [
          observe(['B1'], '如果先放下红，左前方的蓝就会被带到顶层', 'Solving red first would send blue from the front left to the top'),
          observe(['B1'], '先用 L 把蓝带到底层，让它能跟着 D 一起转', 'Bring blue down with L so it can move with the bottom layer'),
        ], { pauses: [
          cue(1, 'blue', '蓝暂时变坏了，转 D 把橙送到后面，蓝就来到前面',
            'Blue is a bad edge for now. D takes orange to the back and blue to the front'),
          cue(2, 'blue', '看前下方的蓝，转 F 放下红时，蓝会去哪儿？',
            'Watch blue at the bottom front. Where will F take it as red goes down?'),
          cue(3, 'blue', '蓝回到中层，白格朝前，转 L 就能放下', 'Blue is back in the middle with white facing forward. L solves it'),
          cue(4, 'green', '最后转 R，把绿放到蓝的对面', 'Finish with R to place green opposite blue'),
        ] }),
      guidedCard(221, "L' R F D F2 R", "R' F2 D' F' R' L",
        t('把三条棱集中到前面，一步放下红，把绿和蓝都变成好块。',
          'Bring three edges to the front so one turn solves red and makes both green and blue good.'),
        [
          observe(['R1', 'F1'], "用 R' 把红变成好块，绿却会变成坏块", "R' turns red into a good edge but makes green a bad one"),
        ], { pauses: [
          cue(1, 'blue', '用 F2 把蓝移到上方，给绿腾出前下方的位置',
            'F2 lifts blue to make room for green at the bottom front'),
          cue(2, 'green', "红已在左前方，转 D' 把绿移到蓝的下方", "Red is at the front left. D' brings green directly below blue"),
          cue(3, 'red', "看前面的三条棱，转 F' 放下红时，绿和蓝会去哪儿？",
            "Watch all three front edges. Where will green and blue go when F' solves red?"),
          cue(4, 'green', "绿和蓝都变成了好块，先用 R' 放下右边的绿",
            "Both edges are good now. Use R' to solve green on the right"),
          cue(5, 'blue', '再用 L 放下左边的蓝，正好和绿相对', 'L puts blue on the left, opposite green'),
        ] })),
  ]);

export const independentEdges = gallery('independent', t('独立', 'Independent moves'),
  t('还原一条白棱时，其他白棱从头到尾都不动。观察时可以先把这条棱的解法单独想好。',
    'An independent solution moves one white edge without disturbing the others at any point. You can plan that edge separately during inspection.'), [
    card('one-right', 'R', "R'"),
    card('one-front', 'F2', 'F2'),
    card('top-front', "F2 U'", 'U F2', t('前面有空位，先在顶层把红移到空位正上方。', 'The front slot is open. Move red directly above it.'),
      cue(1, 'red', '用 F2 放下红，另外三条白棱都不动', 'F2 brings red down without moving the other three')),
    card('top-right', 'R2 U', "U' R2"),
    card('both-sides', "L' R", "R' L", t('绿在右面，蓝在左面。两步互不影响，先做哪条都可以。',
      'Green is on the right and blue on the left. Each turn moves only one of them, so either can go first.'),
      undefined, { label: t('交换还原顺序', 'Swap the order'), moves: "L R'", note: blank }),
  ]);

const hide = t('先藏起一条棱，给另一条让路。再把另一条移到目标位置，最后把藏起的棱放回。基本形式中，第一步和第三步互为逆转动。',
  'Hide one edge to make room, move the other into place, then bring the hidden edge back. In the basic cases the last turn undoes the first.');
const repeat = "R' F R D";
const reverse = "D' R' F' R";
export const hideMoveUndo = gallery('hide', t('藏移回', 'Hide, move, undo'), hide, [
    ...group(t('基本形式', 'Basic cases'),
      guidedCard(223, "R' F' R", "R' F R",
        t('藏绿，移红，再放回绿。', 'Hide green, insert red, then restore green.'),
        [observe([stickers.green], "藏，R' 把绿藏到后面，红从顶层到中层变成好块", "Hide green at the back with R'. Red becomes a good edge in the middle")], {
          pauses: [
            cue(1, 'red', '移，用 F 把红放到橙的对面', 'Move red opposite orange with F'),
            cue(2, 'green', "回，用 R 撤销第一步 R'，把绿放回右边", "Undo R' with R to restore green on the right"),
          ],
          supplement: { label: t('先移开红会怎样？', 'What if red moves first?'), moves: "U R U' R' F",
            note: t("U 先移开红，R 只带走了绿。接着要用 U' 找回红，再用 R' 放回绿，多走了两步。",
              "U moves red away, so R only displaces green. Bringing red back with U' and restoring green with R' costs two extra moves.") },
        }),
      guidedCard(225, "L F L'", "L F' L'",
        t('藏蓝，移红，再放回蓝。', 'Hide blue, insert red, then restore blue.'),
        [observe([stickers.blue], '藏，L 把蓝藏到后面，把红带到左前方', 'Hide blue at the back with L, bringing red to the front left')], {
          pauses: [
            cue(1, 'red', "移，用 F' 把红放到橙的对面", "Move red opposite orange with F'"),
            cue(2, 'blue', "回，用 L' 反向转回，把蓝放回左边", "Undo L with L' to restore blue on the left"),
          ],
          supplement: { label: t('改用双层转动', 'Use wide turns'), moves: "r U' r'",
            note: t("试试让左手不动，改转右边两层。最后白心回到底面，白红也一起归位。",
              "Keep your left hand still and turn the two right layers instead. The white center and white–red return together."),
            pause: cue(1, 'red', '白心暂时朝前，把红从左上转到前上', 'White faces front for now. Move red from the upper left to the top front') },
        }),
      guidedCard(227, "R B R'", "R B' R'",
        t('藏绿，移橙，再放回绿。', 'Hide green, insert orange, then restore green.'),
        [observe([stickers.green], '藏，R 把绿藏到前面，把橙带到右后方', 'Hide green in front with R, bringing orange to the back right')], {
          pauses: [
            cue(1, 'orange', "移，用 B' 把橙放到红的对面", "Move orange opposite red with B'"),
            cue(2, 'green', "回，用 R' 把绿放回右边", "Undo R with R' to restore green on the right"),
          ],
        }),
      guidedCard(229, "L' B' L", "L' B L",
        t("L' 把蓝藏到前面，给橙让路。B 放下橙后，L 就能放回蓝。",
          "L' hides blue in front to make room for orange. B inserts orange and L restores blue."),
        [observe([stickers.blue], "藏，L' 把蓝藏到前面，把橙带到左后方", "Hide blue in front with L', bringing orange to the back left")], {
          pauses: [
            cue(1, 'orange', '移，用 B 把橙放到红的对面', 'Move orange opposite red with B'),
            cue(2, 'blue', "回，用 L 把蓝放回左边", "Undo L' with L to restore blue on the left"),
          ],
        }),
      guidedCard(265, "F R F'", "F R' F'",
        t('暂时移开红，给绿让路。', 'Move red aside briefly to make room for green.'),
        [observe([stickers.red], '藏，F 把红藏到左边，正上方的绿转到右边', 'Hide red on the left with F. Green turns from above it to the right')], {
          pauses: [
            cue(1, 'green', "移，用 R' 把绿放到蓝的对面", "Move green opposite blue with R'"),
            cue(2, 'red', "回，用 F' 把红放回前面", "Undo F with F' to restore red in front"),
          ],
        })),
    ...group(t('变形', 'Variations'),
      guidedCard(231, "R2 F' R", "R' F R2",
        t('绿从中层出发，藏到顶层后要转半圈才能落下。', 'Green starts in the middle. Once hidden on top, it needs a half turn to come down.'),
        [observe([stickers.green], "藏，R' 把右后方的绿藏到顶层，把红带到前面", "R' hides green on top and brings red to the front")], {
          pauses: [
            cue(1, 'red', "移，先用 F 放下红，免得下一步把它带走", "Move red into place with F before R2 can carry it away"),
            cue(2, 'green', "回，绿在顶层，用 R2 转半圈放下", "Use R2 to bring green down from the top"),
          ],
        }),
      guidedCard(233, "R2 B R'", "R B' R2",
        t('绿从中层出发，藏到顶层后要转半圈才能落下。', 'Green starts in the middle. Once hidden on top, it needs a half turn to come down.'),
        [observe([stickers.green], "藏，R 把右前方的绿藏到顶层，把橙带到后面", "R hides green on top and takes orange to the back")], {
          pauses: [
            cue(1, 'orange', "移，先用 B' 放下橙，免得下一步把它带走", "Move orange into place with B' before R2 can carry it away"),
            cue(2, 'green', "回，绿在顶层，用 R2 转半圈放下", "Use R2 to bring green down from the top"),
          ],
        }),
      guidedCard(235, "L2 F L'", "L F' L2",
        t('蓝从中层出发，藏到顶层后要转半圈才能落下。', 'Blue starts in the middle. Once hidden on top, it needs a half turn to come down.'),
        [observe([stickers.blue], "藏，L 把左后方的蓝藏到顶层，把红带到前面", "L hides blue on top and brings red to the front")], {
          pauses: [
            cue(1, 'red', "移，先用 F' 放下红，免得下一步把它带走", "Move red into place with F' before L2 can carry it away"),
            cue(2, 'blue', "回，蓝在顶层，用 L2 转半圈放下", "Use L2 to bring blue down from the top"),
          ],
        }),
      guidedCard(237, "L2 B' L", "L' B L2",
        t('蓝从中层出发，藏到顶层后要转半圈才能落下。', 'Blue starts in the middle. Once hidden on top, it needs a half turn to come down.'),
        [observe([stickers.blue], "藏，L' 把左前方的蓝藏到顶层，把橙带到后面", "L' hides blue on top and takes orange to the back")], {
          pauses: [
            cue(1, 'orange', "移，先用 B 放下橙，免得下一步把它带走", "Move orange into place with B before L2 can carry it away"),
            cue(2, 'blue', "回，蓝在顶层，用 L2 转半圈放下", "Use L2 to bring blue down from the top"),
          ],
        })),
    ...group(t('综合应用', 'Combined techniques'),
      guidedCard(239, "L' R D' R' F' R", "R' F R D R' L",
        t('保持红橙相对，用藏移回把蓝绿摆成跷跷板。', 'Keep red opposite orange and set up a blue–green seesaw.'),
        [observe([stickers.red, stickers.orange], '红橙已经相对，接下来要让蓝绿也能分别落在两边', 'Red and orange are opposite. How can we set up blue and green on opposite sides?'),
          observe([stickers.orange], "藏，R' 把橙藏到后面，绿暂时落到底层", "Hide orange at the back with R'. Green drops to the bottom for now")], {
          pauses: [
            cue(1, 'blue', '移，F 把蓝从底层移到左前方', 'Move blue from the bottom to the front left with F'),
            cue(2, 'orange', '回，R 放回橙，同时把绿带到右前方', 'Restore orange with R, bringing green to the front right'),
            cue(3, 'green', '红橙仍然相对，蓝绿已经摆成了跷跷板', 'Red and orange are still opposite. Blue and green now form a seesaw'),
            cue(4, 'blue', "D 把空位转到左右两边，用 R' 和 L 放下绿和蓝", "D opens the right and left slots. Insert green with R' and blue with L"),
          ],
        }),
      guidedCard(241, "R D2 R' F' R", "R' F R D2 R'",
        t('先用藏移回放好橙，再单独处理绿。', 'Use the basic sequence for orange, then solve green separately.'),
        [observe([stickers.green], '先不看绿，剩下的就是最基本的藏移回', 'Ignore green for now. The other edges form a basic case'),
          observe([stickers.blue], "藏，R' 把蓝藏到后面，给橙让路", "Hide blue at the back with R' to make room for orange")], {
          pauses: [
            cue(1, 'orange', '移，F 把橙放在红的对面', 'Move orange opposite red with F'),
            cue(2, 'blue', '回，R 放回蓝，前三条棱的相对位置就对了', 'Restore blue with R to put the first three edges in order'),
            cue(3, 'green', "现在看绿，用 D2 把空位转到右边，再用 R' 放下绿", "Now look at green. Bring the gap to the right with D2 and insert green with R'"),
          ],
        }),
      { ...guidedCard(243, [reverse, reverse].join(' '), [repeat, repeat].join('\n'),
        t('连续两次藏移回，先放橙，再放绿。', 'Use the sequence twice, first for orange and then for green.'),
        [observe([stickers.orange], "先不看绿，用 R' F R 藏蓝、放橙、还原蓝", "Set green aside. Use R' F R to hide blue, insert orange and restore blue")], {
          pauses: [
            cue(3, 'green', '绿到了右上方，用 D 把它的空位转到前面', 'Green is at the top right. Turn D to bring its slot to the front'),
            cue(4, 'orange', "又是基本形，用 R' F R 藏橙、放绿、还原橙", "Same pattern again. Use R' F R to hide orange, insert green and restore orange"),
            cue(7, 'green', '四条棱的顺序对了，最后用 D 对齐侧面中心', 'The edges are in order. Turn D to match the side centers'),
          ],
        }), focus: { centers: 'all', wings: ['w'] } },
      { ...guidedCard(245, [reverse, reverse, reverse].join(' '), [repeat, repeat, repeat].join('\n'),
        t('这 12 步用来练习识别三次藏移回，实战中还有更短的解法。',
          'This 12-move drill helps you spot the pattern three times. Shorter solutions exist.'),
        [observe([stickers.blue], "第一轮，R' F R 藏红、放蓝、还原红", "First round. Use R' F R to hide red, insert blue and restore red")], {
          pauses: [
            cue(3, 'orange', '橙到了右上方，转 D 把橙的空位移到前面', 'Orange is at the top right. Turn D to bring its slot to the front'),
            cue(4, 'blue', "第二轮，R' F R 藏蓝、放橙、还原蓝", "Second round. Use R' F R to hide blue, insert orange and restore blue"),
            cue(7, 'green', '轮到绿了，再转 D 把绿的空位移到前面', 'Green is next. Turn D again to bring its slot to the front'),
            cue(8, 'orange', "第三轮，R' F R 藏橙、放绿、还原橙", "Third round. Use R' F R to hide orange, insert green and restore orange"),
            cue(11, 'green', '最后用 D 对齐四个侧面中心', 'Finish with D to match all four side centers'),
          ],
        }), focus: { centers: 'all', wings: ['w'] } }),
  ]);

export const relocation = gallery('relocate', t('迁移', 'Relocation'),
  t('先想好每条棱要去哪里。还原一条棱时，顺便把另一条棱带到更合适的位置，且不改变它的好坏属性，这就是迁移。',
    'Plan where each edge belongs. A relocation solves one edge while carrying another to a better position without changing whether it is good or bad.'), [
    guidedCard(247, "F' R2", 'R2 F',
      t('放下绿的同时，把红从后面迁移到前面。', 'Solve green and carry red from back to front.'),
      [observe([stickers.orange, stickers.blue], '橙和蓝已归位，绿和红各该去哪里？', 'Orange and blue are in place. Where do green and red belong?'),
        observe([stickers.green], '绿要在蓝的对面，转 R2 就能放到右边', 'Green belongs opposite blue. R2 puts it on the right'),
        observe([stickers.red], '红要在橙的对面，正好能搭这一步来到前面', 'Red belongs opposite orange. The same turn can carry it to the front')], {
        pauses: [cue(1, 'red', 'R2 放下绿，把红迁移到右前方，用 F 放下红', 'R2 solved green and relocated red to the front right. Insert red with F')],
      }),
    guidedCard(249, "L' F2 R2", 'R2 F2 L',
      t('连续两次迁移，把蓝从右后方送到左前方。', 'Relocate blue twice, from the back right to the front left.'),
      [observe([stickers.blue], '蓝要去左边，先借右面转到前面，再借前面转到左边', 'Blue belongs on the left. Use the right face to reach the front, then the front face to reach the left')], {
        pauses: [
          cue(1, 'blue', '第一次迁移，R2 放下绿，把蓝从右后带到右前', 'First relocation. R2 inserts green and carries blue from back right to front right'),
          cue(2, 'blue', '第二次迁移，F2 放下红，把蓝带到左前，用 L 放下', 'Second relocation. F2 inserts red and takes blue to the front left for L'),
        ],
      }),
    guidedCard(263, "F' R2 U R'", "R U' R2 F",
      t('先用两步摆出第一个案例。', 'Use two setup moves to recreate the first case.'),
      [observe([stickers.red], '准备迁移，先用 R 把红带到右后方', 'Prepare the relocation. Turn R to put red at the back right')], {
        pauses: [
          cue(1, 'green', "用 U' 把绿送到右上方，让它能和红一起转", "Bring green to the top right with U' so it can turn with red"),
          cue(2, 'red', '回到第一例，R2 放下绿，同时把红迁移到前面', 'Just like the first case. R2 solves green and relocates red to the front'),
          cue(3, 'red', '用 F 把红放在橙的对面', 'Insert red opposite orange with F'),
        ],
        supplement: { label: t('先放红', 'Insert red first'), moves: "R' U' F R2",
        note: t('红从右前方放下，绿留在顶层等最后一步。', 'Insert red from the front right and leave green on top for the last turn.'),
        pause: cue(1, 'green', '先把绿移到右面，放红时就不会带走绿', 'Move green to the right so F leaves it on top') },
      }),
    guidedCard(251, "R B R2 F'", "F R2 B' R'",
      t('先把橙带到右面，再借 R2 迁移到后面。', 'Get orange onto the right face, then relocate it to the back with R2.'),
      [observe([stickers.orange], '橙要去后面，先用 F 放下红，顺便把橙带到右前方', 'Orange belongs at the back. Insert red with F to bring orange to the front right')], {
        pauses: [
          cue(1, 'orange', '现在可以迁移了，R2 把橙送到后面，绿转到前面', 'Relocate with R2. Orange goes to the back and green comes to the front'),
          cue(2, 'orange', "先用 B' 放下橙，接着转 R' 就只会放下绿", "Insert orange with B' so R' can solve green without disturbing orange"),
        ],
      }),
    guidedCard(253, "F' R2 B R'", "R B' R2 F",
      t('放好橙，同时让红和绿摆成基本的迁移形态。', 'Solve orange while setting up the basic red–green relocation.'),
      [observe([stickers.orange], '用 R 把橙带到右后方，让绿停在右上方', 'R takes orange to the back right and parks green at the top right')], {
        pauses: [
          cue(1, 'red', "用 B' 放下橙，把红带到右后方，准备迁移", "B' solves orange and takes red to the back right for relocation"),
          cue(2, 'green', '又是第一例，R2 放下绿，把红迁移到前面', 'Same as the first case. R2 inserts green and relocates red to the front'),
          cue(3, 'red', '红到了右前方，用 F 放下', 'Red is at the front right. Insert it with F'),
        ],
      }),
  ]);
