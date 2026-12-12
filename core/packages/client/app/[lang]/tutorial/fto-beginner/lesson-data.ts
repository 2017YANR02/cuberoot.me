import type { Msg } from '@/i18n/tr';
import { lesson, phase, words, type Chapter } from './lesson-model';

const practice = (id: string, title: Msg, alg: string, note: Msg) =>
  lesson(id, title, [{ alg, title, note }]);

export const basics: Chapter = { id: 'basics', title: words('拿法与记号', 'Grip and moves'), lessons: [
  lesson('face-turn', words('认识三种块', 'Recognize the three piece types'), [
    { ...phase('', '棱块', 'Edges',
      '棱块位于两个角之间，每块有两种颜色，各在相邻的一面。',
      'Edges sit between two corners. Each has two colors, one on each adjoining face.'),
      ftoPieceFocus: 'edges' },
    { ...phase('', '角块', 'Corners',
      '角块位于八面体的尖端，每块有四种颜色。拖动模型，可以从不同方向看同一个角块。',
      'Corners sit at the tips of the octahedron. Each has four colors. Drag the model to see the same corner from different angles.'),
      ftoPieceFocus: 'corners' },
    { ...phase('', '三角块', 'Triangles',
      '每块三角块只有一种颜色，每面有三块。',
      'Triangles are also called centres. Each has one color, and there are three on every face.'),
      ftoPieceFocus: 'centers' },
  ], { setup: '', sourceSeconds: 21 }),
  lesson('layers', words('转动记号与握持方向', 'Move notation and puzzle orientation'), [
    phase("B B'", '单层转动与方向', 'Face turns and direction',
      '开场白面是 B，黄面是 F。正对要转的面看，B 将白面顺时针转三分之一圈，B′ 把它转回。',
      'The starting white face is B and yellow is F. Looking straight at the white face, B turns it clockwise by one third of a turn and B′ reverses it.'),
    phase('Rw', '宽层转两层', 'A wide move turns two layers',
      'R 在默认配色里是灰面。Rw 一起转灰色外层和紧靠它的中层。只有中层转时写 Rs。底下的进度可以来回拖，点重置视角可回到示范拿法。',
      'R starts as the gray face. Rw moves its outer layer and the adjacent middle layer together. Rs would turn just the middle slice. Scrub the progress bar to compare, or reset the view to return to the teaching grip.'),
    phase("Rw' Fo", '转体只是换拿法', 'A rotation changes the grip',
      '先把宽层转回，再做 Fo。它绕 F 面的轴转整颗魔方，各格之间的相对位置没变。视频里偶尔会用不同的字母，跟本站演示时以本站拿法为准。',
      'Undo the wide move, then play Fo. It rotates the entire puzzle around the F axis, keeping the pieces together. The source videos use other grips as well. Match the on-screen grip when following these examples.'),
  ], { setup: '' }),
  lesson('flips', words('认识雪橇锤与反手锤', 'Recognize Sledge and Hedge'), [
    phase('S', '雪橇锤 S', 'Sledge (S)',
      '观察角和旁边的三角块怎样一起翻。一次手法翻两组，另一组的朝向保留。手里转之前，先指出你想翻的那一组。',
      'Watch how corners and their neighboring triangles flip together. A flip turns two groups while a third keeps its orientation. Before copying the move, point to the group you want to flip.'),
    phase("S' H", '反手锤 H', 'Hedge (H)',
      '播放器先撤销雪橇锤，再播放反手锤。比较两种手法会把侧面的一对送到黄面的哪一边。',
      'The player first undoes the Sledge, then plays the Hedge. Compare where the two moves carry a side-facing pair on yellow.'),
  ], { setup: '', view: { x: 0.89, y: -0.30, z: Math.PI }, sourceSeconds: 82 }),
] };

