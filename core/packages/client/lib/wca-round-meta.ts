// WCA round_type_id → 显示元数据。
// 由 PersonDetailPage 的 ByEventView / ByCompList 和 ReconDetailPage 的 SameCompEventTable 共用。
// 折叠逻辑(ROUND_ORDER / roundBucket / roundLabel)本体在 @cuberoot/shared,stats-build 管道
// (round_top3_sum 等)同源复用,这里只重导出 + 补 client 专属的 CSS class / hover 提示文案。
import { roundBucket, roundLabel } from '@cuberoot/shared/wca-round';
import type { WcaResultRow } from './wca-person-api';

export { ROUND_ORDER, roundLabel } from '@cuberoot/shared/wca-round';

export const ROUND_HINT_ZH = `R1 / R2 / R3 — 初赛 / 复赛 / 半决赛
Fi — 决赛`;

export const ROUND_HINT_EN = `R1 / R2 / R3 — First / Second / Third Round
Fi — Final`;

export const PERSON_ROUND_HINT = {
  zh: `${ROUND_HINT_ZH}
D 后缀（如 R1D、R2D）表示双重轮，括号内为双重轮合并名次。`,
  en: `${ROUND_HINT_EN}
The D suffix (e.g. R1D, R2D) marks a Dual Round. The rank in parentheses is the combined placement.`,
};

export function resultRoundLabel(row: Pick<WcaResultRow, 'round_type_id' | 'dual_round_pos'>): string {
  const label = roundLabel(row.round_type_id);
  return row.dual_round_pos == null ? label : `${label}D`;
}

export function resultPlacement(pos: number, dualRoundPos?: number): string {
  const roundPos = pos > 0 ? String(pos) : '—';
  return dualRoundPos != null && dualRoundPos > 0 ? `${roundPos} (${dualRoundPos})` : roundPos;
}

export function roundClass(rt: string): string {
  return {
    first: 'wp-round-first', second: 'wp-round-quarter',
    third: 'wp-round-semi', final: 'wp-round-final',
  }[roundBucket(rt)];
}
