export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / (1024 ** index);
  return `${value >= 10 || index === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`;
}

export function driveUsage(quota: {usedBytes:number;reservedBytes:number;limitBytes:number}|undefined|null) {
  const occupied = quota ? quota.usedBytes + quota.reservedBytes : 0;
  const quotaPercent = quota ? Math.min(100, occupied / quota.limitBytes * 100) : 0;
  return {occupied,quotaPercent};
}
