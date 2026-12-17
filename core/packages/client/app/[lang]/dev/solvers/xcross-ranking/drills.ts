import { formatMoves, parseMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { rotateMovesToFrame, Y_ROT_LABEL } from '@cuberoot/shared/timer/scramble-variants';
import { position, slots, type Stage } from './geometry';
import { turnLesson } from './holding';
import { editBetween } from './bridge';
import { inspect, type Lesson } from './planner';
import { decisions } from './decisions';
import { originalFrame } from './insertions';

export type Words = { zh: string; en: string };
export const words = (zh: string, en: string): Words => ({ zh, en });
export type Note = { moves: string; ask: Words; why: Words; watch?: number[]; heading?: Words };
export interface Drill {
  id: string;
  stage: Stage;
  title: Words;
  intro: Words;
  find: number;
  scramble: string;
  target: string;
  steps: Note[];
  optimal?: [string, string];
  buildFrom?: [string, string];
  review: Words;
}
const step = (moves: string, askZh: string, askEn: string, whyZh: string, whyEn: string, watch?: number[], heading?: Words): Note =>
  ({ moves, ask: words(askZh, askEn), why: words(whyZh, whyEn), watch, heading });

// Follow a physical piece by its home coordinate, even if the commentary is
// about what it sets up next rather than the piece that just reached home.
const [DR, DF, DL, DB, FR, FL] = [4, 5, 6, 7, 8, 9];
const [DFR, DLF, DBL, DRB] = [16, 17, 18, 19];
const BL = 10, BR = 11;

// Keep irrelevant pieces mixed. All strings here are in the *original* scramble
// frame. The student's moves below use the indicated cross colour on the bottom.
const crossSeed = "L D L' D2 R' D R D R D' R' D' L' D2";
const oneSeed = "R' D2 R B' D B D2 L' D' L D";
const twoSeed = "L' D2 L R D R' D2";
export const blueScramble = "R2 U' B2 L F2 D F2 D F' D2 B L2 D2 B' U2 B U2 R";
const blueShort: [string, string] = ["R' U R F B2 D2 L'", 'FR'];
const blueDouble: [string, string] = ["R' U R B' R2 D2 F L B'", 'FR FL'];
const returnD = step('D', '让侧色和中心全部对齐。', 'Match the side colours to their centres.',
  '底层转回来了。刚才分开处理的角和棱，现在正好上下相接。', 'The bottom is back. The corner and edge you handled separately now sit together.');
const rightInsert = step("R U' R'", '把这对送进右前槽，别拆开它。', 'Insert the pair at front right without splitting it.',
  '右面先打开，顶层把整对送过去，右面再关上。刚才抬起来的白橙棱也回来了。', 'Open the right side, bring the pair across the top, then close it. The white-orange edge returns too.');
const addEdge = step("R U' R'", '保持左前角不动，把绿橙棱插到右前。', 'Keep the front-left corner still. Insert the green-orange edge at front right.',
  '借右前的空位插棱。右面打开、顶层送棱、右面关上，左边的角全程没动。', 'Use the spare space at front right. Open, feed in the edge, close. The corner on the left never moves.');

export const drills: Drill[] = [
  {
    id: 'align', stage: 0, title: words('最后一条棱', 'The last edge'), find: 5,
    intro: words('十字还差一条。找一块只有白、绿两种颜色的棱块，点一下它。', 'One edge is missing. Tap the piece with just two colours, white and green.'),
    scramble: crossSeed + " L F2 D'", target: '',
    steps: [
      step('U', '只转顶层，让绿色贴纸来到绿色中心上方。', 'Turn only the top. Bring the green sticker above the green centre.',
        '绿对绿，白还朝上。先把侧色对好，下一步就只要往下送。', 'Green lines up with green, and white still faces up. Now the edge can go straight down.', [DF], words('先让绿对绿', 'Line up green')),
      step('F2', '白色要从朝上变成朝下。前面要转多少？', 'White points up and needs to face down. How far should the front turn?',
        '半圈正好从顶到底。再看一眼侧面，四条棱各自对上了中心。', 'A half turn takes the edge from top to bottom. All four side stickers now match their centres.', [DF], words('再让白色朝下', 'Bring white down')),
    ],
    review: words('先看白色朝哪，再看另一种颜色该对哪个中心。两个条件都对才算归位。', 'Check both stickers. White must face down and the other colour must match its centre.'),
  },
  {
    id: 'two', stage: 0, title: words('一转对两条', 'Line up two'), find: 4,
    intro: words('顶上有两条白棱。点一下白橙棱，再看白绿棱和它隔了几格。', 'Two white edges are on top. Tap white-orange and look at the gap to white-green.'),
    scramble: crossSeed + " L' F2 D'", target: '',
    steps: [
      step('U', '哪一步能同时让绿对绿、橙对橙？', 'Can one turn line up both green and orange?',
        '两条棱的顺序和两个中心一样，转一次顶层就都对齐了。', 'The edges are in the same order as the centres. One top turn lines up both.', [DR, DF], words('两条一起走', 'Move both together')),
      step('F2 R2', '把两条白棱都送到底层。', 'Bring both white edges to the bottom.',
        '两次半转互不干扰。也可以先下橙色，再下绿色。', 'The two half turns leave each other alone. Orange could also go first.'),
    ],
    review: words('每找到一条棱，多看旁边一条。有时一次转动可以同时帮到两条。', 'Once you spot one edge, check its neighbour. One move can prepare both.'),
  },
  {
    id: 'together', stage: 0, title: words('先排好顺序', 'Relative order'), find: 6,
    intro: words('底下两条白棱都没对中心，先留着。点一下右前的白红棱。', 'The two bottom edges miss their centres. Leave them. Tap the white-red edge at front right.'),
    scramble: crossSeed + " L U L F'", target: '',
    steps: [
      step('F', '红和橙相对。把白红棱放到白橙棱对面。', 'Red is opposite orange. Put white-red across from white-orange.',
        '红到了前面，橙在后面。两条都没对中心，但它们之间的距离已经对了。', 'Red is in front and orange is behind. Neither matches its centre yet, but their spacing is right.'),
      step("R'", '白绿棱在右前。让它落到右边空位，白色朝下。', 'The white-green edge is at front right. Drop it into the right gap, white down.',
        '白色十字已经连起来了。看四个侧色，它们都差同样的四分之一圈。', 'The four white stickers form a cross. Every side colour is one quarter turn away.', [DF, DB], words('填上右边的空位', 'Fill the right gap')),
      step("D'", '把前面的红色送到左边红中心。', 'Move the red sticker at the front to the red centre on the left.',
        '只动底层，四条一起对齐。', 'Turning just the bottom aligns all four edges.'),
    ],
    review: words('先记住相对颜色，再用最后一次底层转动统一对齐。', 'Remember opposite colours. Align the whole cross with one final bottom turn.'),
  },
  {
    id: 'space', stage: 0, title: words('给下一条让路', 'Make room'), find: 6,
    intro: words('白绿棱已在后面，差半圈。找出白红棱，想想它放在哪边才合适。', 'White-green is at the back, half a turn off. Find white-red. Where should it go relative to green?'),
    scramble: crossSeed + " L U2 R2 F' L", target: '',
    steps: [
      step("R'", '把白红棱放到右下，同时把顶上的白蓝棱带到右前。', 'Drop white-red on the right and bring white-blue from the top to front right.',
        '一条下去，另一条接到前面。现在白蓝棱只差一次前面转动。', 'One edge drops while the next comes to the front. White-blue is now one front turn away.', [DL, DB], words('一条落底，一条靠前', 'Drop one, bring one forward')),
      step('F', '把白蓝棱放在白绿棱正对面。', 'Place white-blue opposite white-green.',
        '蓝在前，绿在后。两条都能用同一个底层半转对准中心。', 'Blue in front and green behind both need the same bottom half turn.'),
      step('L2', '只剩左边的空位。把白橙棱放进去。', 'Fill the gap on the left with white-orange.',
        '白色全朝下，四个侧色都在各自中心的对面。', 'All white stickers face down. Each side colour is opposite its centre.', [DR, DL], words('补齐最后一格', 'Fill the last gap')),
      step('D2', '让蓝色从前面回到后面。', 'Take blue from the front to the back.',
        '最后一次对齐，一条也不用单独修。', 'One alignment finishes the job. No individual fixes needed.'),
    ],
    review: words('选第一步时，看它会把下一条棱送到哪里。', 'When picking your first turn, check where it will send the next edge.'),
  },
  {
    id: 'route', stage: 0, title: words('翻过来的棱', 'A flipped edge'), find: 5,
    intro: words('白绿棱在前下方，白色却朝前。点一下它，看看一次转动能帮到谁。', 'White-green is at the bottom front, but white faces you. Tap it and see which other edge can benefit.'),
    scramble: crossSeed + " L U' B2 D2 R' F'", target: '',
    steps: [
      step('F', '把翻着的棱送到左前，让白橙棱占住前下方。', 'Move the flipped edge to front left and let white-orange take the bottom front.',
        '这一下还把白红棱送上了顶层。记住它，先把左前的棱放好。', 'White-red also moved to the top. Remember it while you deal with the edge at front left.', [DF, DR, DL], words('把翻着的棱带出来', 'Lift the flipped edge')),
      step('L', '让白绿棱白色朝下，落到左边。', 'Drop white-green on the left, white down.',
        '蓝在右、绿在左，已经相对。白红棱还在顶层。', 'Blue on the right is now opposite green on the left. White-red is still on top.'),
      step('U2 B2', '后面留了一个空位。把顶上的白红棱送进去。', 'Fill the back gap with the white-red edge on top.',
        '先把它送到后面，再用半圈落底。', 'Send it to the back first, then use a half turn to drop it.', [DL, DR], words('把红色放到橙色对面', 'Put red opposite orange')),
      step('D', '让左边的绿色回到前面。', 'Bring green from the left to the front.',
        '连同原来翻着的那条，四条都对齐了。', 'All four line up, including the edge that started flipped.'),
    ],
    review: words('棱在底层但方向错了，就借旁边一条落底的机会，把它带出来。', 'Lift the flipped edge out of the bottom as another edge drops into place.'),
  },
  {
    id: 'carry', stage: 0, title: words('顺便找一对', 'Spot a pair'), find: DL,
    intro: words('底层还有左边和后面两个空位。找白红棱，看看转左面还能带动哪条白棱。', 'Two gaps remain, on the left and at the back. Tap white-red. Which other white edge moves with the left face?'),
    scramble: oneSeed + " B' L D L' R2", target: '',
    steps: [
      step('L2', '白红棱在左上方，白蓝棱在左前方。哪一转能让白红棱落底、白蓝棱去左后？', 'White-red is at top left. White-blue is at front left. Drop the red edge and send the blue one to the back left.',
        '左面半圈，白红落底。再看左前上方，带上来的白绿橙角刚好贴住绿橙棱。', 'A left half turn drops white-red. Look at the top front left. The rising white-green-orange corner has joined green-orange.', [DL, DB, DFR]),
      step('B', '只差白蓝棱。哪一转能让它归位，同时不动顶上刚拼好的一对？', 'Only white-blue remains. How can you place it without moving the pair on top?',
        '后面碰不到左前的一对。十字做好时，你已经知道第一对在哪儿了。', 'A back turn cannot reach the pair at front left. When the cross finishes, you already know where to look.', [DB, FR, DFR]),
    ],
    review: words('再做一对时，可以提前利用左面半圈搭出来的这对。试试在最后一步之前把它送进右前槽。', 'The left half turn made a pair. Try putting it in the front-right slot before the last turn of your cross.'),
  },
  {
    id: 'blue', stage: 0, title: words('实战换蓝底', 'Blue cross'), find: 4,
    intro: words('这次蓝色朝下、黄色朝前。找蓝红棱，它已经在底层，正好能当参照。', 'Blue down, yellow in front. Find blue-red. It is already on the bottom, ready to guide the rest.'),
    scramble: blueScramble, target: '',
    steps: [
      step('U F', '让蓝白棱落到前面，同时把蓝橙、蓝黄两条排到右上和后上。', 'Put blue-white at the bottom front. Set blue-orange above the right and blue-yellow above the back.',
        '先转顶层，再放下蓝白。剩下两条都朝上，刚好对着底层的空位。', 'Turn the top before dropping blue-white. Both remaining blue stickers now face up above the gaps.'),
      step('R2 B2', '保持红橙相对、黄白相对。把两条都送下去。', 'Keep red opposite orange and yellow opposite white. Drop both edges.',
        '四条蓝棱都差半圈，先别单独追某个中心。', 'All four are half a turn off. There is no need to line them up individually.', [DL, DF], words('把相对的颜色排好', 'Match opposite colours')),
      step('D2', '用一个底层转动完成十字。', 'Finish the cross with a single bottom turn.',
        '蓝红棱从左到了右，另外三条也一起归位。', 'Blue-red goes from left to right, carrying the other three home.'),
    ],
    review: words('同一把打乱还会在 XCross 和 XXCross 出现。下一次，留意蓝白红角。', 'This scramble returns for XCross and XXCross. Next time, watch the blue-white-red corner.'),
  },
  {
    id: 'leave', stage: 0, title: words('给配对留路', 'Plan for a pair'), find: DR,
    intro: words('还是同一把蓝底。试一条多一步的十字，观察第一转能不能顺手拼出一对。先点左下方的蓝红棱。', 'Same blue cross, one move longer. Can the first turn also make a pair? Tap blue-red at bottom left.'),
    scramble: blueScramble, target: '', optimal: ['U F R2 B2 D2', ''],
    steps: [
      step("D'", '蓝红做参照，先放在后下方。看看右前下方那块角去了哪里。', 'Use blue-red as a reference. Move it to the bottom back. Where does the bottom front-right corner go?',
        '角移到左前，跟白红棱贴在一起。先记下这对，继续做十字。', 'The corner arrives at front left and joins white-red. Remember this pair while finishing the cross.', [DR, BR, DRB]),
      step('U2 R2', '把蓝黄放在蓝红旁边的右下，顺便让蓝橙来到前上方。', 'Drop blue-yellow on the right next to blue-red. Bring blue-orange to the top front.',
        "蓝黄和蓝红排好了。蓝白也到了右后，留到最后转 B'。", "Blue-yellow and blue-red have the right spacing. Blue-white is ready for B' at the end.", [DF, DR, DB]),
      step('F2', '把蓝橙放到蓝红对面。留意左前那一对会跟着去哪里。', 'Place blue-orange opposite blue-red. Watch where the pair at front left goes.',
        '蓝橙落底，这对到了右前。记住这个半圈，回顾时我们只改这里。', 'Blue-orange is down. The pair is now at front right. Remember this half turn for the next challenge.', [DL, BR, DRB], words('追踪白红对', 'Track the white-red pair')),
      step("D'", '底层三条棱差同一格。把红色转到右边。', 'Three edges need the same turn. Send red to the right.',
        '三条棱同时对齐，后面留下一个空位。', 'All three line up. There is one space left at the back.'),
      step("B'", '把右后的蓝白棱送进最后一个空位。', 'Insert blue-white from back right into the last gap.',
        '十字做好了。刚才那一对还在右前。如果它提前到右后上方，这一转还能把它一起带下来。', 'The cross is done. The pair stayed at front right. If it had been at the top back right, this turn would have brought it home too.', [DB, BR, DRB]),
    ],
    review: words("试试「多做一对」。如果最后还是转 B'，就要让白红对提前等在右后上方。", "Try adding a pair. For B' to finish both jobs, the white-red pair needs to be waiting at the top back right."),
  },
  {
    id: 'free', stage: 1, title: words('现成的一对', 'A free pair'), find: 8,
    intro: words('XCross 要边做十字，边多做好一个槽。点一下绿橙棱，看看贴着它的角块。', 'For an XCross, build one slot along with the cross. Tap the green-orange edge and look at the corner touching it.'),
    scramble: oneSeed + " R2 L D L' F'", target: 'FR', optimal: ["L' U' L2 F", 'FR'],
    steps: [
      step('F', '左前这对两面同色。把它们一起送上顶层，同时放下白绿棱。', 'Both colours match on the pair at front left. Lift the pair together while placing white-green.',
        '角和棱都在前面，所以它们会一起走。现在顶上是一对，底下多了一条白棱。', 'Both pieces ride the front face, so they stay together. You now have a pair on top and one more cross edge below.', [FR, DFR, DF]),
      rightInsert,
      step('L2', '右前已经做好。只动左面，补上最后一条白棱。', 'Front right is done. Finish the last white edge using only the left face.',
        '左面碰不到右前那一对。十字完成，第一对也在槽里。', 'The left face cannot touch that pair. The cross is complete with a pair already in place.'),
    ],
    review: words('先找两面颜色都接上的角和棱。把它们当成一整块想，观察时就少追一块。', 'Find a corner and edge matching on both sides. Follow them as one block to reduce what you track.'),
  },
  {
    id: 'make', stage: 1, title: words('一步成对', 'Pair in one'), find: 8,
    intro: words('绿橙棱在顶层。先点它，再找白绿橙角。它们只差一次侧面转动。', 'Tap the green-orange edge on top. Find its white-green-orange corner. One side turn can join them.'),
    scramble: oneSeed + " B' L D L' R2", target: 'FR',
    steps: [
      step('L2', '让左后下方的角去贴顶上的绿橙棱，同时把白红棱送到底。', 'Bring the bottom back-left corner to the green-orange edge while dropping white-red.',
        '白红棱本来就要下去。顺便观察这次半转带上来的角，两面的颜色都接上了。', 'White-red had to come down anyway. Look at the corner that came up. Both colours now match.'),
      rightInsert,
      step('B', '白蓝棱在左后。把它送到下方，同时保住右前槽。', 'White-blue is at back left. Bring it down without disturbing front right.',
        '只动后面，前面的成果全部留下。', 'The back turn leaves your work at the front intact.'),
    ],
    review: words('没有现成的一对，就看做十字必走的一步会把哪个角带到哪条棱旁边。', 'If no pair is ready, ask which corner a necessary cross turn will bring next to an edge.'),
  },
  {
    id: 'pillar', stage: 1, title: words('先搭柱块', 'Build a block'), find: 5,
    intro: words('点白绿棱。它旁边的白绿橙角和它同色相接。把这两块当成一根柱子。', 'Tap white-green. Its colours line up with the white-green-orange corner next to it. Treat them as one block.'),
    scramble: oneSeed + " U' R2 F' L' D'", target: 'FR',
    steps: [
      step('U', '把白绿棱和角一起移到左侧，给绿橙棱腾出前上方。', 'Shift the block to the left. Bring green-orange to the top front.',
        '两块都在顶层，一起转不会拆开。接下来先处理右边。', 'Both pieces ride the top layer. They stay joined while you work on the right.', [DF, DFR, FR]),
      step('R', '右下的白橙棱翻了。把它带到右前，让白蓝棱落底。', 'Lift the flipped white-orange edge to front right and drop white-blue.',
        '这一下放好白蓝棱，还让白橙棱到了右前。左上的柱块没动。', 'The right turn places one edge and sets up the other. The block at top left stays put.', [DR, DB]),
      step('F', '让白橙棱落到前下方，顺手把绿橙棱送进右前。', 'Drop white-orange at the front while placing green-orange at front right.',
        '右前的槽先有了棱。待会儿只要把角从下面转过来。', 'The slot has its edge already. Its corner can arrive from below.', [DR, FR]),
      step('L2', '把左上的柱块整根送到底层。', 'Carry the top-left block down as one unit.',
        '白绿棱和白绿橙角一起落底。此时角恰好在目标槽的左边。', 'White-green and its corner land together. The corner is one slot left of its destination.', [DF, DFR]),
      returnD,
    ],
    review: words('角不一定先找中层棱。先把它和十字棱连起来，再让整根柱块去找另一条棱。', 'A corner can start with a cross edge. Move that block to meet the middle-layer edge later.'),
  },
  {
    id: 'key', stage: 1, title: words('钥匙孔补棱', 'Keyhole edge'), find: 16,
    intro: words('十字已好。点右前下方的白绿橙角。它已经归位，直接转右面会把它带走。', 'The cross is done. Tap the solved white-green-orange corner at front right. A right turn would take it away.'),
    scramble: oneSeed + " U' L D L' U", target: 'FR', optimal: ["U2 R' U2 R", 'BR'],
    steps: [
      step("D'", '先把正确的角停到左前，在右前借一个空位。', 'Park the solved corner at front left. Borrow the space at front right.',
        '这里的“空”是指暂时不需要保留那块角。记住刚才转的方向，最后要反着转回去。', '“Empty” means the replacement corner can move freely. Remember which way to turn back.'),
      addEdge,
      returnD,
    ],
    review: words('钥匙孔补棱只记三个动作，移开好角，借位插棱，底层转回。', 'For a keyhole edge, park the good corner, insert the edge, then restore the bottom.'),
  },
  {
    id: 'key2', stage: 1, title: words('钥匙孔补角', 'Keyhole corner'), find: 8,
    intro: words('这次先点右前的绿橙棱。它已经正确，想办法只把下面的角换掉。', 'Tap green-orange at front right. It is already correct. How can you replace only the corner below?'),
    scramble: oneSeed + " U' R' D R U", target: 'FR', optimal: ["U R' U2 R", 'BR'],
    steps: [
      step("D'", '把绿橙棱下面的角位移到左前，棱留在原地。', 'Move the corner position under green-orange to front left, leaving the edge in place.',
        '只转底层，中层的绿橙棱不会跟着走。左前是待会儿要填的角位。', 'Only the bottom turns. The middle-layer edge stays put. The gap to fill is now at front left.'),
      step("L' U' L", '借左边的槽，把白绿橙角送到左前下方。', 'Use the left slot to put white-green-orange at the bottom front left.',
        '正确的角已经落底。它和目标相差一个底层转动，正好抵消开头的借位。', 'The corner is down, exactly one bottom turn from its target. Undo the offset to bring it home.'),
      returnD,
    ],
    review: words('棱先归位时，移动它下方的角位，换一边插角。别去动那条好棱。', 'With the edge solved, move the gap underneath it and insert the corner from the other side.'),
  },
  {
    id: 'pretend', stage: 1, title: words('先别对齐', 'Delay alignment'), find: 16,
    intro: words('四条白棱都朝下。点白绿橙角，它正和白绿、白橙两条十字棱连在一起。', 'Four white edges face down. Tap white-green-orange. It already connects to two cross edges.'),
    scramble: oneSeed + " U' L D L'", target: 'FR',
    steps: [
      addEdge,
      step('D', '再让底层转正，让角接住刚放好的棱。', 'Align the bottom now. Let the corner meet the edge you just placed.',
        '原本就错开了一格，所以这次连钥匙孔的第一步都省了。', 'The natural offset saved the opening move of a keyhole.'),
    ],
    review: words('遇到只差一个底层转动的十字，先看能不能利用这段错位补一条棱。', 'When only a bottom turn remains, check whether the offset can help insert an edge.'),
  },
  {
    id: 'compare', stage: 1, title: words('十字再接一对', 'Cross + 1'), find: 5,
    intro: words('蓝底实战，先走一条稳妥的路。点顶上的蓝黄棱。十字做好时，试着预判黄红这一对。', 'Start with a simple blue cross. Tap blue-yellow on top. Predict where the yellow-red pair will be after the cross.'),
    scramble: blueScramble, target: 'FR', optimal: blueShort,
    steps: [
      step("U' D2", '让蓝黄棱对着黄中心，再让左下的蓝红棱回到右下。', 'Line up blue-yellow above yellow. Take blue-red from the bottom left to its home on the right.',
        '顶层两条都已对好，底层先有一条归位。', 'Both top edges line up and one bottom edge is solved.', [DF, DR]),
      step('F2 L2', '把蓝黄、蓝橙依次放下。留意左前下方的蓝黄红角会被带到哪里。', 'Drop blue-yellow, then blue-orange. Where will the blue-yellow-red corner at the bottom front left go?',
        '蓝黄红角停在右前上方。最后转后面不会带走它。', 'The blue-yellow-red corner is at top front right. A back turn cannot move it.', [DF, DL, DFR]),
      step('B', '补最后一条蓝白棱，顺便看黄红棱会到哪儿。', 'Finish blue-white. Where will the yellow-red edge land?',
        '黄红棱到了后上方，和刚才的角可以三步入槽。', 'Yellow-red is at the top back, ready for a three-move insertion with the corner.', [DB, FR]),
      step("R U R'", '抬右面，让角和黄红棱配对，再一起送下。', 'Lift the right side to pair the corner with yellow-red, then put both down.',
        '前五步是十字，后三步是第一对。观察时把两段都想好，就是 Cross+1。', 'Five moves for the cross, three for the pair. Planning both in inspection gives you Cross+1.'),
    ],
    review: words('没有明显连带时，先想一个清楚的十字，再预判第一对。下一题用同一打乱，试着边做边拼。', 'If no connection stands out, plan the cross and predict the first pair. Next, try integrating a pair into this same scramble.'),
  },
  {
    id: 'split', stage: 1, title: words('把半圈拆开', 'Split a half turn'), find: 11,
    intro: words('蓝底时，白红棱可以和蓝白红角配成一对。点一下白红棱，看看它能和谁接上。', 'On a blue cross, white-red pairs with blue-white-red. Tap the white-red edge and look for its partner.'),
    scramble: blueScramble, target: 'BR', optimal: blueShort,
    steps: [
      step("D'", '把右前下方的蓝白红角送到白红棱正下方。', 'Move the blue-white-red corner directly under the white-red edge.',
        '这两块在前面白对白，在左面红对红。接下来把它们当成一整块看。', 'White matches in front, red on the left. You can now track the pair as one.'),
      step('U2 R2', '蓝红棱在后面。让蓝黄棱落在它旁边的右下，蓝橙棱来到前上方。', 'Blue-red is at the back. Put blue-yellow beside it on the right and bring blue-orange to the top front.',
        "蓝黄和蓝红排好了。再看右后的蓝白棱，最后用 B' 就能落底。倒着想，白红对要先到右后上方。", "Blue-yellow and blue-red are in order. The blue-white edge at back right can finish with B'. Work backwards. The pair needs to be at the top back right."),
      step('F U2 F', '蓝橙棱要落底，白红对还要去右后上方。怎样一趟做到？', 'Blue-orange must drop, and the white-red pair must reach the top back right. How can you do both?',
        '第一下把白红对抬上来。顶层半圈送它去右后，再补完前面的半圈。十字棱的落点没变。', 'The first front turn lifts the pair. A top half turn sends it to the back right. Finish the front turn. The cross edge lands in the same place.'),
      step("D'", '三条蓝棱都差同一格。把后面的红色送回右边。', 'Three blue edges share an offset. Move red from back to right.',
        '前三条对齐了。蓝白棱在右后，正好挨着准备好的白红对。', 'Three edges line up. Blue-white is at back right alongside the pair you prepared.'),
      step("B'", '只转后面，同时送入蓝白棱和白红对。', 'Turn the back to insert blue-white and the white-red pair together.',
        '最后一转同时完成十字和右后槽。再做一次，试着从最后的蓝白棱倒推白红对的位置。', 'One turn completes the cross and back-right slot. Try planning the pair backwards from the last blue-white edge.'),
    ],
    review: words('遇到半圈，想象它只转到一半。中途有没有一对被抬到顶层，可以顺手送走？', 'Pause a half turn in your mind. Did it lift a pair that could travel across the top?'),
  },
  {
    id: 'keep', stage: 2, title: words('留住第一槽', 'Protect one slot'), find: 9,
    intro: words('XXCross 的目标是十字加两个完整槽。点左前的绿红棱，看看它下方已归位的角。', 'Aim for the cross and two full slots. Tap green-red at front left. Its corner is already home.'),
    scramble: twoSeed + " U' L D L' U", target: 'FR FL', optimal: ["U L U' L'", 'BL FL'],
    steps: [
      step("D'", '右前只缺一条棱。把右前的角移到左前，左前的角暂时去左后。', 'Only an edge is missing at front right. Move its corner to front left and the left corner to back left.',
        '第一槽现在短暂分开了。两个好角都停在左边，接下来只动右面和顶层。', 'The first slot separates briefly. Both good corners are parked on the left, safe from right and top turns.', [DFR, DLF]),
      addEdge,
      step('D', '把两个角同时接回它们的棱下面。', 'Bring both corners back under their matching edges.',
        '借位前记住哪个方向要还，第一槽就不会丢。', 'Remember how to reverse the offset, and your first slot returns too.'),
    ],
    review: words('保护一对不一定要让它在原地不动。知道怎么把它带回来，也能放心借位。', 'Protecting a pair can mean knowing exactly how to restore it after borrowing space.'),
  },
  {
    id: 'chain', stage: 2, title: words('一对带出一对', 'One pair sets up two'), find: 8,
    intro: words('点前上方的绿橙棱。它和左前上方的角已经连好。送进右前槽时，留意原来在里面的白绿红角。', 'Tap green-orange at the top front. It is paired with the corner on its left. When you insert them at front right, follow the white-green-red corner that comes out.'),
    scramble: twoSeed + " B2 R' D' R L D L'", target: 'FR FL', optimal: ["R U' L' R' U L B2", 'FR FL'],
    steps: [
      step("R U' R'", '把现成的一对送进右前。猜猜里面原来的角会去哪儿。', 'Insert the ready pair at front right. Where will the old corner go?',
        '右前的旧角被带到前上方，和绿红棱自然接上了。第二对不用再拼。', 'The old corner comes up and joins green-red. The second pair is already built.'),
      step("L' U L", '把顶上新出现的这一对送到左前。', 'Insert the new pair at front left.',
        '左面打开，顶层送过去，左面合上。第一对始终在右边。', 'Open the left, move the pair across, then close. The first pair stays on the right.'),
      step('B2', '两对都在前面。把后上方的白蓝棱送到底。', 'Both pairs are in front. Drop white-blue from the top back.',
        '后面转半圈，两对都没受影响。', 'A back half turn leaves both pairs intact.'),
    ],
    review: words('插入第一对前，先看会被挤出来的是哪块角。那可能就是第二对的起点。', 'Before inserting a pair, identify the corner you will displace. It might start the second pair.'),
  },
  {
    id: 'double', stage: 2, title: words('两个半槽', 'Two half slots'), find: 9,
    intro: words('左前只有正确的棱，右前只有正确的角。点左前的绿红棱。能一次把两边都补完吗？', 'Front left has its edge. Front right has its corner. Tap green-red at front left. Can one insertion complete both?'),
    scramble: twoSeed + " U L D L' U'", target: 'FR FL',
    steps: [
      step('D', '把左前缺角的位置移到右前，和缺棱的位置重合。', 'Shift the left corner gap under the missing edge at front right.',
        '绿红棱留在了左前。现在右前可以同时接收一条棱和一个角。', 'The green-red edge stays on the left. Front right can now take both a corner and an edge.'),
      step("R U' R'", '右前接收绿橙棱和白绿红角。它们最后会分开。', 'Send green-orange and the white-green-red corner into front right. They will separate later.',
        '这两块颜色不配也没关系。绿橙棱已经到家，下面的角正准备去左边。', 'These two need not match. The edge is already home and the corner is headed left.', [FR, DLF]),
      step("D'", '让左边的棱接到角，右边的角也接回棱。', 'Match both edges to their corners by restoring the bottom.',
        '一次借位填了两个缺口。现在左右都是一整个槽。', 'One borrowed slot filled two gaps. Both front slots are complete.'),
    ],
    review: words('两个半槽要分开看。缺角的那一格可以转到缺棱的格子下面，一次送入两块。', 'Move the empty corner position under the missing edge. A single insertion can supply both pieces.'),
  },
  {
    id: 'combine', stage: 2, title: words('配对加借位', 'Pair and keyhole'), find: 8,
    intro: words('点前上方的绿橙棱。要进右前槽的一对已经在顶层连好了，左前槽只差中层棱。先做哪边？', 'Tap green-orange at the top front. The pair for the front right slot is ready on top. Front left needs a middle edge. Which side first?'),
    scramble: twoSeed + " B' U R' D' R U' L D L'", target: 'FR FL', optimal: ["L2 U2 L U2 L B L", 'BL FL'],
    steps: [
      rightInsert,
      step('D', '把左前的好角停到右前。两块好角都要避开左面。', 'Park the good left corner at front right. Keep both good corners clear of the left face.',
        '两块角都在右边，左面可以放心打开。', 'Both corners are on the right. You can open the left side safely.'),
      step("L' U L", '绿红棱在前上方。借左边的空位插棱。', 'Green-red is at the top front. Use the space on the left to insert it.',
        '两条中层棱都对了。先找出要转回来的那两块角。', 'Both middle edges are correct. Spot the two corners to bring back.'),
      step("D'", '撤销刚才的借位，让两边都接好。', 'Reverse the offset and join both pairs.',
        '现在只差后面的一条白棱。', 'Only the white edge at the back is missing.'),
      step('B', '让白蓝棱归位，保住前面两个槽。', 'Finish white-blue while protecting the two front slots.',
        '把不干扰前面的动作留到最后，观察时就可以先专心照顾两对。', 'Saving this independent move for last lets you concentrate on the pairs first.'),
    ],
    review: words('先处理最容易被拆掉的一对，把不会干扰它的十字棱留到最后。', 'Deal with the fragile pair first. Save the independent cross edge for last.'),
  },
  {
    id: 'order', stage: 2, title: words('为第二对铺路', 'Prepare the second pair'), find: 8,
    intro: words('点前上方的绿橙棱。第一对还没配好。注意右下角，哪一步能让它和这条棱贴上？', 'Tap green-orange at the top front. Watch the corner at bottom right. What would bring them together?'),
    scramble: twoSeed + " R2 F' D2 F L D2 L'", target: 'FR FL',
    steps: [
      step("R U2 R'", '先让右前的角贴上绿橙棱，把这对送到后上方。', 'Join the front-right corner to green-orange and move the pair to the top back.',
        '第一下已经配好。顶层半圈把它移开，右面就能安全关上。', 'The first turn pairs them. A top half turn moves them clear so the right can close.'),
      step("F' U2 F", '第一对要进右前。留意里面原来的角，它会和哪条棱连起来？', 'Insert the first pair at front right. Which edge will join the corner coming out of that slot?',
        '前面打开时，旧角跟白红棱接上。再转顶层半圈，它就碰到左后的绿红棱。', 'Opening the front joins the old corner to white-red. A top half turn takes it to green-red at back left.', [DLF, FL, FR]),
      step('L2', '只动左面，让第二对和最后一条十字棱一起落底。', 'Use the left face to finish the second pair and final cross edge together.',
        '把最后三块看成一个整体，最后只剩一次半转。', 'See the last three pieces as a unit. A single half turn is enough.'),
    ],
    review: words('推演到最后一对时，从目标倒过来看。哪一个面能把一对和十字棱一起带下去？', 'Work backwards from the finish. Which face could bring down a pair and a cross edge together?'),
  },
  {
    id: 'blue-two', stage: 2, title: words('实战双槽', 'Two slots on blue'), find: 5,
    intro: words('又是这把蓝底。点左上方的蓝黄棱。这次要让它左右各接一对。', 'Back to the blue scramble. Tap blue-yellow at top left. This time a pair will sit on each side of it.'),
    scramble: blueScramble, target: 'FR FL',
    steps: [
      step("R' U R", '让蓝黄棱和蓝黄红角在后上方接成柱块。', 'Connect blue-yellow and its red corner at the top back.',
        '右后下方的角先上来。顶层把蓝黄棱送到后面，右面转回时，角才和它接上。', 'Lift the corner from bottom back right. The top turn takes blue-yellow to the back. Closing the right face joins them.'),
      step("B' R2", '把柱块绕到前面，让黄红棱接上。', 'Move the block around to the front and pick up yellow-red.',
        '黄红这一对配好了，另一边的蓝橙棱也接到了它的角。', 'The yellow-red pair is joined. On the other side, blue-orange is connected to its corner.', [DF, DFR, FR]),
      step('D2', '先把蓝红棱从左边送回右边，给两个柱块排好位置。', 'Bring blue-red from the left to its home on the right. Make room for both blocks.',
        '前面和左边现在各有一组，接下来只要依次送入。', 'The front and left each have a group ready to go. Insert them in order.'),
      step('F', '让蓝黄棱落到前下方，右前先做成一槽。', 'Drop blue-yellow at the front and finish the first slot on the right.',
        '转前面的同时，左边的黄橙对也接上了。', 'The same front turn also joins yellow-orange on the left.', [DF, FL, DLF]),
      step('L', '让黄橙对和蓝橙棱一起落到左边。', 'Move yellow-orange and the blue-orange edge down on the left.',
        '两个前槽都好了，后面还差蓝白棱。', 'Both front slots are complete. Blue-white is still missing at the back.'),
      step("B'", '用一次后面转动收尾。', 'Finish with one back turn.',
        '先做出两个能追踪的块，再分开收尾。这条路线正好也是九步短解。', 'Follow two blocks, then finish them individually. This route also reaches the nine-move minimum.'),
    ],
    review: words('两对都很难看清时，先从一条十字棱和一个角开始。看清第一个连接，再往前多想一步。', 'When two pairs seem like too much, start with a cross edge and one corner. Find that first connection, then look one turn further.'),
  },
  {
    id: 'shelter', stage: 2, title: words('让柱块躲一下', 'Park a block'), find: DF,
    intro: words('点左上方的蓝黄棱。先用三步搭出柱块，再看看另一边的黄橙棱该去哪里。',
      'Tap blue-yellow at the top left. Start with a three-move block and look ahead to yellow-orange on the other side.'),
    scramble: blueScramble, target: 'FR FL', optimal: blueDouble, buildFrom: blueShort,
    steps: [
      step("R' U R", '让蓝黄棱和右后下方的蓝黄红角在后上方相接。',
        'Bring blue-yellow together with the blue-yellow-red corner from the bottom back right. They should meet at the top back.',
        '右面先打开，顶层把蓝黄棱送到后上方，关上右面时角正好靠过来。',
        'Open the right face. The top carries blue-yellow to the back. Closing the right face brings the corner alongside it.', [DF, DFR]),
      step('F', '把蓝白棱落到前下方，同时把黄红棱送进右前槽。',
        'Drop blue-white to the bottom front and send yellow-red to the front right slot.',
        '黄红棱可以留在原地等它的角。后面的柱块也没动。',
        'Yellow-red is home. Its corner can come to it. The block at the back is still together.', [DB, FR]),
      step('B2', '让后上方的柱块落底，蓝黄棱要和蓝白棱相对。',
        'Bring the block down at the back with blue-yellow opposite blue-white.',
        '三条蓝棱都差半圈。蓝橙棱在左后，等底层对齐就能带上它的角。',
        'Three blue edges need a half turn. Watch blue-orange at the back left. The bottom turn can bring its corner to it.', [DF, DFR, DL]),
      step('D2', '把三条蓝棱一起对准中心。观察两个角会接到谁。',
        'Match all three blue edges to their centres. Which pieces will the two corners meet?',
        "右前已完成。左后有蓝橙棱连着蓝黄橙角，L' 就能一起落下。先别急着拧。",
        "The front right slot is done. At the back left, blue-orange is attached to blue-yellow-orange. Pause before dropping them with L'.", [DFR, DL, DLF]),
      step("B L2 B'", '黄橙棱要从左上到左下。直接转左面会带走左后的柱块，能先让柱块躲一下吗？',
        'Yellow-orange needs to travel from top left to bottom left. A left turn also moves the block at the back. Can you park it first?',
        "B 把柱块带出左面，L2 把黄橙棱送到底下，B' 带回柱块。三块现在连在一起了。",
        "B moves the block off the left face. L2 drops yellow-orange. B' brings the block back and joins all three pieces.", [FL, DLF, DL], words('让柱块躲一下', 'Move the block clear')),
      step("L'", '还记得原来的最后一转吗？让蓝橙棱和黄橙这一对同时归位。',
        'Remember the original last turn? Bring blue-orange and the yellow-orange pair home together.',
        '原来只差一条十字棱，现在同一转还完成了左前槽。回看刚才的三步，只有黄橙棱需要换位置。',
        'The same last turn now finishes the front left slot too. In the three added turns, only yellow-orange had to change place among the eight target pieces.', [DL, FL, DLF]),
    ],
    review: words('从最后一转往回找缺口。要移一条棱，先把挡路的柱块挪开，送棱，再把柱块带回来。',
      'Work back one turn to find the missing edge. Move the block aside, send the edge across, then restore the block.'),
  },
  {
    id: 'twist', stage: 2, title: words('只差角的朝向', 'Turn the corner'), find: BR,
    intro: words('从白红棱开始。沿用拆半圈的思路，看看左前下方的蓝白橙角能不能搭上最后两转，回到左后槽。',
      'Start with white-red. Reuse the split half turn and look for a way to bring blue-white-orange along for the final two turns.'),
    scramble: blueScramble, target: 'BR BL', optimal: blueDouble, buildFrom: ["D' U2 R2 F U2 F D' B'", 'BR'],
    steps: [
      step("D'", '让蓝白红角从右前下方来到白红棱下面。', 'Bring blue-white-red from the bottom front right to the white-red edge.',
        '白红对接好了。另一边的蓝白橙角也到了左后下方，蓝色朝下。',
        'White-red is paired. Blue-white-orange is at the bottom back left with blue facing down.', [DRB, BR, DBL]),
      step('U2 R2', '把蓝黄棱送到右下方，和后面的蓝红棱排好相对位置。',
        'Put blue-yellow at bottom right, beside blue-red at the back.',
        '蓝橙棱在前上方，可以用前面半圈落底。转到一半时记得送走白红对。',
        'Blue-orange at top front needs a half turn to drop. Move the white-red pair away halfway through.', [DF, DR, DL]),
      step('F U2', '先只转前面四分之一圈，把白红对抬起来，再用顶层送到右后上方。',
        'Turn the front just a quarter turn, then carry the white-red pair to the top back right.',
        '还差一下 F。先看左后下方的蓝白橙角，它的位置对了，蓝色却需要朝后。',
        'Save the remaining front turn. Blue-white-orange is in the right spot at the bottom back left, but blue needs to face back.', [BR, DRB, DBL], words('先留下一转', 'Save one turn')),
      step("B'", '先别补前面。怎样让左后下方的蓝白橙角来到左后上方，白红对同时入槽？',
        'Wait before finishing the front. Lift blue-white-orange to the top back left while slotting white-red.',
        '白红对先停在右后槽。蓝白橙角来到顶层，蓝色朝左，可以借前面那一转改变朝向。',
        'White-red is parked in the back right slot. Blue-white-orange is on top with blue facing left. The saved front turn can change its orientation.', [DBL, BR, DRB], words('先把角抬上来', 'Lift the corner')),
      step("U' F", '下一步要用顶层半圈让蓝色朝后。现在先让蓝色朝前，再借原来的前面那一转，把角送到右前上方。',
        'A top half turn will point blue to the back. First point blue to the front, then use the saved front turn to reach the top front right.',
        "U' 让蓝色朝前。F 把角带到右前上方，蓝色仍朝前，白色朝上。蓝橙棱也照计划落底。",
        "U' turns blue to the front. F carries the corner to the top front right, blue still in front and white on top. Blue-orange drops as planned.", [DBL, DL], words('盯住蓝色贴纸', 'Track the blue sticker')),
      step('U2 B', '角先回左后上方，再把刚才借用的后面转回去。注意蓝色朝哪。',
        'Return the corner to the top back left, then undo the borrowed back turn. Watch the blue sticker.',
        '蓝白橙角回到左后下方，蓝色改成朝后。对比直接补 F，另外七个目标块的位置和朝向都一样。',
        'Blue-white-orange is back at the bottom back left, blue facing back. The other seven target pieces match a plain F in both position and orientation.', [DBL, BL, DRB], words('把角送回原位', 'Return the corner')),
      step("D'", '现在照原路走，让蓝红棱对上右边的中心。', 'Resume the old plan. Line up blue-red with the centre on the right.',
        '从后面看，上下各有一对，蓝白棱夹在中间。最后一转能把它们一起送回家。',
        'Look at the back. There is one pair above blue-white and one below. The same last turn will bring them home.', [BL, BR, DB], words('回到原来的结尾', 'Resume the original finish')),
      step("B'", '同时完成两个后槽和最后一条十字棱。', 'Finish both back slots and the last cross edge together.',
        '从八步 XCross 多走四步。只改了一小段，最后两步一模一样。',
        'Four more turns than the eight-move XCross. Only one section changed. The final two turns stayed the same.', [DBL, DRB, DB]),
    ],
    review: words('目标角的位置对了也要看朝向。把角送到顶层，借一次本来就要做的转动，再把它送回。',
      'Even a corner in the right place can face the wrong way. Take it to the top, borrow a planned turn and return it.'),
  },
];

function targets(label: string) {
  return label.split(' ').filter(Boolean).map(name => slots.find(s => s.name === name)!);
}

function teachingPlan(pos: Lesson['pos'], drill: Drill) {
  return inspect(pos.start, drill.steps.flatMap(s => parseMoves(s.moves)), targets(drill.target))!;
}

export function annotate(lesson: Lesson) {
  const { pos, stage, guide } = lesson;
  let notes = pos.yaw ? undefined : drills.find(d => d.stage === stage && d.scramble === pos.scramble
    && pos.bottom === (d.scramble === blueScramble ? 'B' : 'W')
    && d.steps.map(s => s.moves).join(' ') === formatMoves(guide.moves)
    && d.target === guide.targets.map(x => x.name).join(' '));
  let end = 0;
  let beats = decisions(guide, notes?.steps.map(s => (end += parseMoves(s.moves).length)));
  if (lesson.bridge?.result === 'edit') {
    const edit = editBetween(lesson.bridge.base, guide)!;
    const cuts = new Set([edit.from, edit.to]);
    for (const b of beats) {
      if (edit.to - edit.from <= 3 && b.to > edit.from && b.to < edit.to) continue;
      cuts.add(b.to);
    }
    const sorted = [...cuts].filter(Boolean).sort((a, b) => a - b);
    if (sorted.length !== beats.length || beats.some((b, i) => b.to !== sorted[i])) {
      notes = undefined;
      beats = decisions(guide, sorted);
    }
  }
  return { lesson, beats, notes };
}

export function readDrill(drill: Drill) {
  const { scramble, stage } = drill;
  const pos = position(scramble, scramble === blueScramble ? 'B' : 'W');
  const guide = teachingPlan(pos, drill);
  const shortest = drill.optimal ? inspect(pos.start, parseMoves(drill.optimal[0]), targets(drill.optimal[1]))! : guide;
  const sister = drills.find(d => d !== drill && d.stage === stage && d.scramble === scramble);
  const alternative = sister && sister.steps.map(s => s.moves).join(' ') !== formatMoves(shortest.moves)
    ? teachingPlan(pos, sister) : undefined;
  const bridge = drill.buildFrom ? {
    base: inspect(pos.start, parseMoves(drill.buildFrom[0]), targets(drill.buildFrom[1]))!, result: 'edit' as const,
  } : undefined;
  return annotate({ pos, stage, guide, shortest, count: 0, min: shortest.moves.length, alternative, bridge });
}

/** A y symmetry relabels *both* the scramble and every turn in the lesson.
 * It preserves distance and physical connections. It is not a camera change:
 * the learner must find the right pieces and the correct new faces. Never
 * reuse directional prose from the original exercise on a rotated position. */
export function turnDrill(drill: Drill, quarterTurns: number) {
  const { lesson: source, beats } = readDrill(drill);
  const yaw = Y_ROT_LABEL[quarterTurns];
  const rotate = (alg: string) => rotateMovesToFrame(alg, yaw);
  const scramble = originalFrame(source.pos.orientation, rotate(source.pos.setup));
  const pos = position(scramble, source.pos.bottom);
  const lesson = turnLesson(source, pos, quarterTurns);
  return { lesson, beats: decisions(lesson.guide, beats.map(b => b.to)) };
}
