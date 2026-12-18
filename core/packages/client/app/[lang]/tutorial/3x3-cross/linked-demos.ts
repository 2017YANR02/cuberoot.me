import { bilingual as t } from '../components/course-template/studio/studio-model';
import { blank, card, cue, gallery, group, guidedCard, observe, stickers } from './cross-gallery';

export const linkedMoves = gallery('link', t('连带', 'Linked moves'),
  t('还原一条白棱时，顺手把另一条坏块变成好块，这就是连带。先看哪两条棱在同一个面上。',
    'A linked move solves one edge while turning a bad edge into a good one. Look for two edges that share a face.'), [
    guidedCard(267, "F' R F", "F' R' F",
      t('放下绿的同时，把红带到中层。', 'Bring red into the middle as you insert green.'),
      [observe([stickers.red, stickers.green], '红和绿都是坏块，先把绿送到右面', 'Both edges are bad. Bring green to the right face first')], {
        pauses: [
          cue(1, 'green', '绿已经是好块了，下一步转右面也会带动红', 'Green is good now. Turning the right face will also move red'),
          cue(2, 'red', "第二步 R' 就是连带，绿归位，红从顶层到中层变成好块", "R' is the link. It solves green and brings red into the middle as a good edge"),
        ],
      }),
    card(269, "R F' R'", "R F R'",
      t('这次先放红，顺带把绿变成好块。', 'This time, insert red first to turn green into a good edge.'),
      cue(1, 'green', "第二步 F 连带，放下红，同时把绿带到中层", "F links the edges. It inserts red and brings green into the middle")),
    card(271, "R' B R", "R' B' R",
      t('橙和绿在后面相遇。', 'Orange and green meet on the back face.'),
      cue(1, 'green', "第二步 B' 连带，把橙放到红的对面，同时把绿带到中层", "B' is the link. It puts orange opposite red and brings green into the middle")),
  ]);

export const reverseLink = gallery('reverse-link', t('逆连带', 'Reverse links'),
  t('还原一条棱时，也可以暂时把另一条好块变成坏块。这样有时能合并转动，让解法更顺手，还能让接下来的第一组 F2L 更容易还原。',
    'Sometimes solving one edge temporarily turns a good edge into a bad one. This can help you combine turns for a smoother solution and make the first F2L pair easier to solve.'), [
    guidedCard(255, "R B R2 F' R", "R' F R R B' R'",
      t('看绿归位时，橙的白格朝哪边。', 'Watch the white sticker on orange as green goes back in.'),
      [observe([stickers.red], '红是坏块，先转右面把它带到中层', 'Red is a bad edge. Turn the right face to bring it into the middle')], {
        pauses: [
          cue(1, 'orange', '放下红，顺带把橙移到右前方', 'Insert red and carry orange to the front right'),
          cue(2, 'green', '绿在右后方，转 R 就能放回底面', 'Green is at the back right. R puts it back on the bottom'),
          cue(3, 'orange', '绿归位了，橙却成了坏块，这就是逆连带', 'Green is back in place, but orange is now a bad edge'),
          cue(4, 'orange', "再转一次 R，橙就能从后面放下，最后再放回绿", "Another R sets up orange for B'. Restore green last"),
        ],
        supplement: {
          label: t('合并两次 R', 'Combine the two R turns'), moves: "R' F R2 B' R'",
          note: t('两次 R 合成 R2，绿最后再归位。', 'Combine the two R turns into R2 and solve green last.'),
          pause: cue(2, 'orange', '直接把橙从右前送到右后，不用在顶层停下', 'Send orange straight from front right to back right without stopping at the top'),
        },
      }),
    guidedCard('reverse-back', "R' F' R2 B R'", "R B' R' R' F R",
      t("两个 R' 可以合成 R2，直接把红送到前面。", "Combine the two R' turns into R2 to carry red straight to the front."),
      [observe([stickers.orange], '先把橙带到右后方，给后面的红让路', 'Bring orange to the back right to make room for red')], {
        pauses: [
          cue(1, 'red', "用 B' 放下橙，红就到了中层", "B' inserts orange and brings red into the middle"),
          cue(2, 'green', "试着用 R' 放回绿，注意右后方的红", "Try restoring green with R'. Watch red at the back right"),
          cue(3, 'red', "第一个 R' 是逆连带，绿归位，红暂时变成坏块", "The first R' is a reverse link. It restores green but temporarily turns red into a bad edge"),
        ],
        supplement: {
          label: t("合并两次 R'", "Combine the two R' turns"), moves: "R B' R2 F R",
          note: t('让红直接从右后方转到右前方。', 'Take red straight from the back right to the front right.'),
        },
      }),
  ]);

