import { usesAppGalleryUpdates } from '../distribution';
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { InstalledNativeAuth } from '@cuberoot/app-ui';

interface NativeAuthBridge {
  openAuthSession(options: { url: string }): Promise<{ url: string } | { cancelled: true }>;
  signInWithSocial: NonNullable<InstalledNativeAuth['signInWithSocial']>;
  signInWithApple(options: { nonce: string }): Promise<{ identityToken: string; authorizationCode: string } | { cancelled: true }>;
  signInWithGoogle(options: { serverClientId: string; nonce: string }): Promise<{ idToken: string } | { cancelled: true }>;
}

export const nativeAuthPlugin = Capacitor.isPluginAvailable('NativeAuth')
  ? registerPlugin<NativeAuthBridge>('NativeAuth')
  : null;

export function createMobileNativeAuth(): InstalledNativeAuth | undefined {
  if (!nativeAuthPlugin) return undefined;
  const platform = Capacitor.getPlatform();
  const social: InstalledNativeAuth = {
    get socialPlatform() {
      if (platform === 'ios') return 'ios' as const;
      return usesAppGalleryUpdates() ? 'huawei' as const : 'android' as const;
    },
    signInWithSocial: options => nativeAuthPlugin.signInWithSocial(options),
  };
  if (platform === 'ios') {
    return {
      ...social,
      signInWithGoogle: options => nativeAuthPlugin.signInWithGoogle(options),
      signInWithApple: (nonce) => nativeAuthPlugin.signInWithApple({ nonce }),
    };
  }
  if (platform === 'android') {
    return {
      ...social,
      signInWithGoogle: (options) => nativeAuthPlugin.signInWithGoogle(options),
    };
  }
  return undefined;
}
