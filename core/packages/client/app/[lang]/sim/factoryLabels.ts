import { hasSpareFeet, type MaglevSettings } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { GAN16 } from '@/lib/wca-hardware/kits';
import type { FactoryChoice } from './factorySelection';

type Translate = (zh: string, en: string) => string;

export function cubeRootEditions(t: Translate) {
  return { original: t('贴纸', 'Stickers'), matte: t('磨砂', 'Matte'), uv: t('亮面', 'Glossy') };
}

export function magneticRods(t: Translate, model: MaglevSettings['model'] | undefined, limited = false) {
  return limited
    ? [t('弱', 'Weak'), t('中', 'Medium'), t('强', 'Strong')]
    : model === 'mfg-large'
    ? [t('弱 黄绿棒', 'Weak Lime'), t('中 透明白棒', 'Medium Clear White'), t('强 浅蓝棒', 'Strong Light Blue')]
    : model === 'mfg-compact'
      ? [t('弱 绿棒', 'Weak Green'), t('中 黄棒', 'Medium Yellow'), t('强 深蓝棒', 'Strong Dark Blue')]
      : [t('弱 蓝棒', 'Weak Blue'), t('中 白棒', 'Medium White'), t('强 绿棒', 'Strong Green')];
}

// Keep selector values and their physical meaning identical in the simulator
// and in both lab columns. Only the layout and the shorter lab headings differ.
export function tuningLabels(t: Translate, choice: FactoryChoice) {
  const { hardware: hw } = choice;
  const { id, controls: c } = hw;
  const model = choice.legacy?.model;
  const removable = id === GAN16 || id === '333-gan17';
  const rods = removable || model === 'mfg-large' || model === 'mfg-compact'
    ? magneticRods(t, model, !!hw.surface?.stickerKit) : undefined;
  const magnetic = id === 'clock-estar' ? ['4 / 2', t('6 / 2（原装）', '6 / 2 (stock)'), '8 / 2', '6 / 3']
    : id === '222-tengyun-plus' ? [t('1 强', '1 Strong'), t('2 中', '2 Medium'), t('3 弱', '3 Light')]
    : id === '222-gan251-m' ? [t('- 弱', '- Light'), t('0 中', '0 Medium'), t('+ 强', '+ Strong')] : rods;
  const feet = hasSpareFeet(hw);
  const cap = feet ? t('棱脚', 'Edge feet') : id === 'pyram-bell-v2' ? t('尖角磁力', 'Tip magnets')
    : id === 'sq1-estar' ? t('翻切磁力', 'Slice magnets')
    : id === '333-vin3' ? t('离心调节', 'Centrifugal adjustment') : id === '333-zhanchi-v5' ? t('盖轴磁力', 'Cap-to-axis magnets') : t('中心盖', 'Center caps');
  const carriers = feet ? [t('绿透斥磁', 'Clear green, repelling'), t('红透无磁', 'Clear red, non-magnetic')]
    : id === 'sq1-estar' ? [t('原装', 'Stock'), t('加装两枚磁铁', 'Two extra magnets')]
    : id === 'pyram-bell-v2' ? [t('原装', 'Stock'), t('加装磁铁', 'Extra magnets')]
    : id === '333-vin3' ? [t('内向（轻快）', 'Inward (light)'), t('外向（稳重）', 'Outward (stable)')]
    : id === '333-zhanchi-v5' ? [t('白色（无磁）', 'White (none)'), t('绿色（弱）', 'Green (weak)'),
      t('淡紫（中）', 'Lavender (medium)'), t('橙色（强）', 'Orange (strong)')] : undefined;
  const springs = /^([567])\1\1-mgc[567]$/.test(id) || id === '555-nezha' || id === '666-shadow-v3';
  const nuts = id === '222-gan251-m' || id === '222-gan251-v2' || id === 'pyram-gan';
  const forces = id === 'pyram-gan'
    ? [t('紫 1.8 N', 'Purple 1.8 N'), t('蓝 2.1 N', 'Blue 2.1 N'), t('绿 2.5 N', 'Green 2.5 N'), t('黄 3.4 N', 'Yellow 3.4 N')]
    : [t('紫 0.9 N', 'Purple 0.9 N'), t('蓝 1.7 N', 'Blue 1.7 N'), t('绿 2.1 N', 'Green 2.1 N'), t('透明 2.5 N', 'Clear 2.5 N')];
  const tension = nuts ? forces : id === '555-nezha' ? [t('原装', 'Stock'), t('备用', 'Spare')]
    : id === '666-shadow-v3' ? [t('原装', 'Stock'), t('加硬', 'Firm')]
    : springs && c.tension === 3 ? [t('软', 'Light'), t('标准', 'Standard'), t('硬', 'Firm')] : undefined;
  const travel = nuts ? ['0.6 mm', '0.8 mm'] : undefined;
  return { nuts, springs, tension, travel, rods, cap, carriers, magnetic, removable };
}
