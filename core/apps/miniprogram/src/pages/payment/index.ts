import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { applyNativeAppearance } from '../../lib/appearance';
import { ApiError, getStoredSession, miniProgramLoginCode, requestJson } from '../../lib/auth';
import { tr } from '../../lib/i18n';
import { isDouyinMiniProgram, miniProgramApi } from '../../lib/platform';
import { clearRuntimeTimeout, scheduleRuntimeTimeout, type RuntimeTimer } from '../../lib/runtime-timers';

interface PaymentParameters {
  timeStamp: string; nonceStr: string; package: string; signType: 'RSA'; paySign: string;
}
interface CompetitionTerms {
  refundTemplate?: string; startsAt?: string; refundPolicy?: string; baseFeeMinor?: number;
}
interface Order {
  id: string; orderNumber: string; status: string; currency: string; totalAmountMinor: number;
  items: Array<{ sellableType: string; snapshot?: { competition?: CompetitionTerms } }>;
}
interface PaymentState {
  orderId: string; visible: boolean; token: string; polls: number; timer: RuntimeTimer | null;
  refreshRevision: number;
  checkoutError?: string;
  payableOrder?: Order;
}
const states = new WeakMap<object, PaymentState>();
const ORDER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function refundPolicy(order: Order): string {
  const rule = order.items[0]?.snapshot?.competition;
  if (!rule || !order.items.every(item => item.snapshot?.competition)) return '';
  let policy = typeof rule.refundPolicy === 'string' ? rule.refundPolicy.trim() : '';
  const template = rule.refundTemplate;
  if (template === 'before_24h' || template === 'before_start') {
    const cutoff = Date.parse(rule.startsAt ?? '') - (template === 'before_24h' ? 86_400_000 : 0);
    policy = template === 'before_24h'
      ? tr({ en: 'Request a full refund up to 24 hours before the competition starts.', zh: '全额退款申请截至开赛前 24 小时。' })
      : tr({ en: 'Request a full refund before the competition starts.', zh: '须在开赛前申请全额退款。' });
    if (Number.isFinite(cutoff)) {
      // Mini Program runtimes need not provide Intl.DateTimeFormat with time zone data.
      const wall = new Date(cutoff + 8 * 3_600_000);
      const day = toLocalIsoDate(new Date(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate(), 12));
      const time = `${day} ${String(wall.getUTCHours()).padStart(2, '0')}:${String(wall.getUTCMinutes()).padStart(2, '0')}`;
      policy += tr({ en: ` Deadline ${time} (UTC+8).`, zh: `截止时间为北京时间 ${time}。` });
      if (template === 'before_24h' ? Date.now() > cutoff : Date.now() >= cutoff) {
        policy += tr({ en: ' The refund deadline has passed.', zh: '退款申请已截止。' });
      }
    }
  }
  if (!policy) return '';
  const notes = [policy];
  if (order.items.length > 1) {
    notes.push(tr({ en: 'Refunds apply to the entire order, not individual events.', zh: '按整笔订单退款，不能单独退其中一项。' }));
  }
  if (Number(rule.baseFeeMinor) > 0) {
    notes.push(tr({ en: 'Resolve paid additions before refunding the base fee. Unused free additions will be cancelled.', zh: '退还基础报名费前，须先处理其他付费增报订单。未使用的免费增报会一并取消。' }));
  }
  return notes.join('\n');
}

const accountMismatch = () => tr({ en: 'Sign in with the WeChat account used for this order, then try again.', zh: '请使用下单时绑定的微信账号登录，再重试。' });
function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'PAYMENT_NOT_CONFIGURED') return tr({ en: 'WeChat payment is not yet available for this Mini Program.', zh: '此小程序暂未开通微信支付。' });
    if (error.status === 401 || error.status === 403) return accountMismatch();
    if (error.status === 409) return tr({ en: 'The order has changed. Refresh its status before retrying.', zh: '订单状态已变化，请刷新后再试。' });
    if (error.status === 404) return tr({ en: 'This order is unavailable.', zh: '无法找到此订单。' });
  }
  return tr({ en: 'Unable to confirm payment. Refresh the order or try again later.', zh: '暂时无法确认支付，请刷新订单或稍后重试。' });
}

