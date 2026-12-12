// @vitest-environment jsdom
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { PLATFORM_ROUTES } from '@/lib/platform-routes';
import { PlatformDomainContent } from '@/components/platform/PlatformDomainContent';

vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
vi.mock('@/components/AppLink', () => ({ default: ({ href, children }: { href: string; children: ReactNode }) => createElement('a', { href }, children) }));

function orderSummary(status: string, states: string[]) {
  const items = states.map((registrationStatus, index) => ({
    id: String(index), sellableType: 'event_ticket', registrationStatus,
    snapshot: { eventId: 'winter', competition: {
      project: index ? '222' : '333', device: 'ordinary',
      baseFeeMinor: index ? 0 : 8000, projectFeeMinor: index ? 1050 : 0,
    } },
  }));
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(createElement(PlatformDomainContent, {
    definition: PLATFORM_ROUTES.find(route => route.id === 'order-detail')!,
    params: { id: 'order' },
    entity: { id: 'order', title: 'Order', data: { items, status } },
  }));
  return host;
}

it('shows one competition link and payment reminder alongside all event fees', () => {
  const host = orderSummary('pending_payment', ['reserved', 'reserved']);
  expect(host.querySelectorAll('a[href="/competitions/winter"]')).toHaveLength(1);
  expect(host.querySelectorAll('[role="status"]')).toHaveLength(1);
  expect(host.textContent).toContain('付款以确认报名');
  expect(host.textContent).toContain('基础报名费 ¥80');
  expect(host.textContent).toContain('分项费 ¥10.50');
});

it('distinguishes a partial withdrawal from a fully withdrawn fulfilled order', () => {
  const partial = orderSummary('fulfilled', ['cancelled', 'confirmed']);
  expect(partial.textContent).toContain('该组已取消');
  expect(partial.textContent).toContain('其余项目报名已确认');
  const withdrawn = orderSummary('fulfilled', ['cancelled', 'cancelled']);
  expect(withdrawn.textContent).toContain('本单报名已取消');
  expect(withdrawn.textContent).not.toContain('报名已确认');
});