export const moreLinks = gallery('more-links', t('更多连带实例', 'More linked moves'),
  t('先找能一起转的两条棱。如果它们还不在同一个面上，想想怎样让它们相遇。',
    'Find two edges you can turn together. If they do not share a face yet, look for a move that brings them together.'), [
    ...group(t('拆开 R2', 'Split R2'),
      guidedCard(257, "F' R U R", "R' U' R' F",
        t("把 R2 拆成两次 R'，中间插入 U'。", "Split R2 into two R' turns with U' in between."),
        [observe([stickers.green], "单独还原绿只需 R2，想带上红就先转一次 R'", "R2 alone solves green. Start with just one R' so red can join in")], {
          pauses: [
            cue(1, 'red', "绿在右前方等着，用 U' 把红送到它上方", "Green waits at the front right. Use U' to bring red above it"),
            cue(2, 'red', "第二次 R' 就能连带，放下绿的同时把红变成好块", "The second R' links the two. It inserts green and turns red into a good edge"),
          ],
        }),
      guidedCard(259, "F' R U' R", "R' U R' F",
        t("同样拆开 R2，这次红从后面来。", "Split R2 again. This time red starts at the back."),
        [observe([stickers.green], "直接 R2 只能放下绿，把它拆成两次 R' 试试", "R2 would solve only green. Try two separate R' turns")], {
          pauses: [
            cue(1, 'red', '红在后面，这次用 U 把它送到绿的上方', 'Red starts at the back. Use U to put it above green'),
            cue(2, 'red', "第二次 R' 连带，绿归位，红到中层，接 F 就能放下", "The second R' solves green and brings red into the middle for F"),
          ],
        })),
    ...group(t('一带二、双重连带、三连带和四连带', 'One-to-two, double, triple and quadruple links'),
      guidedCard(273, "R D L' F'", "F L D' R'",
        t('一带二，放下蓝的同时改变两个坏块。', 'One move inserts blue and fixes two bad edges.'),
        [observe([stickers.green, stickers.orange], '绿和橙都在前面，白格都朝前', 'Both green and orange have white facing front')], {
          pauses: [
            cue(1, 'orange', "F 一带二，蓝归位，橙和绿都变成好块", "F solves blue and turns both orange and green into good edges"),
            cue(2, 'green', '把蓝对面的空位转到右边，留给绿', 'Move the gap opposite blue to the right for green'),
          ],
        }),
      guidedCard(275, "F L D' F' R", "R' F D L' F'",
        t('双重连带，先处理橙和绿，再处理蓝和红。', 'Two links. Pair orange with green, then blue with red.'),
        [observe([stickers.green], "第一组连带，R' 放下橙，把绿从顶层带到中层", "First link. R' inserts orange and brings green from the top to the middle")], {
          pauses: [
            cue(2, 'red', '绿和橙的顺序已对，转底层让红去左边找蓝', 'Green and orange are in order. Turn the bottom to bring red to blue on the left'),
            cue(3, 'blue', "第二组连带，L' 放下蓝，把红从底层带到中层", "Second link. L' inserts blue and brings red from the bottom to the middle"),
          ],
        }),
      guidedCard(277, "L' F' R", "R' F L",
        t('三连带，绿带红，红带蓝。', 'Green sets up red, then red sets up blue.'),
        [observe([stickers.red], "绿带红，R' 放下绿，把红从顶层带到中层", "Green sets up red. R' solves green and brings red into the middle")], {
          pauses: [cue(1, 'blue', "红带蓝，F 放下红，把蓝换到中层，接 L 就能放下", "Red sets up blue. F inserts red and frees blue for L")],
        }),
      guidedCard(279, 'F L B R F', "F' R' B' L' F'",
        t('四连带像多米诺骨牌。四个面都能起手，每个面有两个方向，共八种走法。', 'A four-edge domino chain. Start on any of four side faces, in either direction, for eight ways to build the cross.'),
        [observe([stickers.green], "四条都是坏块，任选一条起手，这里用 F' 把绿变成好块", "All four edges are bad. Pick any one. Here F' turns green into a good edge")], {
          pauses: [
            cue(1, 'orange', "绿带橙，R' 放下绿，把橙带到右后方", "Green sets up orange. R' solves green and brings orange to the back right"),
            cue(2, 'blue', "橙带蓝，B' 放下橙，把蓝带到左后方", "Orange sets up blue. B' solves orange and brings blue to the back left"),
            cue(3, 'red', "蓝带红，L' 放下蓝，把红带到左前方", "Blue sets up red. L' solves blue and brings red to the front left"),
            cue(4, 'red', '红已是好块，放到橙的对面', 'Red is now good. Place it opposite orange'),
          ],
          supplement: {
            label: t('从反方向开始', 'Start in the other direction'), moves: 'F L B R F D2',
            note: t('换个方向，绿先带出红。四条棱的顺序仍然正确，最后需要再对齐中心。',
              'In this direction, green frees red first. The four edges end up in order but need a final adjustment.'),
            pauses: [
              cue(1, 'green', '绿到了左前方，放下绿会带动红', 'Green is at the front left. Inserting it will move red'),
              cue(3, 'blue', '红带出了蓝，接下来用蓝换出橙', 'Red frees blue. Use blue to replace orange next'),
              cue(5, 'orange', '橙在前，要回到后面，底层再转半圈', 'Orange is in front. Turn the bottom halfway to bring it to the back'),
            ],
          },
        })),
  ]);

