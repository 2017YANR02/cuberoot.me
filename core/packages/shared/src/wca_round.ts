// WCA round_type_id → 精简显示标签(R1/R2/R3/Fi)。client(选手页 wp-round-tag)与
// stats-build(round_top3_sum 等统计管道)共用同一份折叠逻辑,避免重复实现。

export const ROUND_ORDER: Record<string, number> = {
  'f': 0, 'c': 1, 'b': 2,
  '3': 3,
  '2': 4, 'g': 4, 'e': 4,
  '1': 5, 'd': 5,
  'h': 6, '0': 7,
};

// B finals share a display bucket with finals but never award official medals.
// A DNF average can still place when at least one attempt succeeded.
export const MEDAL_ROUND_TYPES: readonly string[] = ['f', 'c'];

export function medalPlace(result: {
  round_type_id?: string; best: number; pos?: number; dual_round_pos?: number | null; live?: boolean;
}): 1 | 2 | 3 | null {
  if (result.live || !(result.best > 0) || !MEDAL_ROUND_TYPES.includes(result.round_type_id ?? '')) return null;
  const pos = result.dual_round_pos ?? result.pos;
  return pos === 1 || pos === 2 || pos === 3 ? pos : null;
}

// Full competition order. Unlike roundBucket(), this deliberately keeps
// qualification, B Final and Final positions distinct for one-to-one WCIF pairing.
const ROUND_CHRONOLOGICAL_ORDER: Readonly<Record<string, number>> = {
  '0': 0, 'h': 1,
  '1': 2, 'd': 3,
  '2': 4, 'e': 5,
  '3': 6, 'g': 7,
  'b': 8,
  'c': 9, 'f': 10,
};

export function roundChronologicalOrder(roundTypeId: string): number {
  return ROUND_CHRONOLOGICAL_ORDER[roundTypeId] ?? Number.MAX_SAFE_INTEGER;
}

// 所有 WCA round_type_id 折叠到 4 档(组合赛制 C- / B-Final 一并并入对应基础轮次)。
export type RoundBucket = 'first' | 'second' | 'third' | 'final';
export function roundBucket(rt: string): RoundBucket {
  switch (rt) {
    case 'f': case 'c': case 'b': return 'final';     // 决赛 / 组合决赛 / B-决赛
    case '3': return 'third';                          // 半决赛
    case '2': case 'g': case 'e': return 'second';     // 复赛 / 组合复赛
    // '1' 'd' '0' 'h' 初赛 / 组合初赛 / 资格赛,及未知值
    default: return 'first';
  }
}

export function roundLabel(rt: string): string {
  return { first: 'R1', second: 'R2', third: 'R3', final: 'Fi' }[roundBucket(rt)];
}

/** Rounds ranked by average: Ao5 ('a'), Mo3 ('m'), or legacy unknown (''). BLD bo3/bo5 rank by best single (Reg 9f6/9f8). */
export function isAvgRankedFormat(formatId: string): boolean {
  return formatId === 'a' || formatId === 'm' || formatId === '';
}

// DNS, DNF and pending results all lack a score. Never use the sentinel
// itself (or a competitor number) to break a tie for places or advancement.
function compareScore(x: number, y: number): number {
  if (x > 0 && y > 0) return x - y;
  return Number(y > 0) - Number(x > 0);
}

export function compareRoundScores(
  x: { a: number; b: number },
  y: { a: number; b: number },
  byAverage: boolean,
): number {
  return (byAverage && compareScore(x.a, y.a)) || compareScore(x.b, y.b);
}
