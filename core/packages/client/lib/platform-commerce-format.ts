import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import type { useT } from '@/hooks/useT';

export function commerceRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
export function commerceMoney(value: unknown, currency: unknown, locale?: string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(String(currency))) return '—';
  return new Intl.NumberFormat(locale ?? (currency === 'CNY' ? 'zh-CN' : undefined), { style: 'currency', currency: String(currency) }).format(amount / 100);
}
export function commerceDateTime(value: unknown): string {
  const date = new Date(String(value));
  return Number.isFinite(date.getTime()) ? `${toLocalIsoDate(date)} ${date.toTimeString().slice(0, 5)}` : '—';
}

export function singleCourseItem(items: unknown) {
  const item = Array.isArray(items) && items.length === 1 ? commerceRecord(items[0]) : null;
  return item?.sellableType === 'course' ? item : null;
}

export function commerceText(data: Record<string, unknown>, key: string, t: ReturnType<typeof useT>): string {
  const zh = String(data[`${key}Zh`] ?? data[`${key}En`] ?? data[key] ?? '');
  const en = String(data[`${key}En`] ?? data[`${key}Zh`] ?? data[key] ?? '');
  return t(zh, en);
}
