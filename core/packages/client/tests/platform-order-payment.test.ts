// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlatformEntity } from '@/lib/platform-types';
const mocks = vi.hoisted(() => ({ embedded: false, wechat: false, copy: vi.fn(), pay: vi.fn(), quote: vi.fn() }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh', tr: ({ zh }: { zh: string }) => zh }));
vi.mock('@/lib/miniprogram-bridge', () => ({ isDouyinWebViewCandidate: () => false, isMiniProgramCommerceRestricted: async () => mocks.embedded, openMiniProgramOrderPayment: vi.fn() }));
vi.mock('@/lib/wechat-share', () => ({ isInWeChat: () => mocks.wechat }));
vi.mock('@/lib/clipboard', () => ({ writeClipboardText: mocks.copy }));
vi.mock('@/lib/auth-store', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/auth-store')>(),
  useAuthUser: () => ({ uid: 1 }),
}));
vi.mock('@/lib/platform-checkout', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/platform-checkout')>(),
  quotePlatformOrder: mocks.quote,
}));
import { canCheckoutCourse, courseCatalogDetails, courseListPrice } from '@/lib/platform-course-catalog';
import { PlatformPurchaseForm } from '@/components/platform/PlatformPurchaseForm';
import { PlatformCoursePurchaseInfo } from '@/components/platform/PlatformCoursePurchaseInfo';
import PlatformCourseCheckout from '@/components/platform/PlatformCourseCheckout';
import { PlatformCourseOrder, PlatformOrderPayment } from '@/components/platform/PlatformOrderPayment';

