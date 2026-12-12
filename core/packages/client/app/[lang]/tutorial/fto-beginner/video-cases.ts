import { invertFtoEifAlgorithm } from '@cuberoot/shared/fto-notation';
import { lesson, phase, words, type Chapter, type Lesson, type Phase } from './lesson-model';

const invert = invertFtoEifAlgorithm;
const white = { x: 0.44, y: 0.50, z: 0 };
const work = { x: 0.52, y: -0.28, z: 0.78 };
const yellow = { x: 0.89, y: -0.30, z: Math.PI };
const yellowFront = { x: Math.PI / 2, y: 0, z: Math.PI };

// Boards at the end of a teaching move. Reverse that move to get a reachable
// starting position while keeping the known pieces in its destination frame.
function example(id: string, seconds: number, phases: readonly Phase[], end = '', view = work): Lesson {
  const alg = phases.map(item => item.alg).join(' ');
  return lesson(id, phases[0].title, phases, {
    setup: [end, invert(alg)].filter(Boolean).join(' '), view, sourceSeconds: seconds,
  });
}

const insertRight = "L R L' R'";
const insertLeft = "R' L' R L";
const edgeFrontSwap = "Rw U R' U' Rs' U R U' R'";
const swap = "Uo " + edgeFrontSwap + " Uo'";
const cycle = "U' R U' Rs U R' U' Rs' U'";
const yellowOriented = invert(swap);
const paired = [yellowOriented, invert('S')].join(' ');
const twoPairMoves = "S F S F'";
const twoPairs = [paired, invert(twoPairMoves)].join(' ');
const pairPurple = "F S";
const pairRed = "F' S";
const finalWhiteMoves = ['Fo', pairPurple, pairRed, insertRight, "Fo'"].join(' ');
const centersDone = [twoPairs, invert(finalWhiteMoves)].join(' ');
const finalCenter = "F U F'";

// The first two triples use the red–purple and red–blue example.
// The center chapter opens on a separate board with a red–purple working slot.
const afterTwoTriples = invert(insertLeft);
const firstTriple = "F U F'";
const secondTriple = "B U B'";
const whiteDone = [afterTwoTriples, invert(firstTriple + ' ' + secondTriple)].join(' ');
const mergeWhite = "Bl'";
const largeWhite = [whiteDone, invert(mergeWhite)].join(' ');
const smallTrapezoidPractice = largeWhite + ' F U';

