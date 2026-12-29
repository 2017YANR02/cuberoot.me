import { sessionFetch } from './session-fetch';
import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';
import type { PlatformActionResult } from './platform-types';

export interface PlatformPaymentChannels {
  alipay?: boolean;
  wechatNative?: boolean;
  wechatH5?: boolean;
  wechatMiniProgram?: boolean;
}

export interface PlatformQuote {
  paymentChannels?: PlatformPaymentChannels;
  pendingOrder?: { id: string; currency: string; totalAmountMinor: number } | null;
  currency: string; member: boolean; subtotalAmountMinor: number; discountAmountMinor: number; totalAmountMinor: number;
  items?: { titleZh: string; titleEn: string; quantity: number; unitAmountMinor: number; lineAmountMinor: number }[];
}

export function orderPriceLock(total: unknown, currency: unknown) {
  if (typeof total !== 'number' || !Number.isSafeInteger(total) || total < 0
      || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) throw new Error('Invalid order price');
  return { expectedTotalAmountMinor: total, expectedCurrency: currency };
}

export class OrderQuoteConflict extends Error {
  get copy() {
    if (/coupon/i.test(this.message)) return { zh: '优惠码已不可用，请修改或移除后重新确认。', en: 'This coupon is no longer available. Change or remove it and review the total.' };
    if (/inventory|sold out/i.test(this.message)) return { zh: '库存或剩余名额不足，请调整数量或选择其他规格。', en: 'Not enough stock or tickets remain. Change the quantity or choose another option.' };
    if (this.message === 'Order total changed') return { zh: '价格已变动，请重新确认。', en: 'The price has changed. Please review the new total.' };
    return { zh: '订单条件有变，请重新确认价格和库存。', en: 'Order details changed. Review the price and availability again.' };
  }
}

async function orderResult<T>(response: Response) {
  try { return await handleApi<T>(response); }
  catch (reason) {
    // An expired coupon fails validation before the server compares totals.
    if (reason instanceof Error && (response.status === 409 || (response.status === 400 && /coupon/i.test(reason.message)))) {
      throw new OrderQuoteConflict(reason.message);
    }
    throw reason;
  }
}

export async function quotePlatformOrder(items: Record<string, unknown>[], couponCode?: string, signal?: AbortSignal): Promise<PlatformQuote> {
  const quote = await orderResult<PlatformQuote>(await sessionFetch(apiUrl('/v1/platform/orders/quote?v=2'), {
    method: 'POST', headers: authHeaders(), signal,
    body: JSON.stringify({ items, ...(couponCode?.trim() ? { couponCode: couponCode.trim() } : {}) }),
  }));
  orderPriceLock(quote.totalAmountMinor, quote.currency);
  return quote;
}

/** Callers retain this key after a lost response so a retry cannot reserve a second order. */
export async function createPlatformOrder(payload: Record<string, unknown>, requestKey = crypto.randomUUID()): Promise<PlatformActionResult> {
  return orderResult<PlatformActionResult>(await sessionFetch(apiUrl('/v1/platform/orders'), {
    method: 'POST', headers: { ...authHeaders(), 'Idempotency-Key': requestKey },
    body: JSON.stringify(payload),
  }));
}
