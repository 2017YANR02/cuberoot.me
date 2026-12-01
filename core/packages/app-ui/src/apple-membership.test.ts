import { afterEach, expect, it, vi } from 'vitest';
import { APPLE_MEMBERSHIP_PRODUCT_IDS } from '@cuberoot/shared/apple-membership';
import type { WebSession } from '@cuberoot/shared/auth/web-session';
import { createAppleMembershipHandler } from './apple-membership';

afterEach(() => vi.unstubAllGlobals());

it('does not open StoreKit when the account changes while its purchase token is loading', async () => {
  const session: WebSession = {
    token: 'synthetic', user: { uid: 1, name: 'Test', wcaId: null, avatar: '', avatarPreset: null, avatarSource: 'auto', isAdmin: false },
  };
  const native = { products: vi.fn(), purchase: vi.fn(), transactions: vi.fn(), restore: vi.fn(), finish: vi.fn(), manage: vi.fn() };
  const restoreSession = vi.fn().mockResolvedValueOnce(session).mockResolvedValueOnce(null);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ appAccountToken: 'test-account-token' })));
  const handle = createAppleMembershipHandler({ apiBase: 'https://example.test/apple', native, restoreSession, sandboxOnly: true });
  await expect(handle({
    action: 'purchase', surface: 'account', expectedUid: 1, productId: APPLE_MEMBERSHIP_PRODUCT_IDS[0],
    type: 'cuberoot:mobile:apple-membership', requestId: 'test-request',
  }, session)).rejects.toThrow('Account changed');
  expect(native.purchase).not.toHaveBeenCalled();
});