const whiteCenter: Chapter = {
  id: 'white-center', title: words('拼白色中心', 'Build the white center'), lessons: [
    example('white-center', 144, [
      phase('Bl', '先让白红棱贴住白色三角块', 'Join white–red to a white triangle',
        '用白红棱当第一条棱，把一块白色三角块接在旁边。做完先认这两块的接合边，再找白蓝棱。下一步要让白蓝棱接到同一块三角块的另一侧。',
        'Locate the white–red edge and a white triangle. Bring the triangle next to the edge to make a white block, then locate the white–blue edge.'),
      phase('Br', '把这两块送去接白蓝棱', 'Bring the pair to the white–blue edge',
        '白蓝棱先留在原位，把刚配好的两块一同转过去。大梯形做完后，白红棱和白蓝棱夹着一块白色三角块。',
        'Leave the white–blue edge in place and turn the pair to meet it. The large trapezoid has a white triangle between the white–red and white–blue edges.'),
    ], smallTrapezoidPractice, white),
    lesson('build-small-trapezoid', words('练习：拼小梯形', 'Practice: build the small trapezoid'), [
      phase("U'", '先把白紫棱和已接好的三角块一起转', 'Move the white–purple edge and its triangle together',
        '左侧保留大梯形。这盘里白紫棱的一边已经接上了白色三角块，另一边还空着。先转工作层，让那条空边朝向剩余的白色三角块。',
        'Keep the large trapezoid to the left. In this practice state, one side of the white–purple edge already meets a white triangle and the other side is open. Turn the working layer to bring that opening toward the remaining white triangle.'),
      phase("F'", '把最后一块三角块接到另一侧', 'Add the last triangle on the other side',
        '现在只转能带动剩余白色三角块的那一层。做完检查白紫棱是否夹在两块白色三角块中间。大梯形留在原位，下一小节把这两个梯形接起来。',
        'Turn the layer that carries the remaining white triangle. Check that the white–purple edge is now between the two white triangles. The large trapezoid is still in place. The next section joins them.'),
    ], { setup: smallTrapezoidPractice, view: white, sourceSeconds: 238 }),
    example('small-trapezoid', 285, [
      phase(mergeWhite, '用白紫棱补成六边形', 'Close the hexagon with white–purple',
        '认白紫棱和它旁边的两块白色三角块，这是小梯形。合并后只检查中间的六格白色，以及三个白棱侧色的顺序。尖端的角留到下一步。',
        'Find the white–purple edge beside the two white triangles. That is the small trapezoid. After joining, check the six white stickers and the order of the three edge side colors. Leave the tips for the next step.'),
    ], whiteDone, white),
    example('small-trapezoid-offset', 292, [
      phase('U', '小梯形先转对位置', 'Line up the small trapezoid first',
        '先把小梯形转到能与大梯形接合的位置。转之前认白紫棱的位置，试着预测它下一步会去哪。',
        'Turn the small trapezoid to the spot that lines up with the large one. Locate the white–purple edge and predict where it will go.'),
      phase(mergeWhite, '沿同一条边合并', 'Join along the matching edge',
        '两个梯形对齐后再合并。检查六边形中间有没有混进别的颜色。',
        'Join the trapezoids once their edges line up. Check that all six stickers of the hexagon are white.'),
    ], whiteDone, white),
  ],
};

const whiteTriples: Chapter = {
  id: 'white-triples', title: words('配前两组白角', 'Make the first two white triples'), lessons: [
    example('white-triples', 309, [
      phase(firstTriple, '从已配好一侧的白角开始', 'Start with a white corner that is half paired',
        '白角和它在白面两侧的两块三角块组成一组。先找带红和紫的白角。借工作层把缺的三角块送到角块旁，配好后核对红、紫两侧。',
        'A white triple is a corner and the two triangles beside its white sticker. Find the white corner with red and purple. Use the working layer to bring in the missing triangle, then check both side colors.'),
      phase(secondTriple, '配第二组，留第三个空槽', 'Make a second triple and leave the third slot open',
        '找带蓝和红的白角，分别检查蓝色三角块和红色三角块是否贴上它的两侧。插好后对照两条棱的侧色。剩下那个缺口用来做侧中心。',
        'Find the white corner with blue and red. Check the blue and red triangles on its two sides, and line them up with the neighboring edges. Keep the remaining slot open for the centers.'),
    ], afterTwoTriples),
  ],
};