describe('order checkout controls', () => {
  let host: HTMLDivElement, root: Root, entity: PlatformEntity;
  const attempt = { id: 'attempt', provider: 'wechat', status: 'pending', expiresAt: '2099-01-01T00:00:00Z', clientType: 'pc', qrCodeDataUrl: 'data:image/png;base64,fixture' };
  const render = async () => { await act(async () => root.render(createElement(PlatformOrderPayment, { entity, busy: null, runAction: mocks.pay }))); };
  const click = async () => { await act(async () => host.querySelector<HTMLButtonElement>('.platform-pay-submit')!.click()); };
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    mocks.embedded = false; mocks.wechat = false;
    mocks.pay.mockReset().mockResolvedValue(attempt); mocks.copy.mockReset().mockResolvedValue(undefined);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Desktop Browser');
    entity = { id: 'order', title: 'Order', status: 'pending_payment', data: { status: 'pending_payment', totalAmountMinor: 5800, currency: 'CNY',
      paymentChannels: { alipay: true, wechatNative: true, wechatH5: true, wechatMiniProgram: false } } };
    host = document.createElement('div'); document.body.append(host); root = createRoot(host);
  });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); });
  it('shows only explicit course list prices with valid minor units and currency', () => {
    const price = (baseAmountMinor: unknown, currency = 'CNY') =>
      courseListPrice({ id: 'one', title: 'One', data: { baseAmountMinor, currency } });
    expect(price('6900')).toContain('69.00');
    expect(price(0)).toContain('0.00');
    expect(price(6900, '')).toBeNull();
    for (const amount of [undefined, null, '', false, '69.5', -100, Number.MAX_SAFE_INTEGER + 1]) {
      expect(price(amount)).toBeNull();
    }
  });
  it('keeps missing goals, learner level and incomplete video totals explicit', async () => {
    const course = { id: 'course', title: 'Course', summary: 'An introductory course' };
    const details = courseCatalogDetails(course);
    const renderInfo = (lessons: unknown[]) => act(async () => root.render(createElement(PlatformCoursePurchaseInfo, {
      course, details, lessons,
    })));
    const fields = () => [...host.querySelectorAll('dd')].map(item => item.textContent);
    await renderInfo([{ hasVideo: true, durationSeconds: 31 }, { hasVideo: true, durationSeconds: null }]);
    expect(fields().slice(0, 3)).toEqual(['未说明', '未说明', '已知 31 秒，部分时长未提供']);
    await renderInfo([{ hasVideo: false, durationSeconds: 100 }]);
    expect(fields()[2]).toBe('无视频课时');
    await renderInfo([{ hasVideo: true, durationSeconds: 0 }]);
    expect(fields()[2]).toBe('未提供');
  });
  it('shows course terms before payment and uses the current quote instead of the list price', async () => {
    vi.useFakeTimers();
    try {
      mocks.quote.mockReset().mockResolvedValue({
        currency: 'CNY', subtotalAmountMinor: 400, discountAmountMinor: 0, totalAmountMinor: 400,
        paymentChannels: { wechatNative: true }, member: true,
      });
      const course = { id: 'course', title: 'Course', data: {
        enrollmentMode: 'purchase', baseAmountMinor: '500', currency: 'CNY',
        presentation: { targetZh: '完成练习', tags: ['level:beginner'] },
        lessons: [
          { hasVideo: true, durationSeconds: 31, accessScope: 'public' },
          { hasVideo: false, durationSeconds: 45 },
          { hasVideo: true, durationSeconds: 60, accessScope: 'entitled' },
        ],
      } };
      await act(async () => root.render(createElement(PlatformCourseCheckout, {
        course, busy: null, message: null, runAction: mocks.pay, orderRequest: { current: null },
      })));
      await act(async () => vi.advanceTimersByTimeAsync(0));
      const info = host.querySelector('dl')!;
      const submit = host.querySelector<HTMLButtonElement>('button[type=submit]')!;
      expect(info.compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(info.textContent).toContain('完成练习');
      expect(info.textContent).toContain('初级');
      expect(info.textContent).toContain('1 分 31 秒');
      expect(info.textContent).toContain('未设固定到期日');
      expect(info.textContent).toContain('退款条件未说明');
      expect(host.querySelector('.platform-checkout-total')?.textContent).toContain('4.00');
      expect(mocks.pay).not.toHaveBeenCalled();
      await act(async () => submit.click());
      expect(mocks.pay).toHaveBeenCalledWith('create-order', undefined, expect.objectContaining({
        sellableId: 'course', expectedCurrency: 'CNY', expectedTotalAmountMinor: 400,
      }));
    } finally { vi.useRealTimers(); }
  });
  it('shows the exact amount on the primary button and prevents rapid duplicate submissions', async () => {
    await render(); expect(host.querySelector('.platform-pay-submit')?.textContent).toContain('58.00');
    await act(async () => { const button = host.querySelector<HTMLButtonElement>('.platform-pay-submit')!; button.click(); button.click(); });
    expect(mocks.pay).toHaveBeenCalledTimes(1);
    expect(mocks.pay).toHaveBeenCalledWith('start-payment', 'order', { provider: 'wechat', clientType: 'pc', lang: 'zh' });
    expect(host.querySelector('.platform-pay-qr img')?.getAttribute('src')).toBe(attempt.qrCodeDataUrl);
  });
  const eventTicket = (rule: Record<string, unknown>) => ({ sellableType: 'event_ticket', snapshot: { competition: rule } });
  const agreement = () => host.querySelector<HTMLInputElement>('.platform-pay-policy input')!;
  it('requires one checkout agreement for all selected events and resets it if the terms change', async () => {
    const policy = { refundTemplate: 'before_24h', startsAt: '2099-01-03T02:00:00Z', baseFeeMinor: 5000 };
    entity.data = { ...entity.data, items: [eventTicket(policy), eventTicket({ ...policy, baseFeeMinor: 0 })] };
    await render();
    expect(host.querySelectorAll('.platform-pay-policy')).toHaveLength(1);
    expect(host.textContent).toContain('2099-01-02 10:00 北京时间');
    expect(host.textContent).toContain('整单退款');
    expect(host.textContent).toContain('基础报名费');
    await click();
    expect(mocks.pay).not.toHaveBeenCalled();
    await act(async () => agreement().click());
    await render();
    expect(agreement().checked).toBe(true);
    entity.data = { ...entity.data, items: [eventTicket({refundTemplate: 'custom', refundPolicy: '报名截止前可申请退款'})] };
    await render();
    expect(agreement().checked).toBe(false);
    expect(host.textContent).toContain('报名截止前可申请退款');
    await act(async () => agreement().click());
    await click();
    expect(mocks.pay).toHaveBeenCalledTimes(1);
  });

  it('only reveals an existing competition QR code after acknowledging the refund deadline', async () => {
    entity.data = { ...entity.data, activePayment: attempt, items: [
      eventTicket({ refundTemplate: 'before_24h', startsAt: '2020-01-01T03:00:00Z' }),
    ] };
    await render();
    expect(host.textContent).toContain('退款申请已截止');
    expect(host.querySelector('.platform-pay-qr')).toBeNull();
    await act(async () => agreement().click());
    expect(host.querySelector('.platform-pay-qr img')).not.toBeNull();
    expect(mocks.pay).not.toHaveBeenCalled();
  });

  it('removes a newly issued payment QR code when a refreshed order no longer has an active attempt', async () => {
    entity = { ...entity, data: { ...entity.data, activePayment: null, items: [
      eventTicket({ refundTemplate: 'before_24h', startsAt: '2099-01-03T02:00:00Z' }),
    ] } };
    await render();
    await act(async () => agreement().click());
    await click();
    expect(host.querySelector('.platform-pay-qr img')).not.toBeNull();

    entity = { ...entity, data: { ...entity.data, activePayment: null } };
    await render();
    expect(host.querySelector('.platform-pay-qr img')).toBeNull();
  });

  it('requires a new confirmation when the refund deadline passes during checkout', async () => {
    vi.useFakeTimers();
    try {
      const startsAt = new Date(Date.now() + 2000).toISOString();
      entity.data = { ...entity.data, items: [eventTicket({refundTemplate: 'before_start', startsAt})] };
      await render();
      await act(async () => agreement().click());
      await act(async () => vi.advanceTimersByTime(2001));
      expect(host.textContent).toContain('退款申请已截止');
      expect(agreement().checked).toBe(false);
      await click();
      expect(mocks.pay).not.toHaveBeenCalled();
    } finally { vi.useRealTimers(); }
  });

  it('leaves confirmation to native checkout and never shows terms for free orders', async () => {
    mocks.embedded = true;
    entity.data = { ...entity.data, paymentChannels: { wechatMiniProgram: true },
      items: [eventTicket({ refundTemplate: 'custom', refundPolicy: '本场可全额退款' })] };
    await render();
    expect(host.textContent).toContain('本场可全额退款');
    expect(agreement()).toBeNull();
    expect(host.querySelector<HTMLButtonElement>('.platform-pay-submit')?.disabled).toBe(false);
    entity.data = { ...entity.data, totalAmountMinor: 0 };
    await render();
    expect(host.textContent).toBe('');
  });

  it('keeps a previously issued non-competition QR visible without a competition agreement', async () => {
    mocks.embedded = true;
    entity.data = { ...entity.data, activePayment: attempt, items: [{ sellableType: 'course' }] };
    await render();
    expect(agreement()).toBeNull();
    expect(host.querySelector('.platform-pay-qr img')).not.toBeNull();
  });

  it('allows Alipay selection before starting a payment', async () => {
    await render(); await act(async () => host.querySelector<HTMLInputElement>('input[value=alipay]')!.click()); await click();
    expect(mocks.pay).toHaveBeenCalledWith('start-payment', 'order', { provider: 'alipay', clientType: 'pc', lang: 'zh' });
  });
  it('restores the original QR payment and locks a second provider', async () => {
    entity.data = { ...entity.data, activePayment: attempt }; await render();
    expect(host.querySelector('.platform-pay-qr img')).not.toBeNull();
    expect(host.querySelector<HTMLInputElement>('input[value=alipay]')!.disabled).toBe(true);
    expect(host.querySelector('.platform-pay-submit')?.textContent).toContain('继续支付');
    await click(); expect(mocks.pay).toHaveBeenCalledWith('start-payment', 'order', { provider: 'wechat', clientType: 'pc', lang: 'zh' });
  });
  it('uses H5 on mobile browsers and copies the order link inside WeChat without creating a payment', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('iPhone'); await render(); await click();
    expect(mocks.pay).toHaveBeenCalledWith('start-payment', 'order', { provider: 'wechat', clientType: 'wap', lang: 'zh' });
  });
  it('guides embedded WeChat users to the external browser', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('iPhone MicroMessenger'); mocks.wechat = true;
    await render(); await click(); expect(mocks.pay).not.toHaveBeenCalled();
    expect(mocks.copy).toHaveBeenCalledWith(`${window.location.origin}/zh/platform/orders/order`);
    expect(host.textContent).toContain('链接已复制');
  });
  it('blocks checkout without a usable channel, supports retry and allows zero-cost enrollment', async () => {
    vi.useFakeTimers();
    const quote = { currency: 'CNY', subtotalAmountMinor: 500, discountAmountMinor: 0, totalAmountMinor: 500, paymentChannels: {} };
    mocks.quote.mockReset().mockResolvedValueOnce(quote).mockResolvedValueOnce({ ...quote, totalAmountMinor: 0, discountAmountMinor: 500 });
    try {
      await act(async () => root.render(createElement(PlatformPurchaseForm, {
        kind: 'course', entity: { id: 'course', title: 'Course' }, busy: null, runAction: mocks.pay,
      })));
      await act(async () => vi.advanceTimersByTimeAsync(0));
      expect(host.querySelector('[type=submit]')).toBeNull();
      expect(host.querySelector('a[href="/contact"]')).not.toBeNull();
      await act(async () => host.querySelector('form')!.requestSubmit());
      expect(mocks.pay).not.toHaveBeenCalled();
      await act(async () => host.querySelector<HTMLButtonElement>('.platform-payment-help button')!.click());
      await act(async () => host.querySelector<HTMLButtonElement>('[type=submit]')!.click());
      const payload = mocks.pay.mock.calls[0][2];
      expect(payload).toMatchObject({ expectedCurrency: 'CNY', expectedTotalAmountMinor: 0 });
      expect(payload).not.toHaveProperty('provider');
    } finally { vi.useRealTimers(); }
  });

  it('resumes a previously reserved course instead of submitting another order', async () => {
    vi.useFakeTimers();
    mocks.quote.mockReset().mockResolvedValueOnce({ currency: 'CNY', totalAmountMinor: 1000,
      pendingOrder: { id: 'original', totalAmountMinor: 500, currency: 'CNY' } });
    try {
      await act(async () => root.render(createElement(PlatformPurchaseForm, {
        kind: 'course', entity: { id: 'course', title: 'Course' }, busy: null, runAction: mocks.pay,
      })));
      await act(async () => vi.advanceTimersByTimeAsync(0));
      expect(host.querySelector('form')).toBeNull();
      expect(host.querySelector('a[href="/platform/orders/original"]')?.textContent).toContain('5.00');
      expect(mocks.pay).not.toHaveBeenCalled();
    } finally { vi.useRealTimers(); }
  });

  it('keeps a mobile attempt on mobile, suppresses checkout under review and opens only a confirmed lesson', async () => {
    const item = { sellableType: 'course', courseId: 'course', snapshot: { titleZh: '进阶课' }, learningLessonId: 'first' };
    const renderOrder = async () => act(async () => root.render(createElement(PlatformCourseOrder, {
      entity, item, busy: null, runAction: mocks.pay, stale: false, refresh: async () => true,
    })));
    entity.data = { ...entity.data, items: [item], activePayment: { ...attempt, clientType: 'wap', qrCodeDataUrl: undefined } };
    await renderOrder();
    expect(host.textContent).toContain('手机浏览器');
    expect(host.querySelector('.platform-pay-submit')).toBeNull();
    expect(host.querySelector('a[href*="/learn/"]')).toBeNull();
    entity.data = { ...entity.data, status: 'cancelled', paymentReviewRequired: true, activePayment: attempt };
    await renderOrder();
    expect(host.textContent).toContain('请勿再次付款');
    expect(host.querySelector('a[href*="checkout"], .platform-pay-qr, .platform-pay-submit')).toBeNull();
    entity.data = { ...entity.data, status: 'pending_payment', paymentReviewRequired: false, courseAlreadyPurchased: true };
    await renderOrder();
    expect(host.textContent).toContain('已通过其他订单购买');
    expect(host.querySelector('.platform-pay-qr, .platform-pay-submit, a[href*="/learn/"]')).toBeNull();
    entity.data = { ...entity.data, status: 'fulfilled', courseAlreadyPurchased: false };
    await renderOrder();
    expect(host.querySelector('a[href="/platform/courses/course/learn/first"]')).not.toBeNull();
    expect(mocks.pay).not.toHaveBeenCalled();
  });

  it('does not offer unconfigured channels or charge an already paid order', async () => {
    entity.data = { ...entity.data, paymentChannels: {} }; await render(); expect(host.querySelector('button')).toBeNull();
    entity.data = { ...entity.data, status: 'paid' }; await render(); expect(host.textContent).toBe('');
  });
});

