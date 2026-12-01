// NOTE: WCA 单次成绩按截断(非四舍五入)显示到厘秒；筛选比较也要用这个截断值，
//       否则 2.803 显示成 "2.80" 却因原始值 2.803 > 2.80 被范围筛选排除。
//       先取整到毫秒消掉浮点误差(裸 5.02*100 = 501.9999… 被 floor 成 501 → 错显 "5.01"、
//       4.10 → "4.09"),再按 WCA 规则截断到厘秒。
export function truncateCs(seconds: number): number {
  return Math.floor(Math.round(seconds * 1000) / 10) / 100;
}

export function formatTime(seconds: number | undefined | null): string {
  if (seconds === undefined || seconds === null || seconds < 0) return 'DNF';
  if (seconds === 0) return '0.00';
  const truncated = truncateCs(seconds);
  if (truncated >= 60) {
    const mins = Math.floor(truncated / 60);
    const secs = truncated - mins * 60;
    return `${mins}:${secs.toFixed(2).padStart(5, '0')}`;
  }
  return truncated.toFixed(2);
}

export function computeTps(stm: number, single: number, event?: string): number {
  if (event === 'fmc') return 0;
  if (!stm || !single || single <= 0) return 0;
  const floored = truncateCs(single);
  if (floored <= 0) return 0;
  return Math.round((stm / floored) * 100) / 100;
}

export function formatCaptionHeader(stm: number, single: number, event?: string) {
  if (event === 'fmc') return `${stm}STM`;
  const tps = computeTps(stm, single, event);
  const unit = event === 'sq1' ? 'SPS' : 'TPS';
  return `${stm}STM/ ${formatTime(single)}=${tps.toFixed(2)}${unit}`;
}
