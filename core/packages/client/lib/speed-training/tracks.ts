import type { SpeedTrack } from '@cuberoot/shared/teaching';
import type { Copy } from '@cuberoot/shared/speed-training';

export const TRACKS = {
  cross: {
    title: { zh: '十字起手', en: 'Plan the cross' },
    tip: { zh: '先想好两步，做完十字再检查四个侧色。', en: 'Plan two moves ahead. Check all four sides when you finish.' },
    timing: 'cross',
    check: { zh: '请学生先指出参考棱，再闭眼做。睁眼后逐一检查四个侧面。', en: 'Ask for a reference edge, then a blind attempt. Check all four sides afterwards.' },
    href: '/tutorial/3x3-cross?step=lesson-7',
    link: { zh: '看十字实例', en: 'Cross examples' },
  },
  slot: {
    title: { zh: '半槽与钥匙孔', en: 'Half slots and keyhole' },
    tip: { zh: '十字拧完先停，看看顺手多留了哪一块。', en: 'Stop at the cross and see which extra piece you saved.' },
    timing: 'cross',
    check: { zh: '让学生指给你看多留了哪一块，再说清借哪个空槽、最后怎么还。', en: 'Ask which piece was saved, which empty slot to borrow and how to restore it.' },
    href: '/tutorial/3x3-cross?step=lesson-8',
    link: { zh: '看拓展十字', en: 'Extended crosses' },
  },
  recon: {
    title: { zh: '2.93 秒复盘', en: 'The 2.93 solve' },
    tip: { zh: '同一题想两条十字路线，看看哪条更好接第一对。', en: 'Think of two crosses for one scramble. Which one makes the first pair easier?' },
    timing: 'cross',
    check: { zh: "请学生说一遍 D' 的作用，比较两种做法之后，黄红蓝角分别在哪里。", en: "Ask why D' matters and where the yellow–red–blue corner ends up on each path." },
    href: '/recon/3093',
    link: { zh: '看比赛原解', en: 'Competition solve' },
  },
  pairs: {
    title: { zh: '多向 F2L', en: 'F2L from every side' },
    tip: { zh: '这一对快进槽时，放慢手速，先看下一对的角。', en: 'Slow down as this pair goes in. Look for the next corner.' },
    timing: 'f2l',
    check: { zh: '先让学生用手指认槽位，再把整颗魔方转半圈，同一对换个方向再做。', en: 'Ask for the slot, rotate the whole cube halfway and repeat the same pair.' },
    href: '/tutorial/f2l',
    link: { zh: '学四种基态', en: 'Four basic cases' },
  },
  oll: {
    title: { zh: '基础 OLL', en: 'Basic OLL' },
    tip: { zh: '只勾选 OCLL（7 种）和 T（2 种），就能练这节课的 9 种形状。', en: 'Select only OCLL (7) and T (2) to practise the nine cases in this lesson.' },
    timing: 'oll',
    check: { zh: '随机换顶层方向，要求先说识别点再拧。顶面同色就停，侧面排列留给 PLL。', en: 'Change the top angle. Ask for a recognition cue before turning. Stop at a solid top and leave permutation to PLL.' },
    href: '/alg/3x3/oll/select',
    link: { zh: '去公式训练', en: 'Algorithm trainer' },
  },
} satisfies Record<SpeedTrack, { title: Copy; tip: Copy; timing: 'cross' | 'f2l' | 'oll'; check: Copy; link: Copy; href: string }>;