const sideCenters: Chapter = {
  id: 'side-centers', title: words('拼灰、橙、绿中心', 'Build gray, orange, and green centers'), lessons: [
    example('side-centers', 464, [
      phase("F'", '找灰色大梯形，借空槽开层', 'Find the large gray trapezoid and open a working layer',
        '白、灰、橙、绿的三角块在同一组位置之间移动。灰色大梯形要检查灰蓝、灰红两条棱的顺序。先从白角空槽一侧把工作层打开。',
        'White, gray, orange, and green triangles share one orbit. Check the order of the gray–blue and gray–red edges, then open the working layer beside the white gap.'),
      phase('U F', '合并灰色中心，黄棱朝黄面', 'Close the gray center with its yellow edge toward yellow',
        '让余下的灰块接到大梯形，再把借来的层转回。看到六格灰色后，还要检查灰黄棱是否接上黄面。',
        'Join the remaining gray pieces to the large trapezoid and restore the layer you borrowed. Once six stickers are gray, check the gray–yellow edge against yellow.'),
    ], [centersDone, invert(finalCenter)].join(' ')),
    example('orange-green', 625, [
      phase('F', '分清橙蓝、橙紫和橙黄三条棱', 'Distinguish the blue, purple, and yellow edges of orange',
        '视频里拼橙色大梯形时，橙蓝棱要和橙紫棱配。先确认色序，再打开工作层。已经完成的灰中心在后面的三步里会回到原位。',
        'For the orange trapezoid in the video, match orange–blue with orange–purple. Check the order before opening the layer. The gray center comes back to its position at the end of the insertion.'),
      phase("U F'", '关回工作层，补橙和绿', 'Close the working layer and finish orange and green',
        '保留已完成的灰中心，把工作层临时打开，转动上面，再把工作层转回。看橙与绿的块怎样同时就位。最后检查三个黄棱都朝黄面，中心旁的侧色也能接上。',
        'Keep gray intact. Open the working layer, turn the top, and restore that layer. Watch orange and green come together, then check that the yellow edges point toward yellow and the side colors match.'),
    ], centersDone),
    example('orange-green-reverse', 763, [
      phase("F U' F'", '三步插入的另一方向', 'The other three-move insertion',
        '同样先打开、最后关回。三角块从相反方向接过来时，中间那转也反过来。先看它会进哪个位置，再做最后一转。',
        'Open and close the same layer. Reverse the middle turn when the triangle approaches from the other side. Predict where it will land before closing.'),
    ], centersDone),
    example('triangle-misaligned', 798, [
      phase("Fw U Fw'", '先挪开挡住插入的三角块', 'Move the triangle out of the way',
        '目标对块和单个三角块已经都在工作区，先借右侧宽层把三角块换到适合接合的位置，再把宽层还原。',
        'Both the edge–triangle pair and the single triangle are in the working area. Borrow the wide right layer to move the triangle to its insertion position, then restore that layer.'),
      phase("F U F'", '再用三步完成', 'Finish with three turns',
        '认出可以直接接合的位置，再用开层、插入、关层的顺序收尾。',
        'Check that the pieces now line up, then open the layer, insert, and close.'),
    ], centersDone),
    example('pair-and-triangle-reversed', 823, [
      phase("Fw U' Fw'", '先换对块和单独的三角块的位置', 'Swap where the pair and triangle are staged',
        '先看哪边是一条棱带一块三角块，哪边只有单个三角块。用右层把它们换到方便插入的位置。',
        'Identify the edge with a triangle on one side and the loose triangle on the other. Use the right layer to bring them to their working positions.'),
      phase("F U' F'", '重新对好再插入', 'Realign and insert',
        '换位后检查三角块是否朝对位置，再插入。把注意力放在工作区和灰中心的边界。',
        'After the exchange, check where the triangle is pointing and insert. Watch the boundary between the working area and gray.'),
    ], centersDone),
    example('small-trapezoid-locked', 895, [
      phase("F U F' U' F U F' U' F U' F'", '小梯形已成形，绕开灰中心', 'Insert a built small trapezoid without losing gray',
        '小梯形已经拼好，但直接推会碰到已做好的中心。把它摆到演示位置，做两次四步手法，再用最后三步插入。结束后检查灰中心是否复原。',
        'The small trapezoid is built, but a direct push disturbs the completed center. Stage it as shown, repeat the four-turn trigger twice, then insert with the last three moves. Check gray when done.'),
    ], centersDone),
    example('center-color-order', 946, [
      phase("R U'", '橙色正确，灰和绿的棱序有误', 'Orange matches, but gray and green have their edges reversed',
        '现在三个黄棱都朝黄面。用两组白角的侧色作参照，能看到橙色正确、灰和绿的棱序不对。先把这两块转到修正的工作位置。',
        'The three yellow edges are already pointing toward yellow. Compare the side colors against the white triples: orange matches, but gray and green have the wrong edge order. Move those two centers into the working positions.'),
      phase("F' U F U' Fw' U' F U F' Fo", '修正棱序，再对齐黄棱', 'Correct the edge order and realign yellow',
        '执行配色修正，最后换回对照朝向。重新核对灰色的红、蓝侧棱和绿色的红、紫侧棱。',
        'Run the color correction and return to the reference grip. Check the red and blue edge stickers around gray, and the red and purple stickers around green.'),
    ], centersDone),
  ],
};