function createLabels() { return {
      title: tr({ en: 'Competition entry', zh: '赛事报名支付' }),
      pay: tr({ en: 'Pay with WeChat', zh: '微信支付' }),
      refund: tr({ en: 'Refund policy', zh: '退款规则' }),
      agree: tr({ en: 'I agree to the refund policy', zh: '同意退款规则' }),
      refresh: tr({ en: 'Refresh status', zh: '刷新支付状态' }),
      return: tr({ en: 'Return to order', zh: '返回订单' }),
}; }

Page({
  data: {
    appearanceStyle: '',
    labels: createLabels(),
    amount: '', orderNumber: '', message: '', error: '', canPay: false, hasOrder: false, busy: false,
    refundPolicy: '', agreed: false,
  },
  onLoad(options: Record<string, string | undefined>) {
    const orderId = options.orderId ?? '';
    if (isDouyinMiniProgram()) {
      this.setData({ message: tr({ en: 'Competition payment is not available in the Douyin Mini Program.', zh: '抖音小程序暂不支持赛事报名支付。' }) });
      return;
    }
    if (!ORDER_ID.test(orderId)) {
      this.setData({ error: tr({ en: 'Invalid order link.', zh: '订单链接无效。' }) });
      return;
    }
    const session = getStoredSession();
    if (!session) {
      this.setData({ error: tr({ en: 'Sign in from the Me tab, then return to your order.', zh: '请先在「我的」登录，再回到订单。' }) });
      return;
    }
    states.set(this, { orderId, token: session.token, visible: true, polls: 0, timer: null, refreshRevision: 0 });
    this.setData({ hasOrder: true, canPay: false, agreed: false, refundPolicy: '', message: tr({ en: 'Loading order…', zh: '正在读取订单…' }) });
  },
  refreshLocale() { this.setData({ labels: createLabels() }); },
  onShow() {
    this.refreshLocale();
    applyNativeAppearance();
    miniProgramApi().setNavigationBarTitle({ title: this.data.labels.title });
    const state = states.get(this);
    if (!state) return;
    state.visible = true;
    if (this.currentOrder(state) && state.checkoutError) this.setData({ error: state.checkoutError });
    void this.syncOrder();
  },
  onHide() {
    const state = states.get(this);
    if (!state) return;
    state.visible = false;
    state.refreshRevision++;
    clearRuntimeTimeout(state.timer);
    state.timer = null;
  },
  onUnload() { this.onHide(); states.delete(this); },
  currentOrder(state: PaymentState) {
    if (states.get(this) !== state || !state.visible) return false;
    if (getStoredSession()?.token === state.token) return true;
    clearRuntimeTimeout(state.timer);
    states.delete(this);
    this.setData({ hasOrder: false, orderNumber: '', amount: '', canPay: false, agreed: false, refundPolicy: '',
      busy: false, message: '', error: accountMismatch() });
    return false;
  },
  refresh() {
    const state = states.get(this);
    if (!state || !this.currentOrder(state)) return;
    state.polls = 0;
    state.checkoutError = undefined;
    this.setData({ error: '' });
    return this.syncOrder();
  },
  async syncOrder() {
    const state = states.get(this);
    if (!state || !this.currentOrder(state)) return;
    // Polls, manual refresh and a return from WeChat can overlap for the same order.
    const revision = ++state.refreshRevision;
    const current = () => revision === state.refreshRevision && this.currentOrder(state);
    clearRuntimeTimeout(state.timer);
    state.timer = null;
    try {
      const order = await requestJson<Order>(`/platform/orders/${state.orderId}`, { token: state.token });
      if (!current()) return;
      if (order.id !== state.orderId || !Number.isSafeInteger(Number(order.totalAmountMinor))) throw new Error('Invalid order');
      const paid = ['paid', 'fulfilled', 'partially_fulfilled'].includes(order.status);
      if (paid) state.checkoutError = undefined;
      const pending = order.status === 'pending_payment';
      const ticketOnly = Array.isArray(order.items) && order.items.length > 0 && order.items.every((item) => item.sellableType === 'event_ticket');
      const canPay = pending && ticketOnly && order.currency === 'CNY' && Number(order.totalAmountMinor) > 0;
      const policy = canPay ? refundPolicy(order) : '';
      state.payableOrder = canPay ? order : undefined;
      const amount = `${order.currency} ${(Number(order.totalAmountMinor) / 100).toFixed(2)}`;
      this.setData({
        orderNumber: order.orderNumber, amount, canPay, refundPolicy: policy,
        agreed: !!policy && this.data.agreed && policy === this.data.refundPolicy && amount === this.data.amount,
        message: paid ? tr({ en: 'Payment confirmed. Return to your order to view your entry.', zh: '支付已确认，返回订单查看报名。' })
          : canPay ? tr({ en: 'CubeRoot collects your entry fee. Your entry is confirmed after payment.', zh: '报名费由 CubeRoot 统一收取，支付确认后报名生效。' })
          : tr({ en: 'This order cannot be paid here. Return to your order for details.', zh: '此订单当前无法在这里支付，请返回订单查看详情。' }),
        error: state.checkoutError ?? '',
      });
      if (pending && state.polls++ < 15) state.timer = scheduleRuntimeTimeout(() => {
        if (current()) void this.syncOrder();
      }, 2000);
    } catch (error) {
      if (!current()) return;
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        state.payableOrder = undefined;
        this.setData({ orderNumber: '', amount: '', message: '', canPay: false, agreed: false, refundPolicy: '' });
      }
      this.setData({ error: errorMessage(error) });
    }
  },
  consent(event: WechatMiniprogram.CheckboxGroupChange) {
    if (!this.data.busy && this.data.refundPolicy) this.setData({ agreed: event.detail.value.includes('agree') });
  },
  async pay() {
    const state = states.get(this);
    if (!state || this.data.busy || isDouyinMiniProgram()) return;
    const { amount, refundPolicy: initialPolicy } = this.data;
    const ready = () => {
      if (!this.currentOrder(state) || !state.payableOrder || !this.data.canPay) return false;
      // The deadline can pass after polling ends or while opening WeChat.
      const currentPolicy = refundPolicy(state.payableOrder);
      if (currentPolicy !== this.data.refundPolicy) {
        this.setData({ refundPolicy: currentPolicy, agreed: false });
        return false;
      }
      return amount === this.data.amount && initialPolicy === currentPolicy && (!currentPolicy || this.data.agreed);
    };
    if (!ready()) return;
    state.checkoutError = undefined;
    this.setData({ busy: true, error: '' });
    try {
      // Revalidate all reserved events on every retry. The API can reuse a live attempt.
      const code = await miniProgramLoginCode();
      if (!ready()) return;
      const result = await requestJson<{ requestPayment?: PaymentParameters }>(`/platform/orders/${state.orderId}/payment-attempts`, {
        method: 'POST', token: state.token, timeoutMs: 30_000,
        body: { provider: 'wechat', clientType: 'miniprogram', code },
        idempotencyKey: `mini-payment:${state.orderId}:${Date.now()}`,
      });
      const params = result.requestPayment;
      if (!params || params.signType !== 'RSA' || !/^prepay_id=\S+$/.test(params.package)
        || !/^\d+$/.test(params.timeStamp) || !params.nonceStr || !params.paySign) throw new Error('Invalid payment response');
      if (!ready()) return;
      await new Promise<void>((resolve, reject) => miniProgramApi().requestPayment({
        ...params, success: () => resolve(), fail: (error) => reject(error),
      }));
      if (this.currentOrder(state)) this.setData({ message: tr({ en: 'Confirming payment…', zh: '正在确认支付结果…' }) });
    } catch (error) {
      // WeChat may deliver the result before the payment page becomes visible again.
      if (states.get(this) === state && getStoredSession()?.token === state.token) {
        const cancelled = error && typeof error === 'object' && 'errMsg' in error && String(error.errMsg).includes('cancel');
        state.checkoutError = cancelled ? tr({ en: 'Payment cancelled. You can retry while the order is open.', zh: '已取消支付，订单有效期内可重试。' }) : errorMessage(error);
        if (state.visible) this.setData({ error: state.checkoutError });
      }
    } finally {
      if (states.get(this) === state) { this.setData({ busy: false }); state.polls = 0; void this.syncOrder(); }
    }
  },
  returnToOrder() {
    miniProgramApi().navigateBack({ delta: 1, fail: () => miniProgramApi().switchTab({ url: '/pages/account/index' }) });
  },
});