export const incorrect = gallery('incorrect', t('错误十字', 'Incorrect crosses'),
  t('伪十字只差对齐中心。错误十字的四个白格也都朝下，但棱块顺序不对，怎么转底层都无法全部对齐。找出要交换的两条棱，看看它们相对还是相邻。',
    'A pseudo cross only needs a final adjustment. In an incorrect cross, all four white stickers face down but the edges are out of order. No bottom turn can align them all. Which two edges need to swap? Are they opposite or adjacent?'), [
    guidedCard(281, 'M2 U2 M2', 'M2 U2 M2',
      t('交换相对的红和橙。', 'Swap red and orange across the cube.'),
      [observe(['R1', 'L1'], '以蓝和绿为参考，红和橙的位置反了', 'Use blue and green as references. Red and orange are swapped')], {
        pauses: [
          cue(1, 'red', '中层转半圈，把红和橙一起送到顶层', 'A half turn of the middle slice lifts red and orange together'),
          cue(2, 'orange', '顶层交换了红和橙，再把它们一起带回底面', 'U2 swaps red and orange. Bring them back down together'),
        ],
      }),
    guidedCard(283, "R' D R D' R'", "R D R' D' R",
      t('交换相邻的红和绿。', 'Swap neighboring red and green.'),
      [observe(['R1', 'F1'], '绿应该在红的右边，现在却在左边', 'Green should be to the right of red, but it is on the left')], {
        pauses: [
          cue(1, 'red', '先把红移到中层，再把绿转到右边', 'Park red in the middle and move green to the right'),
          cue(2, 'green', '用红换出绿，让绿暂时离开底层', 'Replace green with red to lift green out of the bottom layer'),
          cue(3, 'red', '把红转回前面，右边就给绿腾出了空位', 'Move red to the front to open the slot on the right for green'),
        ],
      }),
  ]);

