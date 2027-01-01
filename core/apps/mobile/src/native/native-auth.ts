import { usesAppGalleryUpdates } from '../distribution';
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { InstalledNativeAuth } from '@cuberoot/app-ui';

interface NativeAuthBridge {
  syncCodeInput: NonNullable<InstalledNativeAuth['syncCodeInput']>;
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
  if (platform !== 'ios' && platform !== 'android') return undefined;
  return {
    // The host is created before initializeDistribution resolves. Keep the getter
    // on the returned object so a spread cannot snapshot the default channel.
    get socialPlatform() {
      if (platform === 'ios') return 'ios' as const;
      return usesAppGalleryUpdates() ? 'huawei' as const : 'android' as const;
    },
    signInWithSocial: options => nativeAuthPlugin.signInWithSocial(options),
    signInWithGoogle: options => nativeAuthPlugin.signInWithGoogle(options),
    ...(platform === 'android' ? {
      syncCodeInput: options => nativeAuthPlugin.syncCodeInput(options),
    } : {
      signInWithApple: (nonce: string) => nativeAuthPlugin.signInWithApple({ nonce }),
    }),
  };
}
