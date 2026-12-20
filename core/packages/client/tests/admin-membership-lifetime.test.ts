// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  adminGrant: vi.fn().mockResolvedValue({ membership: { wcaId: '2023GENG02', lifetime: true, active: true } }),
  fetchAdminUser: vi.fn().mockResolvedValue({
    uid: 214,
    wcaId: '2023GENG02',
    name: 'Xuanyi Geng (耿暄一)',
    avatar: '',
    country: 'CN',
  }),
}));

vi.mock('@/i18n/tr', () => ({
  tr: (copy: { zh: string; en: string }) => copy.zh,
}));
vi.mock('@/components/WcaPersonPicker', () => ({ WcaPersonPicker: () => null }));
vi.mock('@/components/InfoTooltip/InfoTooltip', () => ({ InfoTooltip: () => null }));
vi.mock('@/components/MoreToggle', () => ({ default: ({ children }: { children?: React.ReactNode }) => createElement('summary', null, children) }));
vi.mock('@/components/BoolToggle', () => ({ default: () => null }));
vi.mock('@/components/AppLink', () => ({ default: ({ children, href }: { children?: React.ReactNode; href: string }) => createElement('a', { href }, children) }));
vi.mock('@/components/LiquidGlassChips', () => ({
  default: ({ items, onChange }: { items: Array<{ value: string; label: string }>; onChange: (v: string) => void }) =>
    createElement('div', null, items.map(item => createElement('button', { key: item.value, type: 'button', onClick: () => onChange(item.value) }, item.label))),
}));
vi.mock('@/lib/account-api', () => ({ fetchAdminUser: mocks.fetchAdminUser }));
vi.mock('@/lib/wca-api', () => ({ fetchPersonCard: vi.fn().mockResolvedValue(null) }));
vi.mock('@/lib/membership-api', async (original) => ({
  ...await original<typeof import('@/lib/membership-api')>(),
  adminGrant: mocks.adminGrant,
  adminRenewalReadiness: vi.fn().mockResolvedValue({
    scope: 'server_configuration_only',
    readyForProduction: false,
    managementConfigured: false,
    syncEnabled: false,
    checks: [],
  }),
  adminUpdatePlan: vi.fn(),
}));
vi.mock('@/lib/store-membership-bridge', () => ({
  requestStoreMembership: vi.fn(),
  useStoreMembershipAvailable: () => true,
}));
vi.mock('@/lib/auth-store', () => ({
  useAuthUser: () => ({ uid: 214, wcaId: '2023GENG02', name: 'Xuanyi Geng (耿暄一)' }),
  authActions: { login: vi.fn() },
  getAuthUser: () => ({ uid: 214 }),
}));
vi.mock('@/lib/installed-shell-navigation', () => ({
  useInstalledAccountDetailNavigation: () => false,
}));

import MembershipAdminPanel from '@/app/[lang]/admin/users/MembershipAdminPanel';
import AppleMembership from '@/app/[lang]/membership/AppleMembership';
import type { Membership, MembershipPlan } from '@/lib/membership-api';

afterEach(() => {
  vi.useRealTimers();
  mocks.adminGrant.mockClear();
  mocks.fetchAdminUser.mockClear();
});

describe('lifetime personal membership admin & store UI', () => {
  it('offers hidden lifetime free plan in admin grant selector, hides it from price editor, and grants by CubeRoot ID', async () => {
    vi.useFakeTimers();
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const plans: MembershipPlan[] = [
      { slug: 'monthly', nameZh: 'Pro 月付', nameEn: 'Pro Monthly', period: 'month', periodCount: 1, priceCents: 3999, currency: 'CNY', perks: [], active: true, sort: 10 },
      { slug: 'lifetime', nameZh: 'Pro 个人永久免费', nameEn: 'Pro Personal Lifetime (Free)', period: 'lifetime', periodCount: 1, priceCents: 0, currency: 'CNY', perks: [], active: false, sort: 30 },
    ];
    const host = document.createElement('div');
    const root = createRoot(host);
    const onGranted = vi.fn();
    try {
      await act(async () => {
        root.render(createElement(MembershipAdminPanel, {
          plans,
          isZh: true,
          onPlanUpdated: vi.fn(),
          onGranted,
          onViewRenewal: vi.fn(),
        }));
      });

      const options = [...host.querySelectorAll('select.mem-admin-plansel option')].map(el => el.getAttribute('value'));
      expect(options).toEqual(['monthly', 'lifetime']);

      const priceNames = [...host.querySelectorAll('.mem-admin-planname')].map(el => el.textContent);
      expect(priceNames).toEqual(['Pro 月付']);

      const uidModeButton = [...host.querySelectorAll('button')].find(button => button.textContent === 'CubeRoot ID');
      expect(uidModeButton).toBeTruthy();
      await act(async () => { uidModeButton!.click(); });

      const select = host.querySelector('select.mem-admin-plansel') as HTMLSelectElement;
      const uidInput = host.querySelector('input.mem-admin-uid-input') as HTMLInputElement;
      await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        setter.call(uidInput, '214');
        uidInput.dispatchEvent(new Event('input', { bubbles: true }));
        const selectSetter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!;
        selectSetter.call(select, 'lifetime');
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300);
      });

      expect(mocks.fetchAdminUser).toHaveBeenCalledWith(214);
      expect(host.textContent).toContain('CubeRoot ID 214');
      expect(host.textContent).toContain('2023GENG02');

      const grantBtn = host.querySelector('button.mem-admin-grant-btn') as HTMLButtonElement;
      expect(grantBtn.disabled).toBe(false);
      await act(async () => { grantBtn.click(); });

      expect(mocks.adminGrant).toHaveBeenCalledWith({ userId: 214, plan: 'lifetime' });
      expect(onGranted).toHaveBeenCalledTimes(1);
    } finally {
      await act(async () => root.unmount());
    }
  });

  it('shows complimentary lifetime status instead of store purchase options in AppleMembership', async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const lifetimeMembership: Membership = {
      wcaId: '2023GENG02',
      vipId: 'VIP000007',
      name: 'Xuanyi Geng (耿暄一)',
      planSlug: 'lifetime',
      startedAt: '2026-12-18T00:00:00Z',
      expiresAt: null,
      lifetime: true,
      active: true,
      source: 'manual',
    };
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
      await act(async () => {
        root.render(createElement(AppleMembership, { store: 'apple', membership: lifetimeMembership }));
      });
      expect(host.textContent).toContain('VIP7');
      expect(host.textContent).toContain('永久免费');
      expect(host.textContent).not.toContain('订阅 Pro');
    } finally {
      await act(async () => root.unmount());
    }
  });
});
