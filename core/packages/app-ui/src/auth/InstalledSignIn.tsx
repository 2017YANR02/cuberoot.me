import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { MobileAuthProvider, PendingIdentity, WebSession } from '@cuberoot/shared/auth/web-session';
import type { SupportedLanguage } from '../copy';
import type { InstalledAppAuth, InstalledNativeAuth, InstalledNativePlatform } from '../platform';
import {
  rememberBrowserPassword, accountChoiceCopy, accountLinkTarget, authErrorText, providerGlyphs, CredentialFormsProvider, FirstPartyLogin, RegistrationConsent,
  type CredentialFormPort,
} from './account-forms';
import {
  accountRequest, credentialSession, exchangeGoogleIdTokenForAssertion, installedAuthProviders, InstalledAccountChoiceRequired,
} from './credential-api';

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

function isNativeUnavailable(cause: unknown): boolean {
  if (!cause || typeof cause !== 'object') return false;
  const code = 'code' in cause ? String((cause as { code?: unknown }).code) : '';
  const message = cause instanceof Error ? cause.message : '';
  return code === 'UNAVAILABLE' || code === 'UNIMPLEMENTED' || message === 'UNAVAILABLE';
}

const PROVIDER_NAMES = {
  apple: ['Apple', 'Apple'],
  wca: ['WCA', 'WCA'],
  google: ['Google', 'Google'],
  wechat: ['微信', 'WeChat'],
  qq: ['QQ', 'QQ'],
  alipay: ['支付宝', 'Alipay'],
  douyin: ['抖音', 'Douyin'],
} satisfies Record<MobileAuthProvider, [string, string]>;

type AccountChoice = PendingIdentity & { stage: 'choose' | 'authenticate' | 'confirm'; expiresAt: number };
type Providers = Awaited<ReturnType<typeof installedAuthProviders>>;

