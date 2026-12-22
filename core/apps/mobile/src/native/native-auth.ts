import { Capacitor, registerPlugin } from '@capacitor/core';
import type { InstalledNativeAuth } from '@cuberoot/app-ui';

interface NativeAuthBridge {
  signInWithApple(options: { nonce: string }): Promise<{ identityToken: string; authorizationCode: string } | { cancelled: true }>;
  signInWithGoogle(options: { serverClientId: string; nonce: string }): Promise<{ idToken: string } | { cancelled: true }>;
}

const nativeAuthPlugin = Capacitor.isPluginAvailable('NativeAuth')
  ? registerPlugin<NativeAuthBridge>('NativeAuth')
  : null;

export function createMobileNativeAuth(): InstalledNativeAuth | undefined {
  if (!nativeAuthPlugin) return undefined;
  const platform = Capacitor.getPlatform();
  if (platform === 'ios') {
    return {
      signInWithApple: (nonce) => nativeAuthPlugin.signInWithApple({ nonce }),
    };
  }
  if (platform === 'android') {
    return {
      signInWithGoogle: (options) => nativeAuthPlugin.signInWithGoogle(options),
    };
  }
  return undefined;
}
