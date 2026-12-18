import { bilingual as t, sectionFromDemo } from '../components/course-template/studio/studio-model';
import { blank, cue, gallery, guidedCard, observe, stickers } from './cross-gallery';

// Keep the practice scrambles and the starting positions of the four cards in sync.
const scrambles = ["B R' D R' F' R'", "R F L' U' r' U' r D", 'R F L D F2 R2', "B' F L' D F' R'"] as const;

export const fullCrossExamples = gallery('full-cross', t('完整十字实例', 'Full cross examples'),
  t('白心朝下，红心朝前。先看四条白棱的位置，想好起手，再看每次转动怎样带动下一条棱。',
    'Hold white down and red in front. Find all four white edges and choose a first turn. Watch how each turn sets up the next edge.'), [
    guidedCard('three-rights', scrambles[0], "R F R D' R B'",
      t('三次 R 都同向，从下下手开始能少换手。', 'All three R turns go clockwise. Try a DD grip to reduce regrips.'),
      [observe([stickers.blue], '白蓝的白格朝右，先把它带到中层', 'White on the blue edge faces right. Bring it to the middle')], {
        pauses: [
          cue(1, 'orange', '放下蓝，橙就会接替蓝来到右前方', 'Insert blue and orange will take its place at the front right'),
          cue(2, 'red', '红在右后方，转 R 就能放到蓝旁边', 'Red is at the back right. R places it next to blue'),
          cue(3, 'green', '把蓝对面的空位转到右下，留给绿', 'Bring the gap opposite blue to the bottom right for green'),
          cue(4, 'orange', '第三次转 R，放下绿的同时把橙带到后面', 'The third R inserts green and carries orange to the back'),
        ],
      }),
    guidedCard('wide-right', scrambles[1], "D' r' U r U L F' R'",
      t("小写 r 表示右边两层一起转。看 r' U r 怎样单独放下橙。", "Lowercase r turns both right layers. Watch how r' U r inserts orange."),
      [observe([stickers.green], '把绿移到前下方，等红来替换它', 'Bring green to the front bottom so red can replace it')], {
        pauses: [
          cue(2, 'orange', '白心暂时朝后，把橙从左上转到后上', 'White now faces back. Move orange from the upper left to the top back'),
          cue(3, 'orange', '转回右边两层，白心和橙就会一起朝下', 'Undo the wide turn to bring the white center and orange down together'),
          cue(4, 'red', '把红转到左上方，下一步就能和蓝一起转', 'Bring red to the upper left so it turns with blue'),
          cue(6, 'green', '用红换出绿，绿就到了右前方', 'Replace green with red to bring green to the front right'),
        ],
      }),
    guidedCard('bottom-chain', scrambles[2], "R2' F2 D' L' F' R'",
      t("从上手做 R2'，做完 D' 换回中手，再用拇指做 F'。", "Start R2' from a U grip. After D', regrip to home and try F' with your thumb."),
      [observe([stickers.red, stickers.green], '红和绿的白格都朝侧面，先把两条棱送到底层', 'Both white stickers face sideways. Bring red and green to the bottom layer')], {
        pauses: [
          cue(2, 'orange', '转底层让橙对齐，同时把红送到蓝所在的左面', 'Align orange and bring red to the left face with blue'),
          cue(3, 'blue', '放下蓝，红就会被带到左前方', 'Inserting blue brings red to the front left'),
          cue(4, 'red', '轮到红带动绿，最后只差右面一转', 'Now red sets up green for the last right turn'),
        ],
      }),
    guidedCard('opposite-finish', scrambles[3], "R F D' L F' B",
      t("从下手开始。最后的 F' 和 B 互不影响，熟练后试着同时做。", "Start with a D grip. The last two turns, F' and B, can be done together."),
      [observe([stickers.orange], '绿和橙的相对位置不对，先把橙移出来', 'Green and orange are out of order. Take orange out first')], {
        pauses: [
          cue(1, 'blue', '让橙暂时占住前下的位置，把蓝换到左边', 'Park orange at the front bottom and move blue to the left'),
          cue(2, 'green', '把绿对齐右面，橙就会跟着转到左边', 'Align green on the right to bring orange to the left'),
          cue(3, 'blue', '左面有三条白棱，一次 L 就能同时调整它们', 'Three white edges share the left face. One L moves all three'),
          cue(4, 'red', '蓝归位，红在前，橙在后，分别放下就行', 'Blue is in place. Insert red at the front and orange at the back'),
        ],
      }),
  ]);

export const practiceScrambles = sectionFromDemo('practice-scrambles', {
  title: t('跟着摆题', 'Set up the four cases'),
  intro: t('每题都从复原的白十字开始，白底红前。选好编号，照着转。先试着自己还原，再打开卡片看解法。',
    'Start with a solved white cross, white down and red in front. Follow the moves for the case you want, then try solving it before opening the card.'),
  setup: 'x2 y', focus: { centers: 'all', wings: ['w'] },
  phases: scrambles.map((moves, i) => {
    const title = t(`案例 ${i + 1}`, `Case ${i + 1}`);
    return { title, note: blank, stageTitle: { label: title, showOnCube: false }, moves, setup: 'x2 y', showAlg: true };
  }),
}, { independentStages: true, dialogParentId: 'full-cross' });
