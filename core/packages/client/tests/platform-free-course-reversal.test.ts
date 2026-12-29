// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { PlatformAdminOrderActions } from '@/components/platform/PlatformOrderActions';
import { PLATFORM_ROUTES } from '@/lib/platform-routes';

vi.mock('@/i18n/tr', () => ({ useLang: () => 'zh', tr: ({ zh }: { zh: string }) => zh }));

it('only offers reversal for fulfilled zero-total courses and requires a reason, without payment evidence', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const runAction = vi.fn();
  const definition = PLATFORM_ROUTES.find(route => route.id === 'admin-order')!;
  const render = (status: string, types: string[]) => act(async () => {
    root.render(createElement(PlatformAdminOrderActions, {
      params: { id: 'order1' }, definition, runAction, busy: null,
      entity: { id: 'order1', title: 'Course', data: { status, totalAmountMinor: '0',
        items: types.map(fulfillmentType => ({ fulfillmentType, quantity: 1 })) } },
    }));
  });
  try {
    await render('fulfilled', ['course_entitlement', 'event_registration']);
    expect(host.querySelector('form')).toBeNull();
    await render('fulfilled', ['course_entitlement']);
    expect(host.textContent).toContain('撤销零元课程订单');
    const input = host.querySelector('input')!;
    expect(input.required).toBe(true);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '重复发放');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => host.querySelector<HTMLButtonElement>('button[type=submit]')!.click());
    expect(runAction).toHaveBeenCalledWith('admin-refund', 'order1', { reverseFreeCourse: true, reasonCode: '重复发放' });
    await render('refunded', ['course_entitlement']);
    expect(host.querySelector('form')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
