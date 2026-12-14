import type { Text } from '../components/course-template/lesson';
import { bilingual as t, sectionFromDemo, type ComparisonDiagram } from '../components/course-template/studio/studio-model';

function pair(id: string, title: Text, note: Text, slot: 'back' | 'right', color: 'L' | 'F' | 'B',
  groupStart?: ComparisonDiagram['groupStart']): ComparisonDiagram {
  return {
    id, title, note, groupStart, order: 3, setup: '', focus: {}, opacity: .35, hideUnselected: true,
    stickerPaint: {
      D4: 'U', D1: 'U', F7: 'R',
      ...slot === 'back' ? { D7: 'U', B7: color } : { D5: 'U', R7: color },
    },
  };
}

export const edgePairs = sectionFromDemo('pairs', {
  title: t('两块关系', 'Edge pairs'),
  intro: t('先忽略侧面中心，只看两条底面块的位置和侧色。',
    'Ignore the side centers. Compare the positions and side colors of the two bottom edges.'),
  setup: '', focus: {}, phases: [],
}, { kind: 'gallery', diagrams: [
  pair('seesaw', t('跷跷板', 'Seesaw'), t('位置相对，侧色相对', 'Opposite positions, opposite colors'), 'back', 'L',
    { title: t('正确', 'Correct'), tone: 'positive' }),
  pair('v', t('V 形', 'V shape'), t('位置相邻，侧色相邻，顺序正确', 'Adjacent colors in the right order'), 'right', 'F'),
  pair('apart', t('邻色放在对面', 'Adjacent colors facing opposite ways'),
    t('位置相对，侧色相邻', 'Opposite positions, adjacent colors'), 'back', 'F',
    { title: t('错误', 'Incorrect'), tone: 'negative' }),
  pair('together', t('反色放在旁边', 'Opposite colors side by side'),
    t('位置相邻，侧色相对', 'Adjacent positions, opposite colors'), 'right', 'L'),
  pair('reversed', t('顺序颠倒', 'Reversed order'),
    t('位置相邻，侧色相邻，顺序错误', 'Adjacent colors in the wrong order'), 'right', 'B'),
] });
