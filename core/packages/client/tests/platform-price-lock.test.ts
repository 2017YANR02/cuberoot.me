// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PlatformPurchaseForm } from '@/components/platform/PlatformPurchaseForm';
import { ShopCart } from '@/components/shop/ShopCart';
import { executePlatformAction } from '@/lib/platform-gateway';
import { OrderQuoteConflict } from '@/lib/platform-checkout';
import { PLATFORM_ROUTES } from '@/lib/platform-routes';

const mocks = vi.hoisted(() => ({ request: vi.fn(), push: vi.fn() }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh', tr: ({ zh }: { zh: string }) => zh }));
vi.mock('@/lib/auth-store', async original => ({ ...await original<object>(), useAuthUser: () => ({ uid: 1 }) }));
vi.mock('@/lib/session-fetch', async original => ({ ...await original<object>(), sessionFetch: mocks.request }));
vi.mock('@/components/PageBackLink', () => ({ default: () => null }));
vi.mock('@/hooks/useEntryRouter', () => ({ useEntryRouter: () => ({ push: mocks.push }) }));
vi.mock('@/lib/platform-gateway', async original => ({
  ...await original<object>(),
  loadPlatformResource: async () => ({ items: [{ id: 'p', title: 'Sample', status: 'active', data: { variants: [option] } }] }),
}));

const option = { id: 'opt', titleZh: '样品', amountMinor: 900, currency: 'CNY', available: 2, availableQuantity: 2, status: 'active' };
const quote = (amount: number) => Response.json({ currency: 'CNY', subtotalAmountMinor: 900, discountAmountMinor: 900 - amount, totalAmountMinor: amount });
const changed = () => Response.json({ error: { message: 'Order total changed' } }, { status: 409 });
const payload = (i: number) => JSON.parse(mocks.request.mock.calls[i][1].body);
const key = (i: number) => mocks.request.mock.calls[i][1].headers['Idempotency-Key'];
let host: HTMLDivElement;
let root: Root;
const click = async (selector: string) => act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  mocks.request.mockReset();
  mocks.push.mockReset();
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

it('locks the cart total, refreshes after a 409, and waits for a second click before ordering again', async () => {
  localStorage.setItem('cuberoot.shop.cart.v1', JSON.stringify([{ productId: 'p', variantId: 'opt', quantity: 1 }]));
  mocks.request.mockResolvedValueOnce(quote(500)).mockResolvedValueOnce(changed()).mockResolvedValueOnce(quote(750))
    .mockResolvedValueOnce(Response.json({ id: 'confirmed' }));
  await act(async () => root.render(createElement(ShopCart, { checkout: true })));
  await click('.shop-checkout-form button');
  await click('.shop-checkout-submit');
  expect(mocks.request).toHaveBeenCalledTimes(3);
  expect(payload(1)).toEqual({ items: [{ productVariantId: 'opt', quantity: 1 }], expectedCurrency: 'CNY', expectedTotalAmountMinor: 500 });
  expect(host.querySelector('[role=alert]')?.textContent).toContain('价格已变动');
  expect(host.querySelector('.shop-quote-total')?.textContent).toContain('7.50');
  expect(mocks.push).not.toHaveBeenCalled();
  await click('.shop-checkout-submit');
  expect(payload(3).expectedTotalAmountMinor).toBe(750);
  expect(key(3)).not.toBe(key(1));
  expect(mocks.push).toHaveBeenCalledWith('/zh/platform/orders/confirmed');
});

it.each(['product_variant', 'event_ticket'] as const)('forwards the confirmed %s quote through the gateway, including zero', async kind => {
  const route = PLATFORM_ROUTES.find(item => item.id === (kind === 'event_ticket' ? 'event-detail' : 'product-detail'))!;
  mocks.request.mockResolvedValueOnce(quote(0)).mockResolvedValueOnce(changed()).mockResolvedValueOnce(quote(700))
    .mockResolvedValueOnce(Response.json({ id: 'confirmed' }));
  await act(async () => root.render(createElement(PlatformPurchaseForm, {
    kind, busy: null, entity: { id: 'item', title: 'Sample', data: { variants: [option], tickets: [option] } },
    runAction: async (action, resourceId, payload) => {
      try { return await executePlatformAction(route, { action, resourceId, payload }); }
      catch (reason) {
        if (!(reason instanceof OrderQuoteConflict)) throw reason;
        return { status: 'requote' };
      }
    },
  })));
  await click('form button[type=button]');
  await click('form button[type=submit]');
  expect(mocks.request).toHaveBeenCalledTimes(3);
  expect(payload(1)).toEqual({ items: [{ [kind === 'event_ticket' ? 'eventTicketTypeId' : 'productVariantId']: 'opt', quantity: 1 }], expectedCurrency: 'CNY', expectedTotalAmountMinor: 0 });
  expect(host.querySelector('.platform-quote')?.textContent).toContain('7.00');
  await click('form button[type=submit]');
  expect(payload(3).expectedTotalAmountMinor).toBe(700);
  expect(key(3)).not.toBe(key(1));
});

it.each([
  [409, 'Insufficient inventory', '库存或剩余名额不足'],
  [409, 'Event ticket is sold out', '库存或剩余名额不足'],
  [400, 'Coupon is invalid or inactive', '优惠码已不可用'],
] as const)('discards the obsolete cart quote when repricing fails with %s %s', async (status, message, hint) => {
  localStorage.setItem('cuberoot.shop.cart.v1', JSON.stringify([{ productId: 'p', variantId: 'opt', quantity: 1 }]));
  const failure = () => Response.json({ error: message }, { status });
  mocks.request.mockResolvedValueOnce(quote(500)).mockResolvedValueOnce(failure()).mockResolvedValueOnce(failure());
  await act(async () => root.render(createElement(ShopCart, { checkout: true })));
  await click('.shop-checkout-form button');
  await click('.shop-checkout-submit');
  expect(mocks.request).toHaveBeenCalledTimes(3);
  expect(host.querySelector('[role=alert]')?.textContent).toContain(hint);
  expect(host.querySelector('.shop-quote-total')).toBeNull();
  expect(host.querySelector<HTMLButtonElement>('.shop-checkout-submit')!.disabled).toBe(true);
  expect(mocks.push).not.toHaveBeenCalled();
});
