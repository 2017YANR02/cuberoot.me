import { GAN16, retailBox } from '@/lib/wca-hardware/kits';
import { boxContents, type RetailPart } from '@/lib/wca-hardware/kits/contents';
import type { BoxSpec, PartKind } from '@/lib/wca-hardware/kits/types';
import type { FactoryChoice } from '../factorySelection';
import { kitItems, type KitItem } from './inventory';
import { prepareParts } from './pack/parts';
import { canOpen, handleSound, paper, retailPlan, type Chapter, type RetailPlan } from './pack/plan';
import { requestPackFrame } from './pack/print';
import { duration, layTime } from './unboxScene';
import type { Cue } from './unboxAudio';

type Translate = (zh: string, en: string) => string;
type Inventory = { title: string; items: KitItem[] }[];

const steps: Chapter[] = [
  [0, 0, ['外包装', 'Box']], [2.55, 3.24, ['身份卡', 'ID card']],
  [3.76, 6.14, ['配件', 'Kit']], [6.35, 8.08, ['收纳盒', 'Case']],
  [8.42, 9, ['取出魔方', 'Lift out']], [9.6, 11.34, ['磁棒', 'Rods']],
  [11.79, layTime, ['全套', 'Full set']], [13.02, duration, ['魔方', 'Cube']],
];

const tuning = new Set<PartKind>(['tool', 'key', 'driver', 'wrench', 'opener', 'rod', 'spring', 'cap', 'nut', 'screw', 'magnet', 'foot']);
function description(part: RetailPart, choice: FactoryChoice, t: Translate) {
  if (part.detail) return t(...part.detail);
  const product = t(...choice.product.name);
  switch (part.kind) {
    case 'case': return part.hinge === 'lift' ? t('托住底座，垂直提起上盖，再取出魔方。', 'Support the base and lift the cover before taking out the puzzle.')
      : part.hinge === 'split' ? t('向两侧展开盒盖，再取出魔方。', 'Open both sides of the case to lift out the puzzle.')
      : t('打开收纳盒，查看内部的承托结构。', 'Open the case to inspect the interior support.');
    case 'box': return t('打开配件盒检查盒盖和内衬。随附小件可从清单单独查看。', 'Inspect the lid and lining. Choose the loose accessories individually from the list.');
    case 'card': return t('随盒卡片。卡面为示意，印刷与选手可能随批次变化。', 'Illustrative card. Printing and featured cubers can vary by batch.');
    case 'manual': case 'guide': return t('翻面看折页两侧，印刷为示意。', 'Turn the leaflet over to see both sides. Print is illustrative.');
    case 'bag': return t('用于随身收纳，拖动可查看袋口、织物和缝边。', 'Rotate the pouch to inspect the opening, fabric and seams.');
    case 'charger': return part.openTop ? t('从豁口托住魔方，垂直取出。', 'Grip the puzzle through the side openings and lift it out.')
      : t('给智能魔方充电。', 'Charges the smart puzzle.');
    case 'cable': return t('连接电源与充电配件。', 'Connects the charging accessory to power.');
    case 'opener': return t('用来取下中心盖，露出调节机构。', 'Removes the center cap for access to the tuning mechanism.');
    case 'rod': return t('随盒备用磁棒，已装入魔方的磁棒另计。', 'Loose magnet rods. Installed rods are counted separately.');
    case 'tool': case 'driver': case 'key': case 'wrench':
      return t('按本版说明调节。可到实验室对比调节前后的手感。', 'Use the instructions for this edition. Compare the two setups in the lab.');
    default: return product + ' ' + t(...part.name) + (part.count > 1 ? ' ×' + part.count : '');
  }
}

