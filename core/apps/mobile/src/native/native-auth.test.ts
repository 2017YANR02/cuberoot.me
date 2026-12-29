import { expect, it, vi } from 'vitest';
import { initializeDistribution } from '../distribution';
import { createMobileNativeAuth } from './native-auth';

const bridge = vi.hoisted(() => ({ platform: 'android', get: vi.fn() }));
vi.mock('@capacitor/core', () => ({
  Capacitor: { isPluginAvailable: () => true, getPlatform: () => bridge.platform },
  registerPlugin: () => bridge,
}));

it('resolves the social SDK channel after the Android host has been created', async () => {
  const auth = createMobileNativeAuth();
  expect(auth?.socialPlatform).toBe('android');
  expect(auth?.signInWithApple).toBeUndefined();
  for (const channel of ['huawei', 'direct', 'play']) {
    bridge.get.mockResolvedValueOnce({ channel });
    await initializeDistribution();
    expect(auth?.socialPlatform).toBe(channel === 'huawei' ? 'huawei' : 'android');
  }
});

it('preserves Apple sign-in on iOS', () => {
  bridge.platform = 'ios';
  const auth = createMobileNativeAuth();
  expect(auth?.socialPlatform).toBe('ios');
  expect(auth?.signInWithApple).toBeTypeOf('function');
});
