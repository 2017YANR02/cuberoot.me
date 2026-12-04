'use client';

import { buildSimpleOptions, renderCubeSVG } from '@cuberoot/visualcube';
import { tr } from '@/i18n/tr';
import { CORNER_POSITION } from './content';

const cornerDiagram = renderCubeSVG({
  ...buildSimpleOptions({ view: 'plan', mask: 'coll', sch: 'yogwrb', size: 144, alg: CORNER_POSITION }),
  arrows: 'U2U8-s8,U8U2-s8',
});
const purpose = { zh: 'J 公式用来调整顶角位置', en: 'The J algorithm repositions the top corners' };
const segments = { zh: '分为三段：开头 → 右公式（学过） → 收尾', en: 'Three parts: Opening → Right trigger (already learned) → Finish' };
const swap = { zh: '双向箭头连接右侧的两个顶角，表示它们互换位置', en: 'A two-headed arrow connects the two right-hand top corners to show that they swap positions' };

export default function JFormulaReference() {
  return <div className="lbl-j-reference">
    <span className="puzzle-art" role="img" aria-label={tr(swap)}
      dangerouslySetInnerHTML={{ __html: cornerDiagram }} />
    <p>{tr(purpose)}<span>{tr(segments)}</span></p>
  </div>;
}
