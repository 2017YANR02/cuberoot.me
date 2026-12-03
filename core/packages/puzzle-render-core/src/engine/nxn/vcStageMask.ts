// visualcube 阶段遮罩 → 引擎 stickering(退役对照表 §2b:把 /visualcube studio 的
// 整个 MASK 清单搬进 /sim 主魔方 stickering 下拉,去重)。
//
// 桥不需要几何标定:mask-core.ts 明确 NxN 贴纸 id 空间(面 U R F D L B、index =
// row*N+col「按展开图所画」)与 visualcube `ICubeOptions.stickerColors` / makeMasking
// 是同一套。所以 makeMasking(name, N) 的逐面 colored/masked 布尔,经下面标准展开图
// 公式换成引擎 (initial, face) 即可 —— 无需重造轮(直接复用 makeMasking 的谓词 +
// 硬编码位串),也无需像 pyra/skewb/mega 那样几何派生。
//
// 公式(row*N+col;引擎 FACE=L0 R1 D2 U3 B4 F5,x=initial%N y=⌊/N⌋%N z=⌊/N²⌋)已对
// 真实 visualcube 位串核验(2x2x2 的 DFR 块、XCROSS_BR/FL 的侧块朝向)。逐面二值
// (masked→FM_IGNORED 灰 / colored→FM_REGULAR)—— 比引擎自带的逐块规则更细,天然
// 支持 EO_ORBIT 这类逐贴纸遮罩。orientation 复用引擎同一共轭旋转,阶段随拿方朝向重定向。
//
// 分层:本文件是 client-only 增强(engine core stickering.ts 保持 visualcube-free);
// Phase 1 headless 抽包时随 visualcube 消费方一并处理。
import { makeMasking, type FaceValues, type Masking } from '@cuberoot/visualcube';
import {
  faceletDisplayColor, FM_REGULAR, FM_DIM, FM_IGNORED, orientationXform, stickeringGroupsFor, stickeringMaskFn,
  type StickeringMaskFn, type StickeringGroup,
} from './stickering';
import { FACE } from '@cuberoot/puzzle-render-core/engine/define';
// 纯坐标(netIndexOf + 面映射)独立成 netIndex.ts(零依赖),这里 re-export 保 API;
// 引擎渲染层(instanced.ts)引纯模块,不经本文件(本文件叠 makeMasking 会拖 visualcube)。
import { netIndexOf, ENGINE_TO_VC_FACE } from './netIndex';
import {
  CORE_MASKS, EXTENDED_MASKS,
  SIZE2_MASKS, SIZE4_MASKS, SIZE5_MASKS, SIZE6_MASKS, SIZE7_MASKS, SIZE9_MASKS,
  type MaskOption,
} from '../../support/puzzle-image/masks';

import { CUBE_FILL, type CubeFace } from '../../support/cube-colors';

export { netIndexOf };

/** Solved-piece colours in VisualCube order; apply moves after masking, as /sim does. */
export function stageStickerColors(order: number, mask: StickeringMaskFn | null, faceColors: Record<CubeFace, string> = CUBE_FILL): string[] {
  const max = order - 1;
  const stickerColors = new Array<string>(6 * order * order);
  for (let z = 0; z < order; z++) for (let y = 0; y < order; y++) for (let x = 0; x < order; x++) {
    const initial = x + y * order + z * order * order;
    const faces: FACE[] = [];
    if (x === 0) faces.push(FACE.L);
    if (x === max) faces.push(FACE.R);
    if (y === 0) faces.push(FACE.D);
    if (y === max) faces.push(FACE.U);
    if (z === 0) faces.push(FACE.B);
    if (z === max) faces.push(FACE.F);
    for (const face of faces) {
      const index = ENGINE_TO_VC_FACE[face] * order * order + netIndexOf(x, y, z, face, max, order);
      stickerColors[index] = faceletDisplayColor(mask?.(initial, face) ?? FM_REGULAR, faceColors[FACE[face]]);
    }
  }
  return stickerColors;
}

/** visualcube Masking 名 → 引擎 stickering 遮罩函数(逐小面二值)。该阶数无此遮罩
 *  (makeMasking 抛错)→ null,调用方回退 full。 */
export function visualcubeStageMaskFn(order: number, name: string, orientation?: string): StickeringMaskFn | null {
  let fv: FaceValues;
  try {
    fv = makeMasking(name as Masking, order);
  } catch {
    return null;
  }
  const max = order - 1;
  const N = order;
  const N2 = order * order;
  const xf = orientationXform(orientation);
  return (initial, face) => {
    const physicalX = initial % N;
    const physicalY = ((initial / N) | 0) % N;
    const physicalZ = (initial / N2) | 0;
    const [x, y, z] = xf.map(physicalX, physicalY, physicalZ, max);
    const mf = xf.facePerm[face] ?? face;           // 遮罩坐标系下的面
    const idx = netIndexOf(x, y, z, mf, max, N);
    const vcFace = ENGINE_TO_VC_FACE[mf];
    // FL 的 U 中心块是固定视角下的配色参照，不应随阶段转体落到别的物理面。
    if (name === 'fl' && vcFace === 0 && face !== FACE.U) {
      const row = (idx / N) | 0, col = idx % N;
      if (row > 0 && row < max && col > 0 && col < max) return FM_IGNORED;
    }
    if (!fv[vcFace]?.[idx]) return FM_IGNORED;
    const row = (idx / N) | 0, col = idx % N;
    if (name === 'fl' && vcFace !== 0 && vcFace !== 3 && row > 0 && row < max && col > 0 && col < max) {
      return FM_DIM;
    }
    return FM_REGULAR;
  };
}

