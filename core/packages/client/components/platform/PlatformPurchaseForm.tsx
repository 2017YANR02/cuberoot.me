'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from 'react';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import { useT } from '@/hooks/useT';
import { PlatformPaymentHelp, PlatformPaymentMethods, usePlatformPaymentMethods } from './PlatformPaymentMethods';
import { platformCourseCheckoutHref } from '@/lib/platform-routes';
import { useAuthUser } from '@/lib/auth-store';
import { quotePlatformOrder, type PlatformQuote } from '@/lib/platform-checkout';
import { platformDisplayText, type PlatformActionId, type PlatformActionResult, type PlatformEntity } from '@/lib/platform-types';
import { commerceMoney, commerceRecord, commerceText, ticketAvailability } from './PlatformCommerceContent';

type Quote = PlatformQuote;
export type OrderAttempt = { quoteKey: string; key: string; active: boolean; confirmed?: boolean };
const NO_ADDRESSES: PlatformEntity[] = [];
type RunAction = (action:PlatformActionId,id?:string,payload?:Record<string,unknown>)=>Promise<PlatformActionResult|undefined>;

/** A quote is advisory; creation applies the same server pricing again under its inventory locks. */
export function PlatformPurchaseForm({entity,kind,addresses=NO_ADDRESSES,busy,runAction,orderRequest: sharedRequest}:{orderRequest?:RefObject<OrderAttempt | null>;entity?:PlatformEntity;kind:'product_variant'|'event_ticket'|'course';addresses?:PlatformEntity[];busy:string|null;runAction:RunAction}) {
  const t=useT(); const user=useAuthUser();
  const data=entity?.data??{};
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (kind !== 'event_ticket') return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [kind]);
  const options=useMemo(()=>kind==='course'?[{id:entity?.id,titleZh:entity?.title,titleEn:entity?.title,amountMinor:data.baseAmountMinor,currency:data.currency,status:'active',availableQuantity:1}]:((kind==='product_variant'?data.variants:data.tickets) as unknown[]??[]).map(commerceRecord),[kind,data.variants,data.tickets,data.baseAmountMinor,data.currency,entity?.id,entity?.title]);
  const [selectedOption,setSelected]=useState('');
  const coursePurchase = kind === 'course';
  const selected = coursePurchase ? entity?.id ?? '' : selectedOption; const [quantity,setQuantity]=useState('1'); const [coupon,setCoupon]=useState(''); const [address,setAddress]=useState('');
  const quoteKey = JSON.stringify([user?.uid ?? user?.wcaId, kind, selected, quantity, coupon.trim(), address]);
  const [quoted, setQuote] = useState<{ key: string; value: Quote } | null>(null);
  const quote = quoted?.key === quoteKey ? quoted.value : null;const [quoting,setQuoting]=useState(false);const [error,setError]=useState('');
  const methods = usePlatformPaymentMethods(quote?.paymentChannels, false, coursePurchase);
  const pending = quote?.pendingOrder;
  const needsPayment = coursePurchase && !!quote && quote.totalAmountMinor > 0;
  const canPay = !needsPayment || (!!methods.provider && !methods.externalBrowser);
  const [courseState, setCourseState] = useState<'purchased' | 'review' | 'pending' | null>(null);
  const request=useRef<AbortController|null>(null);
  const localRequest = useRef<OrderAttempt | null>(null);
  const orderRequest = sharedRequest ?? localRequest;
  useEffect(()=>{if (!coursePurchase) setSelected(String(options[0]?.id??''));},[coursePurchase,options]);
  useEffect(()=>{if(!addresses.some(item=>item.id===address))setAddress(addresses.find(item=>item.data?.isDefault)?.id??addresses[0]?.id??'');},[addresses,address]);
  useEffect(()=>{request.current?.abort();setQuote(null);setError('');setQuoting(false);return()=>request.current?.abort();},[quoteKey]);
  const option=options.find(item=>String(item.id)===selected);
  const physical=kind==='product_variant'&&data.productType==='physical';
  const stock=kind==='event_ticket'?Number(option?.available):Number(option?.availableQuantity);
  const unavailable=!option || (kind==='event_ticket'?ticketAvailability(option,now)!=='available':option.status!=='active'||stock<1);
  const validQuantity=Number.isInteger(Number(quantity))&&Number(quantity)>=1&&Number(quantity)<=Math.min(99,stock||99);
  const canQuote=!unavailable&&validQuantity&&(!physical||!!address)&&!!user;
  const preview = useCallback(async () => {
    if(!canQuote)return;
    setCourseState(null);
    request.current?.abort();const controller=new AbortController();request.current=controller;setQuoting(true);setError('');setQuote(null);
    const key=kind==='product_variant'?'productVariantId':kind==='event_ticket'?'eventTicketTypeId':'courseId';
    try {
      const next=await quotePlatformOrder([{[key]:selected,quantity:Number(quantity)}],coupon,controller.signal);
      if (coursePurchase && (!Number.isSafeInteger(next.totalAmountMinor) || next.totalAmountMinor < 0 || !/^[A-Z]{3}$/.test(next.currency))) {
        throw new Error('Invalid course price');
      }
      if (!controller.signal.aborted) setQuote({ key: quoteKey, value: next });
    } catch (reason) {
      if (controller.signal.aborted) return;
      const message = reason instanceof Error ? reason.message : '';
      if (coursePurchase && message === 'Course payment requires review') {
        setCourseState('review');
      } else if (coursePurchase && message === 'A pending order already exists for this course') {
        setCourseState('pending');
      } else if (coursePurchase && message === 'Course already purchased') {
        setCourseState('purchased');
      } else if (coursePurchase && /coupon/i.test(message)) {
        setError(/minimum/i.test(message) ? t('课程金额未达到优惠码的使用门槛。', 'This course costs less than the coupon minimum.')
          : /member/i.test(message) ? t('此优惠码仅限有效会员使用。', 'Only active members can use this code.')
            : /limit/i.test(message) ? t('此优惠码的使用次数已达上限。', 'This coupon has reached its usage limit.')
              : /invalid|inactive/i.test(message) ? t('优惠码无效或已失效，请核对后重试。', 'This code is invalid or inactive. Check the code and try again.')
                : t('此优惠码不适用于这门课程。', 'This code does not apply to this course.'));
      } else {
        setError(!coursePurchase && message || t('报价未完成，请重试。', 'Could not calculate the price. Try again.'));
      }
    }
    finally{if(!controller.signal.aborted)setQuoting(false);}
  }, [canQuote, coursePurchase, kind, selected, quantity, coupon, quoteKey, t]);
  useEffect(() => {
    if (!coursePurchase || !canQuote) return;
    const delay = coupon.trim() ? 400 : 0;
    const timer = setTimeout(() => void preview(), delay);
    return () => clearTimeout(timer);
  }, [coursePurchase, canQuote, coupon, preview]);
  useEffect(() => {
    if (!coursePurchase) return;
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted && !orderRequest.current?.active) void preview();
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, [coursePurchase, orderRequest, preview]);
  async function purchase(event: FormEvent) {
    event.preventDefault();
    if (!quote || !canQuote || !canPay || pending || courseState || busy || orderRequest.current?.active) return;
    const orderKey = coursePurchase ? JSON.stringify([quoteKey, quote.currency, quote.totalAmountMinor]) : quoteKey;
    if (orderRequest.current?.quoteKey !== orderKey || orderRequest.current.confirmed) {
      orderRequest.current = { quoteKey: orderKey, key: crypto.randomUUID(), active: false };
    }
    const attempt = orderRequest.current;
    attempt.active = true;
    try {
      const response = await runAction('create-order', undefined, {
        sellableType: kind, sellableId: selected, quantity: Number(quantity), requestKey: attempt.key,
        ...(coursePurchase ? { expectedTotalAmountMinor: quote.totalAmountMinor, expectedCurrency: quote.currency } : {}),
        ...(needsPayment ? { provider: methods.provider, clientType: methods.environment?.mobile ? 'wap' : 'pc' } : {}),
        ...(coupon.trim() ? { couponCode: coupon.trim() } : {}),
        ...(physical ? { shippingAddressId: address } : {}),
      });
      if (coursePurchase && response?.status === 'requote') await preview();
    } finally {
      attempt.active = false;
      if (attempt.confirmed && orderRequest.current === attempt) orderRequest.current = null;
    }
  }
  if (courseState === 'review' || courseState === 'pending') return <div className="platform-payment-help">
    <p role="status">{courseState === 'review'
      ? t('这门课程有一笔付款正在核对，请勿重复支付。', 'A payment for this course is under review. Do not pay again.')
      : t('这门课程已在待付款订单中，请从原订单继续。', 'This course is in an unpaid order. Continue from your orders.')}</p>
    <AppLink href="/platform/orders" prefetch={false}>{t('查看我的订单', 'View my orders')}</AppLink>
    <AppLink href="/contact" prefetch={false}>{t('联系我们', 'Contact us')}</AppLink>
  </div>;
  if (courseState === 'purchased') return <AppLink href="/platform/account/courses" prefetch={false} className="platform-button platform-button-primary">
    {t('已购买，查看我的课程', 'View my purchased courses')}
  </AppLink>;
  if (coursePurchase && pending) return <div className="platform-existing-order">
    <p role="status">{t('这门课程已有待付款订单。需要更换优惠码时，请先取消原订单。', 'You have an unpaid order for this course. Cancel it first to change the coupon.')}</p>
    <AppLink className="platform-button platform-button-primary" href={`/platform/orders/${encodeURIComponent(pending.id)}`} replace prefetch={false}>
      {methods.provider && !methods.externalBrowser ? t('继续付款', 'Continue to payment') : t('查看待付款订单', 'View unpaid order')} {commerceMoney(pending.totalAmountMinor, pending.currency)}
    </AppLink>
  </div>;
  return <form className="platform-domain-form" onSubmit={purchase}>{!coursePurchase && <h2>{t('确认购买','Review purchase')}</h2>}
    <div className="platform-form-grid">{!coursePurchase && <><label><span>{t('选择规格或票种','Choose an option')}</span><select className="platform-field-control" value={selected} onChange={event=>setSelected(event.target.value)}>{options.map(item=><option key={String(item.id)} value={String(item.id)}>{platformDisplayText(commerceText(item, 'title', t))} {commerceMoney(item.amountMinor, item.currency)}</option>)}</select></label>
      <label><span>{t('数量','Quantity')}</span><input className="platform-field-control" type="number" min={1} max={Math.min(99,stock||99)} step={1} value={quantity} onChange={event=>setQuantity(event.target.value)} required /></label></>}
      <label><span>{t('优惠码（可选）','Coupon code (optional)')}</span><div className="platform-write-actions platform-coupon-field"><input autoComplete="off" className="platform-field-control" value={coupon} maxLength={64}
        disabled={coursePurchase && !!busy}
        onKeyDown={event => {
          if (coursePurchase && event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault();
        }}
        onChange={event=>setCoupon(event.target.value)} />{coupon && !(coursePurchase && busy)?<ClearButton onClick={()=>setCoupon('')} />:null}</div></label>
      {physical?<label><span>{t('收货地址','Shipping address')}</span><select className="platform-field-control" value={address} onChange={event=>setAddress(event.target.value)} required>{addresses.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>:null}
    </div>
    {unavailable?<p role="status">{t('此规格或票种当前不可购买，请选择其他选项。','This option is currently unavailable. Choose another option.')}</p>:null}
    {physical&&!address?<p>{t('请先保存收货地址。','Save a shipping address first.')}</p>:null}
    {!user ? <AppLink className="platform-button" href="/platform/login">{t('登录后确认价格','Sign in to confirm your price')}</AppLink>
      : coursePurchase ? (quoting ? <p role="status">{t('正在计算价格…', 'Calculating price…')}</p>
        : error ? <button type="button" className="platform-button" disabled={!canQuote || !!busy} onClick={() => void preview()}>{t('重新计算价格', 'Retry price calculation')}</button> : null)
        : <button type="button" className="platform-button" disabled={!canQuote || quoting || !!busy} onClick={() => void preview()}>{quoting ? t('计算中…','Calculating…') : t('应用优惠并确认金额','Apply coupon and confirm total')}</button>}
    {error?<p role="alert">{error}</p>:null}
    {coursePurchase && quote ? <div className="platform-quote" aria-live="polite">
      {quote.discountAmountMinor > 0 && <div><span>{t('课程金额', 'Course price')}</span><span>{commerceMoney(quote.subtotalAmountMinor, quote.currency)}</span></div>}
      {quote.discountAmountMinor > 0 && <div><span>{t('优惠', 'Discount')}</span><span>−{commerceMoney(quote.discountAmountMinor, quote.currency)}</span></div>}
      {quote.member && Number(data.baseAmountMinor) > quote.subtotalAmountMinor && <span>{t('已享会员价', 'Member price applied')}</span>}
      <div className="platform-checkout-total"><span>{t('应付金额', 'Total due')}</span><strong>{commerceMoney(quote.totalAmountMinor, quote.currency)}</strong></div>
    </div> : quote?<div className="platform-quote" aria-live="polite"><span>{t('商品金额','Subtotal')}: {commerceMoney(quote.subtotalAmountMinor,quote.currency)}</span><span>{t('优惠','Discount')}: {commerceMoney(quote.discountAmountMinor,quote.currency)}</span><strong>{t('应付','Total')}: {commerceMoney(quote.totalAmountMinor,quote.currency)}</strong>{quote.member?<span>{t('已按当前会员权益计价。','Your current membership pricing has been applied.')}</span>:null}<span>{t('下单时再次核对价格与库存。','Price and availability are checked again when you place the order.')}</span></div>:null}
    {needsPayment && (canPay ? <PlatformPaymentMethods methods={methods} disabled={!!busy} />
      : <PlatformPaymentHelp methods={methods} href={platformCourseCheckoutHref(selected)} retry={() => void preview()} />)}
    {canPay && <div className="platform-write-actions platform-form-actions">
      <button type="submit" className="platform-button platform-button-primary" disabled={!quote||!canQuote||!!busy}>{busy?t('处理中…','Working…'):!coursePurchase ? t('创建订单','Place order')
        : quote?.totalAmountMinor === 0 ? t('免费开通课程', 'Unlock for free')
        : methods.provider === 'wechat' && !methods.environment?.mobile ? t('微信扫码支付', 'Pay with WeChat QR')
        : t('确认并支付', 'Confirm and pay')}</button>
    </div>}
  </form>;
}