const lastWhite: Chapter = {
  id: 'last-white', title: words('补最后一组白角', 'Insert the final white triple'), lessons: [
    example('last-white', 989, [
      phase('Fo', '黄上白下，找最后一个白角', 'Hold yellow up and find the last white corner',
        '把要处理的白角转到工作侧，认出角块上紫色和红色的那两格。两个同色的三角块是这一节要找的块。',
        'Bring the last white corner to the working side and identify its purple and red stickers. Find the two small triangles with those colors.'),
      phase(pairPurple, '先配紫色三角块', 'Pair the purple triangle first',
        '转黄面把白角移到工作位置，再用雪橇锤翻它。跟着白角上紫色的那一格看，做完后紫色三角块会接到它旁边。',
        'Turn yellow to stage the white corner, then flip it with a Sledge. Follow the purple sticker on the corner until the purple triangle meets it.'),
      phase(pairRed, '保护紫色这一侧，再配红色', 'Keep purple together and pair red',
        '接下来转黄面对准另一侧。用雪橇锤之前先看哪两组会翻，哪组保留。完成后，同一个白角两侧应各有一个同色三角块。',
        'Turn yellow to line up the other side. Before the Sledge, check which two groups flip and which one stays. The white corner should finish with a matching triangle on each side.'),
      phase(insertRight, '把白角三元组送进右侧空槽', 'Insert the white triple to the right',
        '让空槽对着三元组，看红、紫两侧能否接上对应的棱。用四转把它送进去，检查底下三组白角。',
        'Bring the gap across from the triple and check both side colors against the edges. Insert with the four turns and check all three white triples underneath.'),
      phase("Fo'", '把视角转回，检查白面', 'Return to the reference view',
        '转整颗魔方回到对照朝向，绕着白面检查三组的侧色，准备配顶层。',
        'Rotate the whole puzzle back to the reference view. Check the side colors around white before pairing the top.'),
    ], twoPairs, yellow),
    example('insert-left', 1171, [
      phase(insertLeft, '空槽在左边', 'The gap is on the left',
        '若三元组对着左侧空槽，用另一组四步。转完同时检查两侧颜色与对应棱。',
        'If the triple lines up with the left slot, use this four-turn insertion. Check both side colors against the adjacent edges.'),
    ], '', yellow),
    lesson('extract-white-triple', words('白角卡在底下', 'Extract a trapped white corner'), [
      phase(insertLeft, '用另一组把白角换出来', 'Use another triple to lift the white corner',
        '白角朝向不对或三角块没配好时，用一次插入把它顶到工作层。白角出来后就能重新配两侧。',
        'If the corner faces the wrong way or its triangles do not match, use an insertion to lift it into the working layer and pair its two sides again.'),
    ], { setup: invert(edgeFrontSwap) + " Fo", view: yellow, sourceSeconds: 1212 }),
    lesson('extract-white-triangle', words('三角块卡在底下', 'Extract a trapped triangle'), [
      phase(insertLeft, '把底下的蓝色三角块带到工作层', 'Bring the trapped blue triangle into the working layer',
        '要找的蓝色三角块卡在靠白面的槽边。用另一组把它顶出来，注意蓝色从底层槽旁来到黄面附近。',
        'The blue triangle is down by a white slot. Use another triple to displace it, and watch it move from the bottom slot to the area around yellow.'),
    ], { setup: twoPairs, view: yellow, sourceSeconds: 1231 }),
  ],
};