/** 引擎自带阶段优先(更丰富:dim 层次 + 朝向);未知名再落到 visualcube 遮罩。 */
export function resolveStageMaskFn(order: number, name: string, orientation?: string): StickeringMaskFn | null {
  if (!name || name === 'full') return null;
  return stickeringMaskFn(order, name, orientation) ?? visualcubeStageMaskFn(order, name, orientation);
}

// ── 下拉清单(把 visualcube MASK 清单并进 stickering,按语义去重)──────────────

/** visualcube 遮罩枚举值 → 引擎已有同义阶段名(名字可能不同,语义相同 → 去重)。 */
const VC_DUP: Record<string, string> = {
  oll: 'OLL', ll: 'LL', cll: 'CLL', coll: 'COLL', ell: 'ELL', ocll: 'OCLL',
  els: 'ELS', cls: 'CLS', cmll: 'CMLL', cross: 'Cross', f2l: 'F2L',
  '2x2x2': '2x2x2', '2x2x3': '2x2x3',
};

/** /sim 下拉值 → visualcube 的同义遮罩名。只返回 visualcube 在该阶数下真的
 *  能画的遮罩；没有等价项时返回空串，由实时引擎镜像继续负责精确显示。 */
export function visualcubeMaskForStickering(order: number, stickering: string): string {
  if (!stickering || stickering === 'full' || stickering === 'custom') return '';
  const duplicate = Object.entries(VC_DUP).find(([, engine]) => engine === stickering)?.[0];
  const candidate = duplicate ?? stickering;
  return visualcubeStageMaskFn(order, candidate) ? candidate : '';
}

/** 遮罩名 → 该阶数下 stickering 下拉真正列出的那个值。与引擎自带阶段同义的 vc 名
 *  (`oll` ↔ `OLL`)在下拉里只留引擎那个,直接传 vc 名画得对但选不中。 */
export function stickeringValueForVcMask(order: number, mask: string): string {
  const dup = VC_DUP[mask];
  if (!dup) return mask;
  return stickeringGroupsFor(order).some((g) => g.items.includes(dup)) ? dup : mask;
}

/** value → 展示标签(取自 masks.ts,免在 UI 层重列)。跨 size 数组同 value 标签一致。 */
export const VC_MASK_LABEL: Record<string, string> = Object.fromEntries(
  [
    ...CORE_MASKS, ...EXTENDED_MASKS,
    ...SIZE2_MASKS, ...SIZE4_MASKS, ...SIZE5_MASKS, ...SIZE6_MASKS, ...SIZE7_MASKS, ...SIZE9_MASKS,
  ].filter((m) => m.value).map((m) => [m.value, m.label]),
);

/** 某阶数适用的 visualcube 遮罩数组(CORE 的谓词遮罩任意阶通用;EXTENDED 仅 3 阶;
 *  其余按阶取 SIZE_N)。 */
function vcArraysFor(order: number): { core: MaskOption[]; extra: MaskOption[] } {
  const SIZE: Record<number, MaskOption[]> = {
    2: SIZE2_MASKS, 4: SIZE4_MASKS, 5: SIZE5_MASKS, 6: SIZE6_MASKS, 7: SIZE7_MASKS, 9: SIZE9_MASKS,
  };
  if (order === 3) return { core: CORE_MASKS, extra: EXTENDED_MASKS };
  return { core: CORE_MASKS, extra: SIZE[order] ?? [] };
}

/** 把 visualcube MASK 清单折成 stickering 分组,滤掉空项 + 与引擎自带阶段重名者。 */
export function visualcubeStageGroups(order: number): StickeringGroup[] {
  if (order < 2) return [];
  const engineNames = new Set(stickeringGroupsFor(order).flatMap((g) => g.items));
  const keep = (m: MaskOption): boolean =>
    m.value !== '' && !(VC_DUP[m.value] && engineNames.has(VC_DUP[m.value]));
  const items = (arr: MaskOption[]): string[] => arr.filter(keep).map((m) => m.value);
  const { core, extra } = vcArraysFor(order);
  const out: StickeringGroup[] = [];
  const coreItems = [...items(core), ...(order === 3 ? items(extra) : [])];
  if (coreItems.length) out.push({ group: 'VCMasks', items: coreItems });
  const extraItems = order === 3 ? [] : items(extra);
  if (extraItems.length) out.push({ group: 'VCMasksSize', items: extraItems });
  return out;
}

/** 合并原生阶段与 VisualCube 遮罩；3 阶 FL 归入层先法而不重复列在遮罩中。 */
export function stickeringSelectGroupsFor(order: number): StickeringGroup[] {
  const engineGroups = stickeringGroupsFor(order);
  const vcGroups = visualcubeStageGroups(order);
  if (order !== 3) return [...engineGroups, ...vcGroups];
  return [
    ...engineGroups.map((group) => group.group === 'LBL' ? { ...group, items: [...group.items, 'fl'] } : group),
    ...vcGroups.map((group) => ({ ...group, items: group.items.filter((item) => item !== 'fl') })),
  ];
}
