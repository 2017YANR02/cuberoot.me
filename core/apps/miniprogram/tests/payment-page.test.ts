import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ requestJson: vi.fn(), getStoredSession: vi.fn(), miniProgramLoginCode: vi.fn() }));
vi.mock('../src/lib/auth', () => ({ ...auth, ApiError: class extends Error { status = 0; code = null; } }));
const id = '11111111-1111-4111-8111-111111111111';
const order = { id, orderNumber: 'CR123', status: 'pending_payment', currency: 'CNY', totalAmountMinor: 1234, items: [{ sellableType: 'event_ticket' }] };
const params = { timeStamp: '1750000000', nonceStr: 'nonce', package: 'prepay_id=abc', signType: 'RSA', paySign: 'signed' };
interface PaymentPage {
  data: { message: string; error: string; busy: boolean; canPay: boolean; amount: string; agreed: boolean; refundPolicy: string };
  consent(event: { detail: { value: string[] } }): void;
  setData(data: Partial<PaymentPage['data']>): void;
  onLoad(options: Record<string, string>): void;
  onShow(): void;
  onHide(): void;
  onUnload(): void;
  refresh(): Promise<void>;
  pay(): Promise<void>;
}
async function loadPage(requestPayment = vi.fn(), target = 'wechat') {
  let page: PaymentPage | undefined;
  vi.stubGlobal('__MINI_PROGRAM_TARGET__', target);
  vi.stubGlobal(target === 'wechat' ? 'wx' : 'tt', { requestPayment, setNavigationBarTitle: vi.fn() });
  vi.stubGlobal('Page', (options: PaymentPage) => { page = options; });
  await import('../src/pages/payment/index');
  if (!page) throw new Error('Page not registered');
  page.setData = function (data) { Object.assign(this.data, data); };
  return page;
}
beforeEach(() => {
  vi.useFakeTimers();
  auth.getStoredSession.mockReturnValue({ token: 'session-token' });
  auth.miniProgramLoginCode.mockResolvedValue('one-use-code');
  auth.requestJson.mockImplementation((path: string) => Promise.resolve(path.endsWith('payment-attempts') ? { requestPayment: params } : order));
});
afterEach(() => { vi.clearAllMocks(); vi.resetModules(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('native competition payment', () => {
  it.each(['pending', 'failed'])('ignores a late %s refresh after payment was confirmed', async outcome => {
    const page = await loadPage();
    page.onLoad({ orderId: id });
    let settle!: () => void;
    auth.requestJson.mockReturnValueOnce(new Promise((resolve, reject) => {
      settle = () => outcome === 'pending' ? resolve(order) : reject(new Error('offline'));
    })).mockResolvedValueOnce({ ...order, status: 'paid' });
    const earlier = page.refresh();
    await page.refresh();
    settle();
    await earlier;
    expect(page.data).toMatchObject({ canPay: false, error: '' });
    expect(page.data.message).toContain('支付已确认');
    expect(vi.getTimerCount()).toBe(0);
    page.onUnload();
  });

  it('keeps only one poll after returning to an in-flight order', async () => {
    const page = await loadPage();
    page.onLoad({ orderId: id });
    let settle!: (value: unknown) => void;
    auth.requestJson.mockReturnValueOnce(new Promise(resolve => { settle = resolve; }));
    const earlier = page.refresh();
    page.onHide();
    page.onShow();
    settle(order);
    await earlier;
    expect(vi.getTimerCount()).toBe(1);
    page.onHide();
    expect(vi.getTimerCount()).toBe(0);
    page.onUnload();
  });

  it('clears the previous order and stops checkout if the account changes during login', async () => {
    const requestPayment = vi.fn((options: { success(): void }) => options.success());
    const page = await loadPage(requestPayment);
    page.onLoad({ orderId: id });
    await page.refresh();
    auth.miniProgramLoginCode.mockImplementationOnce(async () => {
      auth.getStoredSession.mockReturnValue({ token: 'new-session' });
      return 'code';
    });
    await page.pay();
    expect(requestPayment).not.toHaveBeenCalled();
    expect(auth.requestJson).toHaveBeenCalledTimes(1);
    expect(page.data).toMatchObject({ canPay: false, amount: '', busy: false });
  });

  it('requires consent to the paid order snapshot, preserves it on polls and resets it when terms change', async () => {
    const requestPayment = vi.fn((options: { success(): void }) => options.success());
    const page = await loadPage(requestPayment);
    const competition = { refundTemplate: 'before_24h', startsAt: '2099-02-01T19:30:00Z', baseFeeMinor: 1000 };
    const ticket = { sellableType: 'event_ticket', snapshot: { competition } };
    const checkout = { ...order, items: [ticket, ticket] };
    auth.requestJson.mockImplementation((path: string) => Promise.resolve(path.endsWith('payment-attempts') ? { requestPayment: params } : checkout));
    page.onLoad({ orderId: id });
    await page.refresh();
    expect(page.data.refundPolicy).toContain('2099-02-01 03:30');
    expect(page.data.refundPolicy).toContain('整笔订单退款');
    expect(page.data.refundPolicy).toContain('基础报名费');
    await page.pay();
    expect(auth.miniProgramLoginCode).not.toHaveBeenCalled();
    page.consent({ detail: { value: ['agree'] } });
    await page.refresh();
    expect(page.data.agreed).toBe(true);
    await page.pay();
    expect(requestPayment).toHaveBeenCalledTimes(1);
    const custom = { ...ticket, snapshot: { competition: { refundTemplate: 'custom', refundPolicy: '请联系主办方申请退款。' } } };
    auth.requestJson.mockResolvedValue({ ...order, items: [custom] });
    await page.refresh();
    expect(page.data.refundPolicy).toBe('请联系主办方申请退款。');
    expect(page.data.agreed).toBe(false);
    await page.pay();
    expect(requestPayment).toHaveBeenCalledTimes(1);
    auth.requestJson.mockResolvedValue({ ...checkout, totalAmountMinor: 0 });
    await page.refresh();
    expect(page.data.refundPolicy).toBe('');
    expect(page.data.canPay).toBe(false);
    page.onUnload();
  });

  it.each(['after polling', 'during checkout'])('renews consent when the refund deadline passes %s', async when => {
    const requestPayment = vi.fn((options: { success(): void }) => options.success());
    const page = await loadPage(requestPayment);
    const cutoff = Date.now() + 40_000;
    const competition = { refundTemplate: 'before_24h', startsAt: new Date(cutoff + 86_400_000).toISOString() };
    const checkout = { ...order, items: [{ sellableType: 'event_ticket', snapshot: { competition } }] };
    auth.requestJson.mockImplementation(async (path: string) => {
      if (!path.endsWith('payment-attempts')) return checkout;
      vi.setSystemTime(cutoff + 1);
      return { requestPayment: params };
    });
    page.onLoad({ orderId: id });
    await page.refresh();
    page.consent({ detail: { value: ['agree'] } });
    await vi.advanceTimersByTimeAsync(when === 'after polling' ? 40_001 : 40_000);
    expect(page.data.agreed).toBe(true);
    await page.pay();
    expect(auth.miniProgramLoginCode).toHaveBeenCalledTimes(when === 'after polling' ? 0 : 1);
    expect(requestPayment).not.toHaveBeenCalled();
    expect(page.data.agreed).toBe(false);
    expect(page.data.refundPolicy).toContain('退款申请已截止');
    page.consent({ detail: { value: ['agree'] } });
    await page.pay();
    expect(requestPayment).toHaveBeenCalledTimes(1);
    page.onUnload();
  });

  it('confirms payment from server state, never from requestPayment success', async () => {
    const requestPayment = vi.fn((options: { success(): void }) => options.success());
    const page = await loadPage(requestPayment);
    page.onLoad({ orderId: id });
    await page.refresh();
    expect(page.data.amount).toBe('CNY 12.34');
    await page.pay();
    await Promise.resolve();
    expect(requestPayment).toHaveBeenCalledTimes(1);
    expect(page.data.message).not.toContain('支付已确认');
    expect(auth.requestJson).toHaveBeenCalledWith(`/platform/orders/${id}/payment-attempts`, expect.objectContaining({ token: 'session-token', body: { provider: 'wechat', clientType: 'miniprogram', code: 'one-use-code' } }));
    auth.requestJson.mockResolvedValue({ ...order, status: 'fulfilled' });
    await page.refresh();
    expect(page.data.message).toContain('支付已确认');
    expect(page.data.canPay).toBe(false);
    page.onUnload();
  });

  it('revalidates checkout after cancellation and keeps the cancellation message visible', async () => {
    const requestPayment = vi.fn((options: { fail(error: object): void }) => options.fail({ errMsg: 'requestPayment:fail cancel' }));
    const page = await loadPage(requestPayment);
    page.onLoad({ orderId: id });
    await page.refresh();
    await page.pay();
    await Promise.resolve();
    expect(page.data.error).toContain('已取消支付');
    await page.pay();
    expect(requestPayment).toHaveBeenCalledTimes(2);
    expect(auth.miniProgramLoginCode).toHaveBeenCalledTimes(2);
    auth.requestJson.mockImplementation((path: string) => path.endsWith('payment-attempts')
      ? Promise.reject(new Error('Entry expired')) : Promise.resolve({ ...order, status: 'cancelled' }));
    await page.pay();
    expect(requestPayment).toHaveBeenCalledTimes(2);
    expect(page.data.canPay).toBe(false);
    page.onUnload();
  });

  it.each([
    ['cancel', '已取消支付'],
    ['network', '暂时无法确认支付'],
  ])('keeps a hidden %s result until a manual refresh restarts polling', async (reason, message) => {
    const requestPayment = vi.fn((options: { fail(error: object): void }) => {
      page.onHide();
      options.fail({ errMsg: 'requestPayment:fail ' + reason });
    });
    const page = await loadPage(requestPayment);
    page.onLoad({ orderId: id });
    await page.refresh();
    await page.pay();
    expect(page.data.busy).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    page.onShow();
    await vi.advanceTimersByTimeAsync(32_000);
    expect(page.data.error).toContain(message);
    expect(vi.getTimerCount()).toBe(0);
    await page.refresh();
    expect(page.data.error).toBe('');
    expect(vi.getTimerCount()).toBe(1);
    page.onUnload();
  });

  it('blocks virtual goods and invalid or unauthenticated order entry', async () => {
    const requestPayment = vi.fn();
    const page = await loadPage(requestPayment);
    page.onLoad({ orderId: 'https://example.com' });
    await page.refresh();
    expect(auth.requestJson).not.toHaveBeenCalled();
    page.onLoad({ orderId: id });
    auth.requestJson.mockResolvedValue({ ...order, items: [{ sellableType: 'course' }] });
    await page.refresh();
    await page.pay();
    expect(page.data.canPay).toBe(false);
    expect(requestPayment).not.toHaveBeenCalled();
    page.onUnload();
  });

  it('does not load orders or call WeChat payment on Douyin', async () => {
    const page = await loadPage(vi.fn(), 'douyin');
    page.onLoad({ orderId: id });
    await page.refresh();
    expect(auth.requestJson).not.toHaveBeenCalled();
    expect(page.data.message).toContain('抖音小程序暂不支持');
  });

  it('discards a late order response after leaving the page', async () => {
    let resolve!: (value: unknown) => void;
    auth.requestJson.mockReturnValue(new Promise((done) => { resolve = done; }));
    const page = await loadPage();
    page.onLoad({ orderId: id });
    const refresh = page.refresh();
    page.onUnload();
    resolve({ ...order, status: 'fulfilled' });
    await refresh;
    expect(page.data.canPay).toBe(false);
    expect(page.data.message).not.toContain('支付已确认');
  });
});
