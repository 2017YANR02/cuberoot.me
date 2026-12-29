import { beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ platform: 'android', get: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { getPlatform: () => mocks.platform }, registerPlugin: () => ({ get: mocks.get }) }));
import { getAppIcpFilingNumber, initializeDistribution, usesAppGalleryUpdates, usesDirectPayments, usesGooglePayments } from '../src/distribution';
beforeEach(() => { mocks.platform = 'android'; mocks.get.mockReset(); });
it('reads the APP filing number after native channel discovery and clears it on fallback', async () => {
  const number = '沪ICP备2025130431号-2A';
  for (const channel of ['direct', 'play', 'huawei', 'invalid']) {
    mocks.get.mockResolvedValue({ channel });
    await initializeDistribution();
    expect(getAppIcpFilingNumber()).toBe(channel === 'direct' || channel === 'huawei' ? number : undefined);
  }
  mocks.platform = 'ios';
  expect(getAppIcpFilingNumber()).toBe(number);
  mocks.platform = 'web';
  expect(getAppIcpFilingNumber()).toBeUndefined();
});
it('keeps direct and Play payment channels separate', async () => {
  mocks.get.mockResolvedValue({ channel: 'direct' }); await initializeDistribution();
  expect(usesDirectPayments()).toBe(true); expect(usesGooglePayments()).toBe(false);
  mocks.get.mockResolvedValue({ channel: 'play' }); await initializeDistribution();
  expect(usesDirectPayments()).toBe(false); expect(usesGooglePayments()).toBe(true);
});
it('fails closed on unknown configuration or bridge failure', async () => {
  mocks.get.mockResolvedValue({ channel: 'invalid' }); await initializeDistribution();
  expect(usesDirectPayments()).toBe(false);
  mocks.get.mockRejectedValue(new Error('missing')); await initializeDistribution();
  expect(usesDirectPayments()).toBe(false);
});
it('never enables Android payments on iOS or web', async () => {
  for (const platform of ['ios', 'web']) {
    mocks.platform = platform; await initializeDistribution();
    expect(usesDirectPayments()).toBe(false); expect(usesGooglePayments()).toBe(false);
  }
});
it('leaves Huawei APK upgrades to AppGallery and keeps domestic checkout', async () => {
  mocks.get.mockResolvedValue({ channel: 'huawei' }); await initializeDistribution();
  expect(usesAppGalleryUpdates()).toBe(true);
  expect(usesDirectPayments()).toBe(true);
  expect(usesGooglePayments()).toBe(false);
  mocks.get.mockResolvedValue({ channel: 'direct' }); await initializeDistribution();
  expect(usesAppGalleryUpdates()).toBe(false);
});
