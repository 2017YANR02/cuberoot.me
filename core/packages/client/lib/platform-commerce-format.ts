import { isValidIsoDate, toLocalIsoDate } from '@cuberoot/shared/iso-date';
import type { useT } from '@/hooks/useT';

export function commerceRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
export function commerceMoney(value: unknown, currency: unknown, locale?: string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(String(currency))) return '—';
  return new Intl.NumberFormat(locale ?? (currency === 'CNY' ? 'zh-CN' : undefined), { style: 'currency', currency: String(currency) }).format(amount / 100);
}
export function platformDate(value: unknown): string {
  if (typeof value !== 'string') return '';
  if (isValidIsoDate(value)) return value;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? toLocalIsoDate(date) : '';
}

export function commerceDateTime(value: unknown): string {
  if (typeof value === 'string' && isValidIsoDate(value)) return value;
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

export function orderDisplayState(item: import('./platform-types').PlatformEntity, courseTitle:string, orderTime:number) {
  return item.data?.paymentReviewRequired === true ? 'review'
          : item.data?.courseAlreadyPurchased === true ? 'purchased'
          : courseTitle && item.status === 'pending_payment' && Date.parse(String(item.data?.paymentExpiresAt)) <= orderTime ? 'expired' : item.status;
}
export function orderDisplayLabels(t: ReturnType<typeof useT>) {
  const orderStatuses: Record<string, string> = {
    purchased: t('课程已购买', 'Course purchased'),
    review: t('付款核对中', 'Payment under review'),
    pending_payment: t('待付款', 'Awaiting payment'), paid: t('已付款', 'Paid'),
    partially_fulfilled: t('部分完成', 'Partially fulfilled'), fulfilled: t('已完成', 'Completed'),
    cancelled: t('已取消', 'Cancelled'), expired: t('已过期', 'Expired'), refunded: t('已退款', 'Refunded'),
  };
  return orderStatuses;
}