it('automatically quotes a single course, reprices a coupon, and keeps the retry on one order key', async () => {
  vi.useFakeTimers();
  const host = document.createElement('div'), root = createRoot(host);
  const quote = { currency: 'CNY', paymentChannels: { wechatNative: true }, subtotalAmountMinor: 2000, discountAmountMinor: 0, totalAmountMinor: 2000, member: false };
  mocks.quote.mockReset().mockResolvedValueOnce(quote).mockResolvedValueOnce({ ...quote, discountAmountMinor: 500, totalAmountMinor: 1500 });
  const pending = Promise.withResolvers<undefined>();
  const order = vi.fn().mockReturnValueOnce(pending.promise).mockResolvedValueOnce(undefined);
  try {
    await act(async () => root.render(createElement(PlatformPurchaseForm, {
      kind: 'course', busy: null, runAction: order,
      entity: { id: 'course-1', title: 'Course', data: { baseAmountMinor: 2000, currency: 'CNY' } },
    })));
    await act(async () => vi.advanceTimersByTimeAsync(0));
    expect(mocks.quote).toHaveBeenCalledWith([{ courseId: 'course-1', quantity: 1 }], '', expect.any(AbortSignal));
    expect(host.querySelector('select, input[type=number]')).toBeNull();
    const input = host.querySelector('input')!;
    const submit = host.querySelector<HTMLButtonElement>('button[type=submit]')!;
    expect(submit.disabled).toBe(false);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'CUT5');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(submit.disabled).toBe(true);
    await act(async () => vi.advanceTimersByTimeAsync(400));
    expect(mocks.quote).toHaveBeenLastCalledWith([{ courseId: 'course-1', quantity: 1 }], 'CUT5', expect.any(AbortSignal));
    expect(host.querySelector('.platform-quote strong')?.textContent).toContain('15.00');
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    input.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(order).not.toHaveBeenCalled();
    const placeOrder = () => host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await act(async () => { placeOrder(); placeOrder(); });
    expect(order).toHaveBeenCalledTimes(1);
    await act(async () => pending.resolve(undefined));
    await act(async () => placeOrder());
    expect(order).toHaveBeenCalledTimes(2);
    expect(order.mock.calls[1]).toEqual(order.mock.calls[0]);
    expect(order).toHaveBeenLastCalledWith('create-order', undefined, {
      sellableType: 'course', sellableId: 'course-1', quantity: 1, couponCode: 'CUT5',
      provider: 'wechat', clientType: 'pc', expectedCurrency: 'CNY', expectedTotalAmountMinor: 1500, requestKey: expect.any(String),
    });
  } finally { await act(async () => root.unmount()); vi.useRealTimers(); }
});

it('only offers checkout for paid courses that still have locked lessons', () => {
  const canOpen = (enrollmentMode: string, access: string[], includePaid = true) => canCheckoutCourse({
    id: 'course', title: 'Course', data: {
      enrollmentMode, lessonAccess: access.map(id => ({ id })),
      lessons: [{ id: 'trial', accessScope: 'public' },
        ...(includePaid ? [{ id: 'one', accessScope: 'entitled' }, { slug: 'two', accessScope: 'entitled' }] : [])],
    },
  });
  expect(canOpen('purchase', [])).toBe(true);
  expect(canOpen('purchase', ['one'])).toBe(true);
  expect(canOpen('purchase', ['one', 'two'])).toBe(false);
  expect(canOpen('purchase', [], false)).toBe(false);
  for (const mode of ['free', 'invite', 'admin_grant']) expect(canOpen(mode, [])).toBe(false);
});
