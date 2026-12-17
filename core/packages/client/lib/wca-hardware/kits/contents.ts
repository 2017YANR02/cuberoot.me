import type { Pair } from '../wca-types';
import type { BoxSpec, KitPart, PartKind } from './types';

const names: Record<PartKind, Pair> = {
  case: ['收纳盒', 'Puzzle case'], box: ['配件盒', 'Accessory box'], bag: ['收纳袋', 'Pouch'],
  stand: ['展示架', 'Display stand'], base: ['底座', 'Base'], tray: ['内托', 'Insert'],
  holder: ['配件架', 'Parts holder'], manual: ['说明书', 'Manual'], guide: ['还原教程', 'Solving guide'],
  card: ['随盒卡片', 'Card'], poster: ['海报', 'Poster'], stickers: ['贴纸', 'Sticker sheet'],
  cloth: ['清洁布', 'Cleaning cloth'], driver: ['调节起子', 'Adjustment driver'], key: ['调节工具', 'Adjustment key'],
  opener: ['开盖器', 'Cap opener'], tool: ['调试工具', 'Tuning tool'], wrench: ['扳手', 'Wrench'],
  screw: ['螺丝', 'Screw'], spring: ['弹簧', 'Spring'], washer: ['垫片', 'Washer'],
  rod: ['磁棒', 'Magnet rod'], magnet: ['磁铁', 'Magnet'], ring: ['磁环', 'Magnetic ring'],
  nut: ['调节螺母', 'Tension nut'], cap: ['替换盖', 'Replacement cap'], foot: ['替换脚', 'Replacement foot'],
  spacer: ['间隔件', 'Spacer'], pin: ['销钉', 'Pin'], cable: ['充电线', 'Charging cable'],
  charger: ['充电座', 'Charging dock'], battery: ['电池', 'Battery'], adapter: ['转接件', 'Adapter'],
  strap: ['挂绳', 'Strap'], lube: ['润滑剂', 'Lubricant'], brush: ['刷子', 'Brush'],
};

export function partsOf(spec: BoxSpec) {
  return spec.items.map((item, index) => {
    const part: KitPart = typeof item === 'string' ? { kind: item } : item;
    return { ...part, id: 'item-' + index, name: part.name ?? names[part.kind], count: part.count ?? 1 };
  });
}
export type RetailPart = ReturnType<typeof partsOf>[number];

const basis: Record<BoxSpec['evidence'], Pair> = {
  list: ['依据同版装箱清单', 'Based on the packing list for this edition'],
  photos: ['依据实物图，批次可能有差异', 'Based on photos. Contents may vary by batch.'],
  partial: ['仅列已核实物品，完整清单待核', 'Only confirmed items are shown. The complete contents are unverified.'],
};

const packages: Record<BoxSpec['box'], Pair> = {
  lift: ['上下盖盒', 'Lift-off box'], sleeve: ['纸套', 'Sleeve'], drawer: ['抽屉盒', 'Drawer box'],
  book: ['翻盖盒', 'Hinged box'], flap: ['插舌纸盒', 'Tuck box'], window: ['开窗盒', 'Window box'],
  case: ['外盒', 'Outer case'],
};

export function boxContents(spec: BoxSpec) {
  const items = partsOf(spec);
  const packageName: Pair = spec.aperture && spec.box === 'sleeve'
    ? ['开窗抽拉盒', 'Windowed sleeve'] : packages[spec.box];
  const summary = (language: 0 | 1) => {
    const labels = [packageName[language], language ? 'Puzzle' : '魔方本体',
      ...items.map(part => part.name[language] + (part.count > 1 ? ' ×' + part.count : ''))];
    return labels.join(language ? ', ' : '、');
  };
  return {
    contents: [summary(0), summary(1)] as Pair, basis: basis[spec.evidence],
    packageName, packingSource: spec.sources[0],
  };
}
