// WCA 项目 ID 单一来源——归一化各种短名到 WCA 标准 id（用于 cubing-icons CSS 类）+ 显示名

import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH, toWcaEventId } from '@cuberoot/shared/wca-events';
import { cstimerEventDisplayName } from './cstimer-scramble';
import { shapeModDisplayName } from './shape-mod-scramble';
import { nativeScrambleDisplayName } from './native-scramble';

export { toWcaEventId } from '@cuberoot/shared/wca-events';

// WCA 标准 id → recon 表单短名(ReconSubmitForm EVENTS 用的键)；找不到回退 WCA id。
const WCA_TO_RECON: Record<string, string> = {
  '333': '3x3', '222': '2x2', '444': '4x4', '555': '5x5', '666': '6x6', '777': '7x7',
  '333bf': '3bld', '444bf': '4bld', '555bf': '5bld', '333mbf': 'mbld',
  '333oh': 'oh', '333fm': 'fmc',
  'pyram': 'pyra', 'minx': 'mega', 'sq1': 'sq1', 'clock': 'clock', 'skewb': 'skewb',
};

/** WCA 标准 id（或任意短名）→ recon 表单短名（'333' → '3x3'）；无映射回退归一化后的 WCA id。 */
export function wcaToReconEvent(input: string | undefined | null): string {
  const id = toWcaEventId(input);
  return WCA_TO_RECON[id] ?? id;
}

// NOTE: WCA 标准 id → 显示名
const DISPLAY_EN = EVENT_DISPLAY_EN;

/** 获取项目显示名（接受短名或 WCA id）。zh/en 双语；未知 id 原样返回。
 *  `nxnN` 合成 id（N≥8 高阶魔方）走 "N阶" / "N×N"。
 *  WCA → cstimer → shape-mod → native catalog → 原样 id。 */
export function eventDisplayName(input: string, isZh: boolean): string {
  const id = toWcaEventId(input);
  const m = /^nxn(\d+)$/.exec(id);
  if (m) {
    const n = m[1];
    return (isZh ? `${n}阶` : `${n}×${n}`);
  }
  const dict = (isZh ? EVENT_DISPLAY_ZH : DISPLAY_EN);
  if (dict[id]) return dict[id];
  const cstimerName = cstimerEventDisplayName(id, isZh);
  if (cstimerName) return cstimerName;
  const shapeName = shapeModDisplayName(id, isZh);
  if (shapeName) return shapeName;
  const nativeName = nativeScrambleDisplayName(id, isZh);
  if (nativeName) return nativeName;
  return id;
}

// DISPLAY_EN is deliberately compact — it has to fit in chips, table headers and
// event selectors, so 'minx' is 'Mega' and '333' is '3×3'. Those abbreviations
// are wrong in prose and worse in a page title: nobody searches for "Mega
// algorithms", and '×' is not the character anyone types. This table overrides
// ONLY the ids whose written-out name differs; everything else falls through to
// DISPLAY_EN, so there is still one place that knows how events are named.
// Chinese needs no equivalent — EVENT_DISPLAY_ZH already carries the words people use.
const PROSE_EN: Record<string, string> = {
  '333': '3x3', '222': '2x2', '444': '4x4', '555': '5x5', '666': '6x6', '777': '7x7',
  '333bf': '3x3 Blindfolded', '444bf': '4x4 Blindfolded', '555bf': '5x5 Blindfolded',
  '333mbf': '3x3 Multi-Blind', '333oh': '3x3 One-Handed', '333fm': '3x3 Fewest Moves',
  '333ft': '3x3 With Feet',
  'minx': 'Megaminx', 'pyram': 'Pyraminx', 'clock': "Rubik's Clock", 'sq1': 'Square-1',
  'master_tetraminx': 'Master Tetraminx',
};

/** Event name for prose: page titles, descriptions, sentences. Same lookup
 *  chain as {@link eventDisplayName}, but prefers the written-out English name.
 *  Use eventDisplayName for anything that has to fit in a chip or a column. */
export function eventProseName(input: string, isZh: boolean): string {
  if (isZh) return eventDisplayName(input, true);
  const id = toWcaEventId(input);
  return PROSE_EN[id] ?? eventDisplayName(input, false);
}

/** WCA 标准 21 个项目 id（用于过滤数据库里的非 WCA 项目，如 Gear / Mirror / Smart cube 等） */
export const WCA_EVENT_IDS: ReadonlySet<string> = new Set(Object.keys(DISPLAY_EN));

/** 判断输入是否为 WCA 标准项目（接受短名或 WCA id） */
export function isWcaEvent(input: string | undefined | null): boolean {
  if (!input) return false;
  return WCA_EVENT_IDS.has(toWcaEventId(input));
}