export function InstalledSignIn({ auth, language, onClose, openPolicy, recovering, onRecoveryChange, nativePlatform, nativeAuth, choiceBack }: {
  recovering: boolean;
  onRecoveryChange: (open: boolean) => void;
  auth: InstalledAppAuth;
  language: SupportedLanguage;
  onClose: (newAccountUid?: number) => void;
  choiceBack?: RefObject<(() => void) | null>;
  openPolicy: (policy: 'terms' | 'privacy') => void;
  nativePlatform?: InstalledNativePlatform;
  nativeAuth?: InstalledNativeAuth;
}) {
  const t = (zh: string, en: string) => ({ zh, en })[language];
  const [providers, setProviders] = useState<Providers>({ email: true, phone: true, social: ['wca'], nativeSocial: undefined, googleClientId: null, googleRelayUrl: null });
  const [choice, setChoice] = useState<AccountChoice | null>(null);
  const choiceCopy = choice && accountChoiceCopy(choice.provider, t);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [nativeBusy, setNativeBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const candidate = useRef<WebSession | null>(null);
  const createdUid = useRef<number | undefined>(undefined);
  const active = useRef(true);
  const completion = useRef<AbortController | null>(null);
  const nativeRequest = useRef<AbortController | null>(null);
  const externalChoice = useRef(false);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      completion.current?.abort();
      nativeRequest.current?.abort();
      candidate.current = null;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void installedAuthProviders(language, controller.signal).then(setProviders).catch(() => undefined);
    return () => controller.abort();
  }, [language]);

  const choiceTicket = choice?.ticket;
  const choiceExpiresAt = choice?.expiresAt;
  useEffect(() => {
    if (!choiceTicket || !choiceExpiresAt || saving) return;
    const timer = window.setTimeout(() => {
      externalChoice.current = false;
      candidate.current = null;
      setChoice(null);
      if (recovering) onRecoveryChange(false);
      setError(({ zh: '登录验证已过期，请重新获取验证码。', en: 'Verification expired. Request a new code.' })[language]);
    }, Math.max(0, choiceExpiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [choiceTicket, choiceExpiresAt, language, saving, recovering, onRecoveryChange]);

  useEffect(() => {
    if (choice?.stage !== 'authenticate' || !auth.session || !externalChoice.current) return;
    externalChoice.current = false;
    candidate.current = auth.session;
    setChoice({ ...choice, stage: 'confirm' });
  }, [auth.session, choice]);
  useEffect(() => {
    if (auth.session && !choice && !saving && !saveFailed) onClose();
  }, [auth.session, choice, onClose, saveFailed, saving]);

  const showError = (cause: unknown) => setError(authErrorText(cause instanceof Error ? cause.message : String(cause), t));
  const verifyExisting = choice?.stage === 'authenticate';
  const existingOnly = verifyExisting ? { existingOnly: true } : {};
  const port: CredentialFormPort = {
    rememberPassword: rememberBrowserPassword,
    sendEmailCode: (email) => accountRequest('/email/send', language, { body: { email } }),
    verifyEmailCode: (email, code, options) => credentialSession('/email/verify', language, {
      email, code, ...existingOnly, ...(options.existingOnly ? { existingOnly: true } : {}),
    }, options.signal),
    sendPhoneCode: (phone) => accountRequest('/phone/send', language, { body: { phone } }),
    verifyPhoneCode: (phone, code, { signal }) => credentialSession('/phone/verify', language, { phone, code, ...existingOnly }, signal),
    sendPhonePasswordResetCode: (phone) => accountRequest('/phone/send', language, { body: { phone, purpose: 'password_reset' } }),
    verifyPhonePasswordResetCode: (phone, code, signal) =>
      credentialSession('/phone/verify', language, { phone, code, purpose: 'password_reset' }, signal),
    loginPassword: (email, password, signal) => credentialSession('/email/password', language, { email, password }, signal),
    async applySession(token, user, signal) {
      if (!active.current || signal.aborted) return false;
      candidate.current = { token, user };
      return true;
    },
    apiSetPassword: (password) => {
      const session = candidate.current;
      if (!session) throw new Error('invalid account session');
      return accountRequest('/password/set', language, { token: session.token, body: { password } });
    },
    async handleChoice(cause) {
      if (!(cause instanceof InstalledAccountChoiceRequired)) return false;
      if (verifyExisting) throw new Error('account not found');
      setChoice({ ...cause.pending, stage: 'choose', expiresAt: Date.now() + cause.pending.expiresInSeconds * 1000 });
      return true;
    },
  };

  const saveSession = async (action?: 'create' | 'link') => {
    if (completion.current) return;
    const controller = new AbortController();
    completion.current = controller;
    const current = () => active.current && !controller.signal.aborted;
    setSaving(true);
    setError('');
    try {
      let session = candidate.current;
      if (action && choice) {
        if (choice.expiresAt <= Date.now()) throw new Error('identity ticket expired or already used');
        const existing = action === 'link' ? session : null;
        if (action === 'link' && !existing) throw new Error('invalid account session');
        const { token, user, isNew } = await credentialSession('/identity/complete', language, {
          ticket: choice.ticket, action,
          ...(existing ? { expectedUid: existing.user.uid } : { acceptedPolicies: true }),
        }, controller.signal, existing?.token);
        session = { token, user };
        if (existing && session.user.uid !== existing.user.uid) throw new Error('account changed; sign in again');
        if (!current()) return;
        createdUid.current = action === 'create' && isNew && !user.wcaId ? user.uid : undefined;
        candidate.current = session;
        setChoice(null);
      }
      if (!session || !await auth.installCredentialSession(session, current).catch(() => false)) {
        if (current()) throw new Error('session storage failed');
        return;
      }
      if (current()) onClose(createdUid.current);
    } catch (cause) {
      if (!current()) return;
      if (cause instanceof Error && cause.message === 'session storage failed') {
        setSaveFailed(true);
        setError(t('无法保存登录状态，请重试。', 'Could not save your sign-in. Please try again.'));
      } else showError(cause);
    } finally {
      if (completion.current === controller) completion.current = null;
      if (current()) setSaving(false);
    }
  };

  const completeCredentials = () => {
    const session = candidate.current;
    if (choice?.stage === 'authenticate' && session) {
      externalChoice.current = false;
      setChoice({ ...choice, stage: 'confirm' });
      if (recovering) onRecoveryChange(false);
      return;
    }
    void saveSession();
  };
  const canReturn = choice?.stage === 'authenticate' && !auth.session && !candidate.current;
  const clearChoice = () => {
    nativeRequest.current?.abort();
    if (recovering) onRecoveryChange(false);
    externalChoice.current = false;
    setError('');
    if (canReturn) {
      setChoice({ ...choice, stage: 'choose' });
      return;
    }
    setChoice(null);
    if (choice?.stage === 'confirm' && candidate.current) void saveSession();
    else candidate.current = null;
  };
  useLayoutEffect(() => {
    if (!choiceBack || !canReturn || recovering || saving) return;
    choiceBack.current = clearChoice;
    return () => { choiceBack.current = null; };
  });
  const signInWithProvider = (provider: MobileAuthProvider) => {
    if (nativeBusy || auth.busy || saving) return;
    const platform = nativeAuth?.socialPlatform;
    const appId = platform && providers.nativeSocial?.[platform]?.[provider];
    if ((provider === 'wechat' || provider === 'douyin') && nativeAuth?.signInWithSocial
      && typeof appId === 'string' && /^[a-zA-Z0-9_-]{6,128}$/.test(appId)) {
      void runNativeProvider(provider, async signal => {
        const state = (await generateHashedNonce()).slice(0, 32);
        const result = await nativeAuth.signInWithSocial!({ provider, appId, state });
        if ('cancelled' in result) return null;
        if (!result.code || result.state !== state) throw new Error('invalid authorization state');
        return credentialSession('/native-social/' + provider, language, { code: result.code, platform }, signal);
      });
      return;
    }
    if (provider === 'apple' && nativeAuth?.signInWithApple) {
      void runNativeProvider('apple', async (signal) => {
        const nonce = await generateHashedNonce();
        const credential = await nativeAuth.signInWithApple!(nonce);
        if ('cancelled' in credential) return null;
        return credentialSession('/apple/native', language, {
          code: credential.authorizationCode,
          identityToken: credential.identityToken,
          nonce,
        }, signal);
      });
      return;
    }
    if (provider === 'google' && nativeAuth?.signInWithGoogle && providers.googleClientId && providers.googleRelayUrl) {
      const serverClientId = providers.googleClientId;
      const relayUrl = providers.googleRelayUrl;
      void runNativeProvider('google', async (signal) => {
        const nonce = await generateHashedNonce();
        const credential = await nativeAuth.signInWithGoogle!({ serverClientId, nonce });
        if ('cancelled' in credential) return null;
        const assertion = await exchangeGoogleIdTokenForAssertion(relayUrl, credential.idToken, nonce, signal);
        return credentialSession('/google', language, { assertion }, signal);
      });
      return;
    }
    externalChoice.current = verifyExisting;
    void auth.login(provider);
  };

  const runNativeProvider = async (
    provider: 'apple' | 'google' | 'wechat' | 'douyin',
    authenticate: (signal: AbortSignal) => Promise<WebSession | null>,
  ) => {
    if (nativeRequest.current) return;
    const controller = new AbortController();
    nativeRequest.current = controller;
    const isCurrent = () => active.current && !controller.signal.aborted;
    setNativeBusy(true);
    setError('');
    try {
      const session = await authenticate(controller.signal);
      if (!isCurrent() || !session) return;
      candidate.current = { token: session.token, user: session.user };
      completeCredentials();
    } catch (cause) {
      if (!isCurrent()) return;
      if (isNativeUnavailable(cause)) {
        externalChoice.current = verifyExisting;
        void auth.login(provider);
        return;
      }
      if (cause instanceof InstalledAccountChoiceRequired) {
        try {
          await port.handleChoice(cause, controller.signal);
        } catch (choiceError) {
          if (isCurrent()) showError(choiceError);
        }
        return;
      }
      showError(cause);
    } finally {
      if (nativeRequest.current === controller) nativeRequest.current = null;
      if (active.current) setNativeBusy(false);
    }
  };

  const resolvedPlatform: InstalledNativePlatform | null = nativePlatform
    ?? (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent) ? 'android'
      : typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Macintosh|Mac OS X/i.test(navigator.userAgent) ? 'ios'
        : null);
  const preferredFeatured: MobileAuthProvider = resolvedPlatform === 'android' ? 'google' : 'apple';
  const featuredProvider: MobileAuthProvider | null = providers.social.includes(preferredFeatured)
    ? preferredFeatured
    : null;
  const otherSocialProviders = providers.social.filter((provider) => provider !== featuredProvider);
  const hasFirstParty = providers.email || providers.phone;
  const FeaturedGlyph = featuredProvider ? providerGlyphs[featuredProvider] : null;
  const socialDisabled = auth.busy || nativeBusy || saving;

  const forms = <CredentialFormsProvider t={t} port={port}>
    {(hasFirstParty || verifyExisting) && (
      <div className="installed-account-signin-card">
        {verifyExisting && <p className="auth-hint installed-account-verify-hint">{choiceCopy?.verify}</p>}
        <FirstPartyLogin recovering={recovering} onRecoveryChange={open => {
          if (!open) candidate.current = null;
          onRecoveryChange(open);
        }} existingOnly={verifyExisting} key={verifyExisting ? 'existing' : 'sign-in'} email={providers.email} phone={providers.phone} onDone={completeCredentials} />
      </div>
    )}
    {!recovering && providers.social.length > 0 && (
      <div className="installed-account-social">
        {hasFirstParty && <div className="auth-divider"><span>{t('其他登录方式', 'Or continue with')}</span></div>}
        {featuredProvider && FeaturedGlyph && (
          <button key={featuredProvider} data-mobile-auth-provider={featuredProvider} className="auth-sso" type="button"
            disabled={socialDisabled} onClick={() => signInWithProvider(featuredProvider)}>
            <FeaturedGlyph size={17} />
            {featuredProvider === 'apple'
              ? t('通过 Apple 登录', 'Sign in with Apple')
              : t(`用 ${PROVIDER_NAMES[featuredProvider][0]} 登录`, `Continue with ${PROVIDER_NAMES[featuredProvider][1]}`)}
          </button>
        )}
        {otherSocialProviders.length > 0 && (
          <div className="installed-account-social-row">
            {otherSocialProviders.map((provider) => {
              const Glyph = providerGlyphs[provider];
              const name = PROVIDER_NAMES[provider][language === 'zh' ? 0 : 1];
              return (
                <button key={provider} data-mobile-auth-provider={provider} className="installed-account-social-tile"
                  type="button" disabled={socialDisabled} onClick={() => signInWithProvider(provider)}>
                  <span className="installed-account-social-icon" aria-hidden="true">
                    <Glyph size={22} />
                  </span>
                  <span className="installed-account-social-name">
                    <span className="sr-only">{language === 'zh' ? '用 ' : 'Continue with '}</span>
                    {name}
                    {language === 'zh' && <span className="sr-only"> 登录</span>}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    )}
  </CredentialFormsProvider>;

  return (
    <div className="installed-account-signin" aria-busy={saving}>
      {saving ? <div className="installed-account-signin-card"><p className="auth-hint" role="status">{t('正在登录…', 'Signing in…')}</p></div>
        : saveFailed ? <div className="installed-account-signin-card"><button className="auth-primary installed-account-signin-cta" type="button" onClick={() => void saveSession()}>{t('重试', 'Retry')}</button></div>
        : choice?.stage === 'choose' ? (
          <div className="installed-account-signin-card auth-flow">
            <h2 className="auth-title">{t('你有 CubeRoot 账号吗？', 'Do you have a CubeRoot account?')}</h2>
            <p className="auth-hint">{choiceCopy?.keepAccount}</p>
            <RegistrationConsent busy={saving} onCreate={() => void saveSession('create')} t={t} links={<>
              <button className="auth-textbtn" type="button" onClick={() => openPolicy('terms')}>{t('用户协议', 'User Agreement')}</button>
              {t('及', ' and ')}
              <button className="auth-textbtn" type="button" onClick={() => openPolicy('privacy')}>{t('隐私政策', 'Privacy Policy')}</button>
            </>} />
            <button className="auth-textbtn" type="button" onClick={() => setChoice({ ...choice, stage: 'authenticate' })}>
              {t('登录已有账号', 'Sign in to an existing account')}
            </button>
          </div>
        ) : choice?.stage === 'confirm' ? (
          <div className="installed-account-signin-card auth-flow">
            <h2 className="auth-title">{choiceCopy?.title}</h2>
            <p className="auth-hint">{candidate.current && accountLinkTarget(candidate.current.user.name, candidate.current.user.uid)}</p>
            <button className="auth-primary" type="button" onClick={() => void saveSession('link')}>{t('确认绑定', 'Confirm linking')}</button>
            <button className="auth-textbtn" type="button" onClick={() => {
              candidate.current = null;
              setError('');
              setChoice({ ...choice, stage: 'authenticate' });
            }}>{t('使用其他账号', 'Use another account')}</button>
          </div>
        ) : (
          forms
        )}
      {choice && !saving && <button className="auth-textbtn installed-account-cancel" type="button" onClick={clearChoice}>
        {canReturn ? t('返回上一步', 'Back to account choice') : t('取消', 'Cancel')}
      </button>}
      {(error || auth.error) && (
        <p className="auth-error installed-account-signin-error" role="alert">
          {error || t('无法打开登录页面，请稍后重试。', 'Could not open the sign-in page. Please try again.')}
        </p>
      )}
    </div>
  );
}