export const twoGen = gallery('two-gen', t('二流十字', '2-gen cross'),
  t("流数看解法用了几个不同的面。R、R' 和 R2 都算同一个面。这里的二流十字只用 R 和 D，通常转起来更顺手。右面和底层以外的块都不动，方便预判第一组 F2L。",
    "Count the different faces you turn. R, R' and R2 all count as one face. Our 2-gen crosses use only R and D. These turns often flow well together, and pieces outside both layers stay put, making the first F2L pair easier to predict."), [
    ...group(t('数一数用了几个面', 'How many faces do you turn?'),
      card('count-rd', 'R D R2', "R2 D' R'",
        t("三步只转了右面和底层，是二流。", "Three moves, but only two faces (R and D). This is a 2-gen solution.")),
      card(261, "F' R U2 R", "R' U2 R' F",
        t('四步，转了右、顶、前三个面，是三流。', 'Four moves on three faces (R, U and F) make this a 3-gen solution.'),
        cue(1, 'red', '把红从左上转到右上，下一步就能和绿一起转', 'Move red from the upper left to the upper right so it turns with green'),
        { label: t('换一种四步解法', 'Try another four-move solution'), moves: "R2 L F' L'",
          note: t('同样四步，右、左、前、左，仍是三流。', 'Still four moves on three faces (R, L and F).'),
          pause: cue(2, 'blue', "红到了左前方，放下红后用 L' 放回蓝", "Red is at the front left. Insert it, then restore blue with L'") })),

    ...group(t('四个白格都在这七个位置内，就能只用 R 和 D', 'If all four white stickers lie in these seven spots, R and D are enough'),
      {
        id: 'technique-285', order: 3, setup: '', title: blank, note: blank, focus: {}, hideUnselected: true, opacity: .26,
        stickerPaint: { D4: 'U', D1: 'U', D3: 'U', D5: 'U', D7: 'U', U5: 'U', F5: 'U', B3: 'U' },
      },
      guidedCard(287, 'R D R', "R' D' R'",
        t('用底层把下一个空位送到右边。', 'Turn the bottom to bring the next slot to the right.'),
        [observe([stickers.red, stickers.green], '先把红放到橙的对面，绿就到了右前方', 'Place red opposite orange to bring green to the front right')], {
          pauses: [cue(1, 'green', '把红转到前面，绿就能放在红的右边', 'Move red to the front so green can go on its right')],
        }),
      guidedCard(289, "R2 D' R D' R2 F'", "F R2 D R' D R2",
        t('只差一条棱，先把它带进来。', 'Bring the one remaining edge into reach.'),
        [observe([stickers.green], '只有绿不在这七个位置，转 F 把它送到右面', 'Only green is out of reach. Use F to bring it to the right')], {
          pauses: [
            cue(1, 'blue', '现在只需转右面和底层，先把蓝放到红旁边', 'Only R and D turns remain. Place blue next to red'),
            cue(2, 'red', '把红对面的空位转到右边，准备放橙', 'Bring the gap opposite red to the right for orange'),
            cue(4, 'green', '绿到了顶层，把蓝对面的空位转到绿下方', 'Green is on top. Move the gap opposite blue underneath it'),
          ],
        })),
  ]);

export const grip = gallery('grip', t('起手与换手', 'Starting grips and regrips'),
  t("看起手时右手拇指的位置。在前面是中手，在顶面是上手，在底面是下手。从前面经底面绕到背面，就是下下手。转动之间重新调整握法，叫换手。R2 和 R2' 的结果相同，方向相反。选对起手，两例都能回到中手。",
    "Check your right thumb at the start. The front face gives you a home grip, the top a U grip and the bottom a D grip. For a DD grip, reach under the cube to the back. Changing your grip between moves is a regrip. R2 and R2' turn in opposite directions but give the same result. Both examples finish in home grip."), [
    ...group(t("起手选 R2 还是 R2'？", "Start with R2 or R2'?"),
      guidedCard(291, "R' D' R2", "R' R' D R",
        t("从上手做 R2'，最后用 R，右手先逆后顺。", "Start in a U grip. Turn R2' counterclockwise, then finish with a clockwise R."),
        [observe([stickers.green], '绿在右前方，逆时针转半圈，让它经过底面', 'Green is at the front right. Turn counterclockwise through the bottom')], {
          pauses: [
            cue(1, 'green', '绿经过底面，继续同方向转完半圈', 'Green passes through the bottom. Keep turning in the same direction'),
            cue(2, 'orange', '橙已在底面，把它转到后面，最后用 R 放下绿', 'Move orange to the back, then insert green with R'),
          ],
        }),
      guidedCard(293, "R D' R2", "R R D R'",
        t("从下手做 R2，最后用 R'，右手先顺后逆。", "Start in a D grip. Turn R2 clockwise, then finish with a counterclockwise R'."),
        [observe([stickers.green], '绿在右后方，这次顺时针转才能经过底面', 'Green is at the back right. Turn clockwise to pass through the bottom')], {
          pauses: [
            cue(1, 'green', '绿经过底面，继续转到右前方', 'Green passes through the bottom. Continue to the front right'),
            cue(2, 'green', "把蓝对面的空位转到右边，最后用 R' 放下绿", "Bring the gap opposite blue to the right and insert green with R'"),
          ],
        })),
  ]);