// OnlineCube's face letters are translated to the same EIF frame as the main course.
export const layerByLayer: Chapter = {
  id: 'layer-by-layer', title: words('另学层先法', 'Try layer by layer'), lessons: [
    practice('yellow-edges', words('先放三条黄棱', 'Place the three yellow edges'), "U'",
      words('白面向上、黄面向下。先选一条黄棱定好黄面位置，另两条按侧色找槽。黄绿棱可以先移到紫面与绿面的公共棱位，最后转绿面把它送下去。底下放错的棱可以从原路提上来。',
        'Hold white up and yellow down. The first yellow edge fixes the yellow face. Use the side colors to place the other two. Stage the yellow–green edge between purple and green, then turn green to drop it into place. Lift a wrongly placed edge out the same way.')),
    practice('yellow-corners-right', words('从右侧插黄角', 'Insert a yellow corner from the right'), 'Bl',
      words('把空槽转到朝前的尖端。黄角另外三个颜色能帮你找槽；看它能否同时接上那两条黄棱。把角放到上方右尖端，黄色朝侧边，然后转前面送下去。',
        'Bring the empty slot to the front tip. Use the other three colors to identify the corner and check both neighboring yellow edges. Place it at the upper-right tip with yellow facing sideways, and turn the front face to insert it.')),
    practice('yellow-corners-left', words('从左侧插黄角', 'Insert a yellow corner from the left'), "Bl'",
      words('角在上方左尖端时，用相反方向送进同一个槽。角已在底下但方向错了时，先转前面把它提出来，再重新插入。',
        'From the upper-left tip, turn the front the other way to fill the same slot. If the corner is already in the bottom but twisted, turn the front to lift it out before reinserting.')),
    practice('middle-right', words('中层棱：向右插', 'Middle edge: insert right'), "Bl B Bl B' Bl'",
      words('六条中层棱都没有黄和白。在顶层找一条，先对齐朝外的那一色。另一色指出它应该进左槽还是右槽。此例右插。若棱卡在错误槽里，用同样方法把它顶出来。',
        'The six middle edges have neither white nor yellow. Find one on top and align its outward sticker. Its other color tells you which slot to use. This example goes right. Use the same move to lift a trapped edge out of a wrong slot.')),
    practice('middle-left', words('中层棱：向左插', 'Middle edge: insert left'), "Bl' B' Bl' B Bl",
      words('先对好前面的颜色，另一色若对应左槽就用镜像手法。中层结束时绕一圈，检查六条棱的两面。',
        'Align the front sticker first. If the other color belongs on the left, use the mirror insertion. Check both stickers on each of the six middle edges when done.')),
    practice('white-corners', words('顶层先归位，再翻白角', 'Position and flip the white corners'), "D' Br D Br' Bl Br' Bl' Br",
      words('转白面，直到角块的四种颜色属于这个角位。三个白角都归位后，如果有两个白角的白色都朝侧面，就把这两个角摆在靠前的两个尖端，再播放翻角手法。',
        'Turn white until the corner colors fit their positions. Once all three corners are in place, if two white stickers still face sideways, hold those corners at the two front tips and play the flip.')),
    practice('white-edges-left', words('白棱向左循环', 'Cycle white edges left'), "Br' B Br' B' Br' B Br'",
      words('前面的白棱属于左侧时，用这一组循环。做完检查角和棱的侧色。剩下的三角块留到最后。',
        'When the front white edge belongs to the left, use this cycle. Check the side colors on the corners and edges afterward. Leave the small triangles for the last step.')),
    practice('white-edges-right', words('白棱向右循环', 'Cycle white edges right'), "Br B' Br B Br B' Br",
      words('前面的白棱属于右侧时，用另一方向。若三条棱都与旁边的角颜色吻合，就直接进入最后一步。',
        'If the front edge belongs to the right, use the other direction. If all three edge side colors already match their corners, skip to the last step.')),
    practice('center-triangles', words('最后用三循环归位三角块', 'Finish the triangles with a three-cycle'), "B L' B' Br' B Br B L B' Br' B' Br",
      words('白、绿、橙、灰是一组，黄、红、蓝、紫是另一组。每次只处理一组：转待补的面和供块的面，把错块和同色块送到演示的两个位置。做三循环，再按相反顺序撤销这两次准备转。',
        'White, green, orange, and gray form one family; yellow, red, blue, and purple form the other. Work on one family at a time. Set up the target and donor faces as shown, run the three-cycle, then undo your two setup turns in reverse order.')),
  ],
};
