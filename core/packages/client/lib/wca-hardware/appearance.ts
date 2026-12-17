import { tr } from '@/i18n/tr';
import type { FactoryHardware, FactorySurface } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';

export const construction = {
  sticker: { zh: '贴纸', en: 'Stickers' },
  tile: { zh: '独立塑料贴片', en: 'Fitted plastic tiles' },
  split: { zh: '拼色外壳', en: 'Split-colour shell' },
  molded: { zh: '一体成型', en: 'Integral moulding' },
  print: { zh: '印刷面', en: 'Printed face' },
  inlay: { zh: '镶嵌刻度', en: 'Inlaid markings' },
  stickerless: { zh: '免贴纸，分件方式待核', en: 'Stickerless, assembly unconfirmed' },
  paint: { zh: '喷色面', en: 'Painted plastic' },
  unknown: { zh: '面片结构待核', en: 'Construction unconfirmed' },
} satisfies Record<FactorySurface['form'], { zh: string; en: string }>;

export function constructionName(surface: FactorySurface) {
  if (surface.inlaidHands) return { zh: '镶嵌指针', en: 'Inlaid hands' };
  return surface.splitEdges ? { zh: '角块贴片，棱块拼色', en: 'Tiled corners, split-colour edges' }
    : construction[surface.form];
}

export const coats = {
  uv: { zh: 'UV 亮面', en: 'UV gloss' },
  iridescent: { zh: '幻彩魔衣 UV', en: 'Iridescent UV' },
  textured: { zh: '立体纹理', en: 'Textured' },
  nano: { zh: '纳米肤感', en: 'Nano skin' },
  gloss: { zh: '亮面', en: 'Gloss' },
  'soft-gloss': { zh: '柔亮面', en: 'Soft gloss' },
  matte: { zh: '哑光', en: 'Matte' },
  velvet: { zh: '绒面 VT', en: 'Velvet VT' },
  frosted: { zh: '磨砂', en: 'Frosted' },
  'semi-frosted': { zh: '半磨砂', en: 'Semi-frosted' },
  satin: { zh: '半哑光', en: 'Satin' },
  soft: { zh: '柔触', en: 'Soft touch' },
  none: { zh: '未涂层', en: 'Uncoated' },
  unknown: { zh: '表面工艺待核', en: 'Finish unconfirmed' },
} satisfies Record<NonNullable<FactorySurface['coat']>, { zh: string; en: string }>;

export function coatName(hw: FactoryHardware) {
  const key = hw.surface?.coat ?? hw.finish;
  if (key === 'sticker') return tr(construction.sticker);
  if (!key || key === 'unknown') return '';
  if (key === 'uv' && hw.brand === 'MoYu') return tr({ zh: '魔衣 UV', en: 'Magic Coat UV' });
  return tr(coats[key]);
}