const pairFormation: Chapter = {
  id: 'pair-formation', title: words('配顶层三对', 'Form three top pairs'), lessons: [
    example('pair-formation', 1254, [
      phase(twoPairMoves, '识别和保护已经配好的对', 'Recognize a pair and keep it paired',
        '开始有两对，一对在黄面上，另一对在侧面。看黄面旁的红、蓝、紫。角块朝这一面的那一格和三角块并在一起就算一对。它们可以不同色。用雪橇锤把已配好的一对翻上去，转黄面调整剩下的一对。',
        'Start with one pair on yellow and another on the side. Look at the red, blue, and purple stickers around yellow. A corner sticker and a small triangle make a pair when they sit together, even if their colors differ. Flip an existing pair onto yellow, then turn yellow for the last pair.'),
    ], paired, yellow),
    example('one-pair', 1394, [
      phase("F H", '从已有一对开始', 'Start with one pair',
        '先认出这一对，把它保护在黄面上。让另一对靠近可翻转的位置，翻好以后再处理最后分开的两块。',
        'Find the one pair and protect it on yellow. Move another pair into position for a flip, then work on the final disconnected pieces.'),
      phase("F'", '凑齐两对在上、一对在侧', 'Finish with two pairs up and one sideways',
        '数一遍两对在黄面、一对在侧面，再进入翻黄面。',
        'Count two pairs on yellow and one on the side before orienting yellow.'),
    ], paired, yellow),

    example('zero-pairs', 1437, [
      phase("F' S F", '从零对开始，找第一对', 'Find the first pair from zero',
        '先认黄面周围散开的角和三角块。转顶层，做雪橇锤，再转顶层。现在侧面有一对可以翻上去。',
        'Track the separated corners and triangles around yellow. Turn the top, use a Sledge, then turn the top again. One pair is now ready to flip from the side.'),
      phase('S', '把第一对翻上黄面', 'Flip the first pair onto yellow',
        '把刚配成的一对送上黄面。继续处理另两对时，用拿法保护已经在黄面上的对。',
        'Send the first pair up to yellow. When pairing the others, grip the puzzle so the pair on yellow stays safe.'),
      phase("F S' F'", '把剩下两对配齐', 'Finish the two remaining pairs',
        '转顶层让下一对相接，翻好再对齐最后两个块。完成时两对在黄面、一对在侧面。',
        'Turn the top to line up the next pair, flip it, then align the last two pieces. Finish with two pairs on yellow and one on the side.'),
    ], paired, yellow),
    lesson('avoid-one-flip', words('预防单翻卡住', 'Avoid the one-flip trap'), [
      phase('F', '先看看哪种配法会卡住', 'See which pairing gets stuck',
        '这一转会留下两对在黄面，而剩下的角和三角块在同一个位置的两侧。只转黄面，仍凑不成最后一对。',
        'This turn leaves two pairs on yellow, with the last corner and triangle stuck at the same position on opposite sides. A yellow turn alone cannot finish that pair.'),
      phase("F' F'", '退回一步，选另一侧来配', 'Back up and choose the other pairing',
        '先撤销刚才那转，改往另一侧配。给最后的角和三角块留出不同的位置，它们才有机会接上。',
        'Undo the last turn, then pair in the other direction. Leave the last corner and triangle in different positions so they can come together.'),
      phase("S F Fo' S Fo F", '保住做好的对，再对齐', 'Protect the pairs and finish aligning',
        '先用雪橇锤做出新的配对，再调整拿法完成剩余两块。回到两对在黄面、一对在侧面的目标。',
        'Use a Sledge to build the new pairing, then change grip and align the remaining pieces. Check for two pairs on yellow and one on the side.'),
    ], { setup: paired + " F S F H'", view: yellow, sourceSeconds: 1488 }),
    example('recover-one-flip', 1513, [
      phase("F' H", '已经卡住，就暂时拆开一对', 'If stuck, temporarily break a pair',
        '两对已经在黄面，但黄面怎么转都救不了最后一对。先保留一对，用翻转把另一对带回工作侧，准备换配法。',
        'Two pairs are already on yellow, but turning yellow cannot rescue the last pair. Keep one pair and use a flip to bring the other back to the working side.'),
      phase("F' S' F'", '用新的组合重新配齐', 'Re-pair with the new combination',
        '从新露出的工作位置配好角和三角块，再翻回去。做完应有两对在黄面、一对在侧面。',
        'Pair the newly available corner and triangle, then flip them back into place. Check for two upper pairs and one side pair.'),
    ], paired, yellow),
  ],
};