function items(choice: FactoryChoice, spec: BoxSpec, plan: RetailPlan, t: Translate) {
  const { basis, packageName } = boxContents(spec);
  const open: [string, string] = [t('打开', 'Open'), t('合上', 'Close')];
  const sections: Inventory = [];
  const group = (title: string, items: KitItem[]) => { if (items.length) sections.push({ title, items }); };
  const packaging: KitItem[] = [
    { id: 'kit', name: spec.evidence === 'partial' ? t('已核实物品', 'Known items') : t('全套物品', 'Full set'), detail: t(...basis) + t('。点选物件查看细节，摆放与印刷为示意。', ' Select an item to inspect it. Placement and print are illustrative.') },
    { id: 'carton', name: t(...packageName), expand: open, detail: spec.note ? t(...spec.note) : t('旋转查看外包装，打开后可检查内部。', 'Rotate to see the print or open the package to look inside.') },
  ];
  if (!['flap', 'book', 'window'].includes(spec.box)) {
    const slide = spec.box === 'sleeve' || spec.box === 'drawer';
    packaging.push({ id: 'carton-lid', name: slide ? t('外套', 'Outer sleeve') : t('盒盖', 'Lid'),
      detail: slide ? t('包在内盒外侧，沿开口抽出内盒。', 'The inner tray slides out through the open end.') : t('垂直提起盒盖。拖动可查看内侧。', 'Lift the lid vertically. Rotate to inspect the inside.') },
    { id: 'carton-base', name: t('底盒', 'Bottom tray'), detail: t('取出物品后的底盒。', 'The empty bottom tray.') });
  }
  const partItem = (part: RetailPart): KitItem => ({
    id: part.id, name: t(...part.name), detail: description(part, choice, t),
    count: part.count > 1 ? part.count : undefined,
    expand: part.kind === 'driver' && part.print === 'Bell V2'
      ? [t('拔下尾盖', 'Remove cap'), t('装回尾盖', 'Replace cap')]
      : canOpen(part, choice.product.brand) ? open : undefined,
    reversible: ['manual', 'guide', 'battery'].includes(part.kind) || part.print === 'badge',
    tune: tuning.has(part.kind), sheet: part.kind === 'stickers' && !!choice.hardware.surface?.stickerKit,
    url: part.url ?? (part.kind === 'manual' || part.kind === 'guide' ? spec.manual : undefined),
  });
  const packing = (p: RetailPart) => ['case', 'tray', 'bag', 'box'].includes(p.kind);
  group(t('包装', 'Packaging'), [...packaging, ...plan.parts.filter(packing).map(partItem)]);
  group(t('本体', 'Puzzle'), [{ id: 'cube', name: t(...choice.product.name), detail: t(...choice.edition.name) }]);
  group(t('纸品与贴纸', 'Print and stickers'), plan.papers.map(partItem));
  group(t('工具与配件', 'Tools and accessories'), plan.parts.filter(p => !packing(p) && !paper(p)).map(partItem));
  return sections;
}

export type Program = {
  duration: number;
  layTime: number;
  pickStart: number;
  pickEnd: number;
  chapters: Chapter[];
  cues?: Cue[];
  retail?: { spec: BoxSpec; plan: RetailPlan };
  inventory: (t: Translate) => Inventory;
  soundOf: (id: string) => string;
};

export function programFor(choice: FactoryChoice): Program {
  const spec = retailBox(choice);
  if (!spec && choice.product.id !== GAN16) throw new Error('Missing edition kit: ' + choice.product.id);
  if (!spec) return {
    duration, layTime, pickStart: 12.18, pickEnd: 13, chapters: steps,
    inventory: t => kitItems(choice.edition.id, t), soundOf: id => id,
  };
  const plan = retailPlan(spec);
  return {
    duration: plan.duration, layTime: plan.layTime, pickStart: plan.pickStart, pickEnd: plan.pickEnd,
    chapters: plan.chapters, cues: plan.cues, retail: { spec, plan },
    inventory: t => items(choice, spec, plan, t),
    soundOf(id) {
      const part = plan.parts.find(p => p.id === id);
      return part ? handleSound(part) : 'tray';
    },
  };
}

/** All first frames, including shelf previews, wait for their own print plates. */
export function requestFrame(choice: FactoryChoice, draw: () => void) {
  const spec = retailBox(choice);
  if (!spec) return requestPackFrame(draw, choice.edition.id);
  let cancelled = false, frame = 0;
  void prepareParts(choice, spec).then(() => {
    if (!cancelled) frame = requestAnimationFrame(draw);
  });
  return () => { cancelled = true; cancelAnimationFrame(frame); };
}
