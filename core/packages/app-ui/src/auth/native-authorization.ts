import type { MobileAuthProvider } from '@cuberoot/shared/auth/web-session';
import type { InstalledNativeAuth } from '../platform';
import { exchangeGoogleIdTokenForAssertion, type installedAuthProviders } from './credential-api';

async function generateHashedNonce(): Promise<string> {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const raw = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  if (crypto.subtle?.digest) {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return raw;
}

export function isNativeUnavailable(cause: unknown): boolean {
  if (!cause || typeof cause !== 'object') return false;
  const code = 'code' in cause ? String((cause as { code?: unknown }).code) : '';
  const message = cause instanceof Error ? cause.message : '';
  return code === 'UNAVAILABLE' || code === 'UNIMPLEMENTED' || message === 'UNAVAILABLE';
}

export const PROVIDER_NAMES = {
  apple: ['Apple', 'Apple'],
  wca: ['WCA', 'WCA'],
  google: ['Google', 'Google'],
  wechat: ['微信', 'WeChat'],
  qq: ['QQ', 'QQ'],
  alipay: ['支付宝', 'Alipay'],
  douyin: ['抖音', 'Douyin'],
} satisfies Record<MobileAuthProvider, [string, string]>;

type NativeProof =
  | { path: '/apple/native'; body: { code: string; identityToken: string; nonce: string } }
  | { path: '/google'; body: { assertion: string } }
  | { path: '/native-social/wechat' | '/native-social/douyin'; body: { code: string; platform: string } };

// A native sheet only proves an identity. Login and linking deliberately use separate endpoints.
export function nativeAuthorization(provider: MobileAuthProvider, nativeAuth: InstalledNativeAuth | undefined,
  providers: Awaited<ReturnType<typeof installedAuthProviders>>): ((signal: AbortSignal) => Promise<NativeProof | null>) | null {
  const platform = nativeAuth?.socialPlatform;
  const appId = platform && providers.nativeSocial?.[platform]?.[provider];
  if ((provider === 'wechat' || provider === 'douyin') && nativeAuth?.signInWithSocial && platform
    && typeof appId === 'string' && /^[a-zA-Z0-9_-]{6,128}$/.test(appId)) {
    return async signal => {
      const state = (await generateHashedNonce()).slice(0, 32);
      signal.throwIfAborted();
      const result = await nativeAuth.signInWithSocial!({ provider, appId, state });
      if ('cancelled' in result) return null;
      if (!result.code || result.state !== state) throw new Error('invalid authorization state');
      return { path: `/native-social/${provider}`, body: { code: result.code, platform } };
    };
  }
  if (provider === 'apple' && nativeAuth?.signInWithApple) {
    return async signal => {
      const nonce = await generateHashedNonce();
      signal.throwIfAborted();
      const credential = await nativeAuth.signInWithApple!(nonce);
      if ('cancelled' in credential) return null;
      return { path: '/apple/native', body: { code: credential.authorizationCode, identityToken: credential.identityToken, nonce } };
    };
  }
  if (provider === 'google' && nativeAuth?.signInWithGoogle && providers.googleClientId && providers.googleRelayUrl) {
    const serverClientId = providers.googleClientId;
    const relayUrl = providers.googleRelayUrl;
    return async signal => {
      const nonce = await generateHashedNonce();
      signal.throwIfAborted();
      const credential = await nativeAuth.signInWithGoogle!({ serverClientId, nonce });
      if ('cancelled' in credential) return null;
      const assertion = await exchangeGoogleIdTokenForAssertion(relayUrl, credential.idToken, nonce, signal);
      return { path: '/google', body: { assertion } };
    };
  }
  return null;
}