const twoLook: Chapter = {
  id: 'two-look', title: words('两步收尾', 'Finish in two looks'), lessons: [
    example('two-look', 1550, [
      phase('S', '侧面角块这一格与右边同色', 'The side corner sticker matches on the right',
        '摆成两对在黄面右侧、一对在左侧。看侧面那一对里，角块朝这一面的颜色是否和右边的色块相同。这一盘用雪橇锤，转完检查黄面是否全黄。',
        'Put the two upper pairs on the right and the side pair on the left. Compare that corner sticker with the color to the right. Use the Sledge and check that yellow is uniform.'),
    ], yellowOriented, yellow),
    example('orient-hedge', 1594, [
      phase('H', '侧面角块这一格与左边同色', 'The side corner sticker matches on the left',
        '同样摆好两对，如果同色在左边，用反手锤。认准先转的是靠手边的那一侧。',
        'Keep the same recognition grip. If the match is on the left, use the Hedge. Watch the nearer side move first.'),
    ], yellowOriented, yellow),
    example('orient-both', 1615, [
      phase('H', '左右都不同色时，先做反手锤', 'With no match, start with a Hedge',
        '把黄面上的两对放到示范的另一侧。先做反手锤，把盘面转成可以用雪橇锤的情况。',
        'Hold the two upper pairs on the opposite side as shown. Start with a Hedge to set up the Sledge case.'),
      phase('S', '接雪橇锤，翻齐黄面', 'Follow with a Sledge',
        '看现在是哪边同色。做完第二次翻转，黄面应当统一。',
        'Check where the colors match now. After the second flip, the yellow face should be uniform.'),
    ], yellowOriented, yellow),
    lesson('triangle-skip', words('三角块已归位时跳过', 'Skip when the triangles already match'), [
      phase('', '沿黄面三侧核对三角块', 'Inspect the triangles around yellow',
        '沿黄面看一圈，如果每块三角块的颜色都接上所在侧面，就已经复原，无需再做公式。',
        'Look around yellow. If every small triangle matches the face it sits on, the puzzle is solved and you can skip the algorithm.'),
    ], { setup: '', view: yellow, sourceSeconds: 1633 }),
    example('swap-triangles', 1695, [
      phase("Uo", '两块互换，换成棱朝前', 'For a swap, bring an edge to the front',
        '如果只有两块三角块颜色放反，换到演示拿法，让要换的两块位于公式的工作位置。',
        'If two small triangles are exchanged, match the edge-front grip and bring both triangles to the working positions.'),
      phase(edgeFrontSwap, '用宽层和中层互换', 'Swap with a wide turn and a slice',
        '宽层开头，中间转回对应中层，再结束手法。逐步观察两块三角块；转完应各回到同色面。',
        'Start with the wide turn, restore the corresponding slice in the middle, and finish the trigger. Track both triangles until each returns to its own face.'),
    ], 'Uo', yellow),
    example('cycle-clockwise', 1732, [
      phase(cycle, '黄面朝前，三块顺时针循环', 'Face yellow forward for the clockwise cycle',
        '如果三块都错，沿黄面追踪每块应去的位置。这一盘都该顺时针移一格。Rs 只转对应中层。',
        'When all three are misplaced, trace each destination around yellow. In this case they go one place clockwise. Rs turns just the corresponding middle slice.'),
    ], '', yellowFront),
    example('cycle-counterclockwise', 1774, [
      phase(invert(cycle), '三块逆时针循环', 'Cycle three triangles counterclockwise',
        '还是黄面朝自己。如果每块都该往反方向移一格，就用逆公式。做完绕一圈检查八面。',
        'Keep yellow facing you. If all three belong a step in the other direction, use the inverse. Check all eight faces afterward.'),
    ], '', yellowFront),
  ],
};

export const videoChapters: readonly Chapter[] = [
  whiteCenter, whiteTriples, sideCenters, lastWhite, pairFormation, twoLook,
];
