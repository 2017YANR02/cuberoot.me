import type { Text } from '../components/course-template/lesson';
import { bilingual as t, sectionFromDemo } from '../components/course-template/studio/studio-model';

const sideFaces = ['F', 'R', 'B', 'L'];
const middleEdgeSlots = sideFaces.flatMap(face => [face + '3', face + '5']);
const bottom = ['D1', 'D3', 'D5', 'D7'];
function positionDiagram(id: string, title: Text, note: Text, slots: string[]) {
  return {
    id, title, note, order: 3 as const, setup: '', focus: {}, opacity: .5, hideUnselected: true,
    stickerPaint: Object.fromEntries(['D4', ...slots].map(slot => [slot, 'U' as const])),
  };
}

export function edgePositionGallery(id: string, navTitle: Text) {
  return sectionFromDemo(id, {
    title: t('看白格的位置', 'Where is the white sticker?'),
    intro: t('图中标出所有可能的位置。忽略侧色，看白格几步能朝下。',
      'Each diagram shows all possible positions. Ignore the side color. How many moves does it take to get white facing down?'),
    setup: '', focus: {}, phases: [],
  }, { kind: 'gallery', navTitle, diagrams: [
    positionDiagram('good', t('好块', 'Good edge'),
      t('白格在顶面、底面或中层，最多转 1 步就能朝下。', 'White is on the top face, bottom face or middle layer. It takes at most one move to face down.'),
      ['U1', 'U3', 'U5', 'U7', ...bottom, ...middleEdgeSlots]),
    positionDiagram('bad', t('坏块', 'Bad edge'),
      t('白格在上层或下层侧面，转两步才能朝下。', 'If white faces sideways in the top or bottom layer, it takes two moves to get it facing down.'),
      sideFaces.flatMap(face => [face + '1', face + '7'])),
    positionDiagram('bottom', t('底面块', 'Bottom edge'),
      t('白格已经朝下，属于好块。侧色对齐中心才算归位。', 'White already faces down, so this is a good edge. It is solved only when its side color matches the center.'), bottom),
  ] });
}
