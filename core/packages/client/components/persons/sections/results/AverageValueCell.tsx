'use client';
// 平均列内容(ByCompList / ByEventView 共用)。
//   有官方平均 → 照常显示 + 区域纪录 / PR 标志。
//   无官方平均(effAvg===0,如 head-to-head 决赛、Bo-N 等 WCA 不记平均的轮次)且有效解数≥5
//     → 显示 cstimer 式非官方 AoN,右上角标「非官方」。FMC / MBLD 编码特殊,不参与。

import { ResultMedia } from '@/components/wca-results/ResultMedia';
import { formatWcaResult } from '@/lib/wca-format-result';
import { RecordBadge } from '@/components/RecordBadge/RecordBadge';
import { unofficialAoN } from '@/lib/unofficial-average';
import { tr } from '@/i18n/tr';
import { ResultChangeChain } from './ChangedResultValue';
import { AvgDec } from '@/components/wca-results/AvgDec';
import type { KeatonedInfo } from '@/lib/record-tag';

export function AverageValueCell({
  wcaId, compId, round, effAvg, attempts, eventId, averageRecord, averageRank, oldValues, note, decimalAlign, averageKeatoned, personCountry,
}: {
  wcaId: string; compId: string; round: string;
  effAvg: number;
  attempts: number[];
  eventId: string;
  averageRecord: string | null;
  averageRank: number | null;
  oldValues: number[];
  note?: string | null;
  // 小数点对齐模式(详细成绩带 平均STM/TPS 时):平均值走 AvgDec 铺进 .wp-avg-cell 网格,与下两行小数点对齐。
  decimalAlign?: boolean;
  // 「日掩」:够到了该级纪录但同日别处更快(Reg 9i2)。见 lib/record-tag。
  averageKeatoned?: KeatonedInfo | null;
  // WCA Live 的大洲纪录统一以 CR 传输,由 RecordBadge 按选手国家展开为 ER / AsR 等。
  personCountry?: string | null;
}) {
  const timed = eventId !== '333mbf' && eventId !== '333fm';
  const unof = effAvg === 0 && timed ? unofficialAoN(attempts) : null;

  const badge = averageKeatoned
    ? <RecordBadge record={averageRecord} iso2={personCountry} keatoned={averageKeatoned} keatonedEventId={eventId} keatonedIsAvg variant="inline" />
    : averageRecord
      ? <RecordBadge record={averageRecord} iso2={personCountry} variant="inline" />
      : averageRank
        ? <RecordBadge record={averageRank === 1 ? 'PR' : `PR${averageRank}`} variant="inline" />
        : null;
  // 满 5 把复盘轮才会带小数点对齐(平均值为普通计时值,非 unofficial / MBLD)。变更链(旧值划线)
  // 极罕见于此类轮 → 该模式下略过 ResultChangeChain,保 .wp-avg-cell 两列网格结构不破。
  if (decimalAlign && !unof) {
    return <ResultMedia wcaId={wcaId} compId={compId} round={round} attempts={attempts} value={effAvg} eventId={eventId} kind="average">
      <AvgDec text={formatWcaResult(effAvg, eventId, 'average')} badge={badge} variant="main" />
    </ResultMedia>;
  }

  if (unof) {
    const tip = tr({
      zh: `非官方平均:cstimer 式 Ao${unof.n}(去掉最快 / 最慢各 ${unof.trim} 个后取平均);WCA 不为该轮次(如对阵决赛)记录平均`,
      en: `Unofficial average: cstimer-style Ao${unof.n} (drop fastest/slowest ${unof.trim} each, mean the rest); WCA records no average for this round`,
    });
    return (
      <span className="wp-unof-avg-cell" title={tip}>
        <ResultChangeChain oldValues={oldValues} eventId={eventId} kind="average" note={note} />
        <span className="wp-unof-avg-val">{formatWcaResult(unof.value, eventId, 'average')}</span>
        <span className="wp-unof-avg-corner">
          <span className="wp-unof-avg-ao">{`Ao${unof.n}`}</span>
          <span className="wp-unof-avg-flag">{tr({ zh: '非官方', en: 'unofficial' })}</span>
        </span>
      </span>
    );
  }

  return (
    <span className="record-num-cell">
      <ResultChangeChain oldValues={oldValues} eventId={eventId} kind="average" note={note} />
      <ResultMedia wcaId={wcaId} compId={compId} round={round} attempts={attempts} value={effAvg} eventId={eventId} kind="average" />
      {badge}
    </span>
  );
}
