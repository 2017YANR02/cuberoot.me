'use client';
import { useCopy } from '@/hooks/useCopy';
import RegistrationConsent from '@/components/account/RegistrationConsent';
import MoreToggle from '@/components/MoreToggle';
import '@cuberoot/timer-ui/compact-select.css';

// 全站认证 UI。两块面板统一由共享 AccountSettings 承载（/account 与聊天设置）:
//  1. LoginForm —— 只服务未登录:行业标准布局,邮箱为主凭据(验证码优先,可切密码),下方分隔线
//     + 「用 X 登录」第三方按钮竖排(WCA / Google / 支付宝 / 微信 / QQ)。渲染于账户设置。
//  2. AccountPanel —— 已绑定身份 + 绑定新方式 + 设/改密码 + 解绑。同样只渲染于账户设置。
// 两者共用同一套表单原语(CodeFlow / 密码表单 / 错误文案),故同处一文件。

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { Copy, Loader2, Mail, Smartphone, KeyRound, Merge } from '@app-foundation/icons/lucide';
import { providerGlyphs, WcaLinkOffer } from '@cuberoot/app-ui/account-forms';
import { primaryHandle, visibleAccountIdentities, ACCOUNT_PROVIDER_LABELS as PROVIDER_LABEL } from '@cuberoot/shared/account';
import type { MobileAuthProvider } from '@cuberoot/shared/auth/web-session';
import AppLink from '@/components/AppLink';
import { CredentialUsername, PasswordInput, rememberBrowserPassword } from '@/components/PasswordInput';
import { ClearButton } from '@/components/ClearButton';
import { applySession, useAuthUser, authActions, getAuthUser, getSessionToken } from '@/lib/auth-store';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import {
  sendEmailCode, verifyEmailCode, sendPhoneCode, verifyPhoneCode,
  sendPhonePasswordResetCode, verifyPhonePasswordResetCode,
  loginPassword, setPassword as apiSetPassword, removePassword,
  linkEmailSend, linkEmailVerify, linkPhoneSend, linkPhoneVerify,
  unlinkIdentity, fetchIdentities, fetchAuthProviders, loginGoogle, linkGoogle, replaceEmailVerify, replacePhoneVerify,
  deleteAccount, issueAccountMergeCode, issueIdentityLinkCode, mergeAccount, completeIdentityChoice,
  type Identity, type AuthProviders, type RedirectAuthProvider,
} from '@/lib/account-api';
import { requestGoogleAssertion } from '@/lib/google-auth';
import { startSocialLogin, isBlockedWebview } from '@/lib/social-auth';
import { AccountChoiceRequired, clearIdentityChoice, getIdentityChoice, rememberIdentityChoice, updateIdentityChoice, useIdentityChoice, type IdentityChoice } from '@/lib/identity-choice';
import { accountChoiceCopy, accountLinkTarget, authErrorText, CodeFlow, CredentialFormsProvider, FirstPartyLogin, SetPasswordForm,
  type CredentialFormPort, type SignedIn } from '@cuberoot/app-ui/account-forms';
import '@cuberoot/app-ui/account-forms.css';
import './auth-panel.css';

const ICON = 16;
const localUsernameLogin = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_CUBEROOT_LOCAL_DB === '1';
/** Login and identity-linking share one cancellable redirect lifecycle. */
function useSocialRedirect() {
  const [busy, setBusy] = useState<RedirectAuthProvider | null>(null);
  const request = useRef<AbortController | null>(null);
  const cancel = useCallback(() => {
    request.current?.abort();
    request.current = null;
    setBusy(null);
  }, []);
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) cancel(); };
    window.addEventListener('pageshow', onPageShow);
    return () => { window.removeEventListener('pageshow', onPageShow); request.current?.abort(); };
  }, [cancel]);
  const start = async (provider: RedirectAuthProvider, intent: 'login' | 'link', expectedUid?: number) => {
    if (request.current) return null;
    const controller = new AbortController();
    request.current = controller;
    setBusy(provider);
    let navigated = false;
    try {
      const result = await startSocialLogin(provider, intent, expectedUid, controller.signal);
      if (controller.signal.aborted) return null;
      navigated = result.navigated;
      return result;
    } catch (error) {
      if (controller.signal.aborted) return null;
      throw error;
    } finally {
      // A late canceled request must not clear a newer attempt's busy state.
      if (!navigated && request.current === controller && !controller.signal.aborted) {
        request.current = null;
        setBusy(null);
      }
    }
  };
  return { busy, cancel, start };
}

/**
 * 登录/注册完成时回传给宿主页的信息。isNew 由服务端给(登录与注册合流,只有它知道账号是不是
 * 刚建的),hasWca 说明账号已带 WCA 身份。两者一起决定要不要给新人做「有 WCA ID 吗」的引导:
 * 只对刚注册、且还没绑 WCA 的人问一次。
 */
export type { SignedIn };
type OnSignedIn = (info?: SignedIn) => void;

const webCredentialPort: CredentialFormPort = {
  rememberPassword: rememberBrowserPassword,
  async passwordLoginEmail() {
    const uid = getAuthUser()?.uid;
    const { identities } = await fetchIdentities();
    return uid && getAuthUser()?.uid === uid
      ? identities.find(identity => identity.provider === 'email')?.providerUid
      : undefined;
  },
  sendEmailCode, verifyEmailCode, sendPhoneCode, verifyPhoneCode,
  sendPhonePasswordResetCode, verifyPhonePasswordResetCode, apiSetPassword,
  loginPassword(username, password, signal) {
    const login = localUsernameLogin && /^(?:user|admin|teacher)\d+$/i.test(username) ? `${username}@cuberoot.test` : username;
    return loginPassword(login, password, signal);
  },
  applySession: (token, user, signal) => applySession(token, user, () => !signal.aborted),
  async handleChoice(error, signal) {
    if (!(error instanceof AccountChoiceRequired)) return false;
    await rememberIdentityChoice(error, window.location.href, signal);
    return true;
  },
  manage: {
    send: (channel, target) => channel === 'email' ? linkEmailSend(target) : linkPhoneSend(target),
    verify: (channel, mode, target, code) => mode === 'replace'
      ? channel === 'email' ? replaceEmailVerify(target, code) : replacePhoneVerify(target, code)
      : channel === 'email' ? linkEmailVerify(target, code) : linkPhoneVerify(target, code),
  },
};

function WebCredentialForms({ children }: { children: ReactNode }) {
  const t = useT();
  return <CredentialFormsProvider t={t} port={webCredentialPort}>{children}</CredentialFormsProvider>;
}

/** 国内三方 provider 配置(标 + 名),供 SSO 按钮 / 账号绑定 chip 共用。 */
const SOCIALS: { key: RedirectAuthProvider; Glyph: (p: { size?: number }) => React.ReactNode; name: { zh: string; en: string } }[] = [
  { key: 'douyin', Glyph: providerGlyphs.douyin, name: { zh: '抖音', en: 'Douyin' } },
  { key: 'apple', Glyph: providerGlyphs.apple, name: { zh: 'Apple', en: 'Apple' } },
  { key: 'wechat', Glyph: providerGlyphs.wechat, name: { zh: '微信', en: 'WeChat' } },
  { key: 'qq', Glyph: providerGlyphs.qq, name: { zh: 'QQ', en: 'QQ' } },
  { key: 'alipay', Glyph: providerGlyphs.alipay, name: { zh: '支付宝', en: 'Alipay' } },
];

/**
 * 各登录方式的标:三方用品牌标,邮箱 / 手机 / 密码用 lucide。账号面板的每一行(已绑定、
 * 可绑定、密码)都靠它取标,所以键要和后端 provider 串对齐;认不出的渲染空占位,行不会错位。
 */
const PROVIDER_GLYPH: Record<string, (p: { size?: number }) => React.ReactNode> = {
  ...providerGlyphs,
  email: ({ size = 16 }) => <Mail size={size} />,
  phone: ({ size = 16 }) => <Smartphone size={size} />,
  password: ({ size = 16 }) => <KeyRound size={size} />,
};

function ProviderGlyph({ provider }: { provider: string }) {
  const G = PROVIDER_GLYPH[provider];
  return <span className="auth-idicon">{G ? <G size={16} /> : null}</span>;
}

/** 「或」分隔线(两侧发丝线 + 居中文字),分隔主凭据区与第三方登录。 */
function OrDivider() {
  const lang = useLang();
  return <div className="auth-divider"><span>{lang === 'zh' ? '或' : 'or'}</span></div>;
}

/** 第三方「用 X 登录」按钮:整行、图标定位左侧、文字居中(Google/Apple 官方按钮范式)。 */
function SsoButton({ icon, label, busy, mobileAuthProvider, onClick }: {
  icon: React.ReactNode;
  label: string;
  busy?: boolean;
  mobileAuthProvider?: MobileAuthProvider;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="auth-sso"
      data-mobile-auth-provider={mobileAuthProvider}
      disabled={busy}
      onClick={onClick}
    >
      <span className="auth-sso-icon">{busy ? <Loader2 size={ICON} className="auth-spin" /> : icon}</span>
      <span className="auth-sso-label">{label}</span>
    </button>
  );
}

/** 移除密码(退回纯验证码登录)。无「刚验过邮箱」的 grant 就得输当前密码。 */
function RemovePasswordForm({ username, needCurrent, onDone, onCancel }: {
  username: string; needCurrent: boolean; onDone: () => void; onCancel: () => void;
}) {
  const lang = useLang();
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  const [current, setCurrent] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(async (password: string) => {
    setError(null);
    setBusy(true);
    try {
      await removePassword(needCurrent ? password : undefined);
      onDone();
    } catch (e) {
      setError(authErrorText(e instanceof Error ? e.message : String(e), t));
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needCurrent, onDone]);

  return (
    <form method="post" className="auth-flow auth-pwform" onSubmit={(event) => {
      event.preventDefault();
      if (!busy) void submit(String(new FormData(event.currentTarget).get('password') ?? ''));
    }}>
      {needCurrent && <CredentialUsername value={username} />}
      <p className="auth-hint">{t('移除后仍可用邮箱验证码登录,不会丢失账号。', 'You can still sign in with an emailed code — your account stays.')}</p>
      {needCurrent && (
        <>
          <label className="auth-label">{t('当前密码', 'Current password')}</label>
          <PasswordInput
            className="auth-input"
            value={current} onChange={setCurrent} autoComplete="current-password" autoFocus
            required
          />
        </>
      )}
      {error && <p className="auth-error">{error}</p>}
      <button className="auth-primary" type="submit" disabled={busy}>
        {busy ? <Loader2 size={ICON} className="auth-spin" /> : null}
        {t('移除密码', 'Remove password')}
      </button>
      <button type="button" className="auth-textbtn" onClick={onCancel}>{t('取消', 'Cancel')}</button>
    </form>
  );
}

/**
 * 登录 / 注册表单。`onDone(info)` 在拿到会话后触发 —— 账户设置用它决定去哪:新注册且没绑 WCA
 * 的先做一步引导,否则回跳 ?next=。
 */
export function LoginForm(props: { existingOnly?: boolean; firstPartyOnly?: boolean; autoStartProvider?: MobileAuthProvider | null; onDone: OnSignedIn }) {
  const pending = useIdentityChoice();
  return pending ? <IdentityChoicePanel pending={pending} firstPartyOnly={props.firstPartyOnly} onDone={props.onDone} /> : <LoginFormFields {...props} />;
}

/** The same credential form is reused without recursively rendering LoginForm. */
export function IdentityChoicePanel({ pending, firstPartyOnly = false, onDone, onCancel }: {
  pending: IdentityChoice;
  firstPartyOnly?: boolean;
  onDone: (info: SignedIn, returnPath: string) => void;
  onCancel?: () => void;
}) {
  const t = useT();
  const user = useAuthUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const canReturn = pending.stage === 'authenticate' && !user?.uid;
  const cancel = () => {
    request.current?.abort();
    if (canReturn) {
      setError('');
      updateIdentityChoice(pending.ticket, { stage: 'choose', expectedUid: undefined, otherIdentityRejected: false });
      return;
    }
    clearIdentityChoice(pending.ticket);
    onCancel?.();
  };
  useEffect(() => {
    const timer = setTimeout(() => { clearIdentityChoice(pending.ticket); onCancel?.(); }, Math.max(0, pending.expiresAt - Date.now()));
    return () => { clearTimeout(timer); };
  }, [pending.ticket, pending.expiresAt, onCancel]);
  useEffect(() => () => { request.current?.abort(); }, []);

  const authenticated = () => {
    const uid = getAuthUser()?.uid;
    if (uid) updateIdentityChoice(pending.ticket, { stage: 'confirm', expectedUid: uid, otherIdentityRejected: false });
  };
  const complete = async (action: 'create' | 'link', acceptedPolicies?: true) => {
    if (request.current || getIdentityChoice()?.ticket !== pending.ticket) return;
    const expectedUid = action === 'link' ? pending.expectedUid : undefined;
    if (action === 'link' && (!expectedUid || getAuthUser()?.uid !== expectedUid)) return;
    const controller = new AbortController();
    request.current = controller; setBusy(true); setError('');
    try {
      const result = await completeIdentityChoice(pending.ticket, action, expectedUid, controller.signal, acceptedPolicies);
      if (controller.signal.aborted || getIdentityChoice()?.ticket !== pending.ticket) return;
      if (action === 'link' && (getAuthUser()?.uid !== expectedUid || result.user.uid !== expectedUid)) {
        throw new Error(t('当前账号已更改，请重新确认。', 'Your account changed. Confirm the account again.'));
      }
      const isCurrent = () => !controller.signal.aborted && getIdentityChoice()?.ticket === pending.ticket;
      if (!(await applySession(result.token, result.user, isCurrent))) throw new Error(t('无法保存登录状态，请检查浏览器存储后重试。', 'Could not save your session. Check browser storage and retry.'));
      if (!isCurrent()) return;
      clearIdentityChoice(pending.ticket);
      onDone({ isNew: result.isNew, hasWca: !!result.user.wcaId }, pending.returnPath);
    } catch (cause) {
      if (!controller.signal.aborted) setError(authErrorText(cause instanceof Error ? cause.message : String(cause), t));
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  };
  const matches = !!pending.expectedUid && user?.uid === pending.expectedUid;
  const choiceCopy = accountChoiceCopy(pending.provider, t);
  // The original URL survives OAuth redirects. An App linking request already
  // has an account to keep, even when this browser has no session yet.
  const params = new URL(pending.returnPath, 'https://account.invalid').searchParams;
  const appLink = params.has('link_provider') && params.has('expected_uid');
  if (appLink) return <div className="auth-flow">
    <p role="alert" className="auth-error">{t('这个登录方式未绑定原账号，请使用 App 中已绑定的方式登录。', 'This sign-in method is not linked to your app account. Use one already linked to it.')}</p>
    <button type="button" className="auth-primary" onClick={cancel}>{t('登录已有账号', 'Sign in to an existing account')}</button>
  </div>;
  const existingFirst = !!user?.uid;
  const registration = <RegistrationConsent key={pending.ticket} busy={busy} secondary={existingFirst}
    onCreate={accepted => void complete('create', accepted)} />;
  return <div className="auth-flow">
    {pending.stage === 'choose' ? <>
      <h2 className="auth-title">{t('你有 CubeRoot 账号吗？', 'Do you have a CubeRoot account?')}</h2>
      <p className="auth-hint">{choiceCopy.keepAccount}</p>
      {!existingFirst && registration}
      <button type="button" className={existingFirst ? 'auth-primary' : 'auth-textbtn'} disabled={busy} onClick={() => user?.uid ? authenticated() : updateIdentityChoice(pending.ticket, { stage: 'authenticate' })}>{t('登录已有账号', 'Sign in to an existing account')}</button>
      {existingFirst && registration}
    </> : pending.stage === 'authenticate' ? <>
      <p className="auth-hint">{choiceCopy.verify}</p>
      {pending.otherIdentityRejected && <p className="auth-error" role="alert">{t('这个登录方式尚未绑定账号，请使用原来绑定的方式。', 'This sign-in method is not linked to an account. Use one already linked to your account.')}</p>}
      <LoginFormFields existingOnly firstPartyOnly={firstPartyOnly} onDone={authenticated} />
    </> : <>
      <h2 className="auth-title">{choiceCopy.title}</h2>
      <p className="auth-hint">{matches && pending.expectedUid ? accountLinkTarget(user?.name, pending.expectedUid) : t('当前账号已更改，请重新登录要绑定的账号。', 'Your account changed. Sign in to the account you want to link.')}</p>
      <button type="button" className="auth-primary" disabled={busy || !matches} onClick={() => void complete('link')}>{t('确认绑定', 'Confirm linking')}</button>
      <button type="button" className="auth-textbtn" disabled={busy} onClick={() => updateIdentityChoice(pending.ticket, { stage: 'authenticate', expectedUid: undefined })}>{t('使用其他账号', 'Use another account')}</button>
    </>}
    {error && <p className="auth-error" role="alert">{error}</p>}
    <button type="button" className="auth-textbtn" disabled={busy} onClick={cancel}>
      {canReturn ? t('返回上一步', 'Back to account choice') : t('取消', 'Cancel')}
    </button>
  </div>;
}

function LoginFormFields({
  existingOnly = false,
  firstPartyOnly = false,
  autoStartProvider = null,
  onDone,
}: {
  firstPartyOnly?: boolean;
  autoStartProvider?: MobileAuthProvider | null;
  onDone: OnSignedIn;
  existingOnly?: boolean;
}) {
  const t = useT();
  const recoveryId = useId();
  const [recovering, setRecovering] = useState(false);
  useEffect(() => {
    const restore = () => setRecovering(window.history.state?.accountPasswordRecovery === recoveryId);
    // eslint-disable-next-line no-restricted-syntax, no-restricted-globals -- The form's Back entry keeps the current URL.
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [recoveryId]);
  const changeRecovery = (open: boolean) => {
    if (open) {
      // eslint-disable-next-line no-restricted-syntax, no-restricted-globals -- Recovery state belongs to this history entry only.
      window.history.pushState({ ...window.history.state, accountPasswordRecovery: recoveryId }, '');
      setRecovering(true);
    } else {
      if (window.history.state?.accountPasswordRecovery === recoveryId) window.history.back();
      setRecovering(false);
    }
  };
  const refresh = authActions.refresh;
  // 服务端已配置的登录方式:未配的(email/sms env 缺、google/三方没配)对应入口隐藏,配好 env 一
  // reload 即自动亮。拿不到默认全开 email/phone/wca(退化成旧行为),google/三方拿不到凭据不乐观开。
  const [providers, setProviders] = useState<AuthProviders | null>(null);
  useEffect(() => { void fetchAuthProviders().then(setProviders); }, []);
  const avail = providers ?? { email: true, phone: true, wca: true, apple: false, googleClientId: null, googleRelayUrl: null, social: { wechat: null, qq: null, alipay: null, douyin: null } };
  const googleOn = !!(avail.googleClientId && avail.googleRelayUrl);

  const [gBusy, setGBusy] = useState(false);
  const [gError, setGError] = useState<string | null>(null);
  const googleRequest = useRef<AbortController | null>(null);
  useEffect(() => () => { googleRequest.current?.abort(); }, []);
  const handleGoogleLogin = async () => {
    const { googleClientId: clientId, googleRelayUrl: relayUrl } = avail;
    if (!clientId || !relayUrl || googleRequest.current) return;
    const controller = new AbortController();
    googleRequest.current = controller;
    const isCurrent = () => !controller.signal.aborted;
    setGError(null);
    setGBusy(true);
    try {
      const assertion = await requestGoogleAssertion(clientId, relayUrl);
      if (!isCurrent()) return;
      const r = await loginGoogle(assertion, controller.signal);
      if (!isCurrent()) return;
      if (!(await applySession(r.token, r.user, isCurrent))) throw new Error('session storage failed');
      if (!isCurrent()) return;
      onDone({ isNew: r.isNew, hasWca: !!r.user.wcaId });
    } catch (e) {
      if (!isCurrent()) return;
      if (e instanceof AccountChoiceRequired) {
        try { await rememberIdentityChoice(e, window.location.href, controller.signal); }
        catch (storageError) { setGError(authErrorText(String(storageError), t)); }
        return;
      }
      setGError(authErrorText(e instanceof Error ? e.message : String(e), t));
    } finally {
      googleRequest.current = null;
      if (isCurrent()) setGBusy(false);
    }
  };

  // 国内三方:桌面/扫码整页跳授权页(navigated);手机支付宝唤起 App(页面不卸载 → 提示返回本页,
  // 切回时 refresh 拉回会话)。微信/QQ 内置浏览器直接引导去浏览器。(原 SocialPane 逻辑内联到此。)
  const socialRedirect = useSocialRedirect();
  const socialBusy = socialRedirect.busy;
  const [browserUrl, setBrowserUrl] = useState<string>();
  const [socialLaunched, setSocialLaunched] = useState<RedirectAuthProvider | null>(null);
  const [socialError, setSocialError] = useState<string | null>(null);
  useEffect(() => {
    if (!socialLaunched) return;
    const onVis = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', refresh);
    return () => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('focus', refresh); };
  }, [socialLaunched, refresh]);
  const startSocial = async (p: RedirectAuthProvider) => {
    setSocialError(null);
    if (p === 'alipay' && isBlockedWebview()) {
      setSocialError(t('微信 / QQ 内暂不支持支付宝登录,请点右上角「···」在浏览器中打开。', 'Alipay sign-in does not work inside WeChat / QQ — open this page in your browser first.'));
      return;
    }
    try {
      const r = await socialRedirect.start(p, 'login');
      if (r && !r.navigated) { setBrowserUrl(r.browserUrl); setSocialLaunched(p); }
    } catch (e) {
      setSocialError(authErrorText(e instanceof Error ? e.message : String(e), t));
    }
  };

  // App 端点击第三方登录拉起浏览器后，自动直接发起对应的授权重定向，避免用户再手动点第二次。
  // 用 sessionStorage 按本次请求参数做一次性守卫：从第三方返回/取消时不再循环自动跳走。
  const isRedirectAutoProvider = (p: MobileAuthProvider | null): p is Exclude<MobileAuthProvider, 'google'> =>
    p === 'wca' || p === 'apple' || p === 'wechat' || p === 'qq' || p === 'alipay' || p === 'douyin';
  const [autoDismissed, setAutoDismissed] = useState(false);
  const autoTriggered = useRef(false);
  const canAutoStart = !localUsernameLogin && !recovering && !firstPartyOnly && !autoDismissed
    && isRedirectAutoProvider(autoStartProvider)
    && (() => {
      if (typeof window === 'undefined') return false;
      try {
        return !sessionStorage.getItem(`mobile_auto_provider:${window.location.search}`);
      } catch {
        return false;
      }
    })();
  const autoProviderAvailable = !providers ? null
    : autoStartProvider === 'wca' ? avail.wca
    : autoStartProvider === 'apple' ? avail.apple
    : isRedirectAutoProvider(autoStartProvider) ? Boolean(avail.social[autoStartProvider]) : false;

  useEffect(() => {
    if (!canAutoStart || !isRedirectAutoProvider(autoStartProvider) || autoProviderAvailable !== true || autoTriggered.current) return;
    autoTriggered.current = true;
    try {
      sessionStorage.setItem(`mobile_auto_provider:${window.location.search}`, '1');
    } catch { /* ignore private storage */ }
    if (autoStartProvider === 'wca') {
      try {
        sessionStorage.removeItem('wca_oauth_intent');
        authActions.loginWithWca();
      } catch {
        setAutoDismissed(true);
        setSocialError(authErrorText('session storage failed', t));
      }
      return;
    }
    void startSocial(autoStartProvider).then(() => {
      // If startSocial returned without unloading (error or blocked webview), drop the handoff spinner.
      setAutoDismissed(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAutoStart, autoStartProvider, autoProviderAvailable]);

  const signInTitle = existingOnly
    ? t('登录已有账号', 'Sign in to your account')
    : t('登录或注册', 'Sign in or sign up');
  // 手机支付宝唤起 App 后当前页留存:改成「返回本页」提示态,切回时上面的 visibilitychange 会 refresh。
  if (socialLaunched) {
    const meta = SOCIALS.find((s) => s.key === socialLaunched)!;
    const name = t(meta.name.zh, meta.name.en);
    return (
      <>
        <h2 className="auth-title">{signInTitle}</h2>
        <div className="auth-flow">
          <p className="auth-hint">{t(`请在${name}中完成授权后返回。`, `Authorize in ${name}, then return here.`)}</p>
          <button className="auth-primary" onClick={() => window.location.reload()}>{t('我已完成授权', 'I have authorized')}</button>
          {browserUrl && <a className="auth-textbtn" href={browserUrl}>{t('未打开支付宝？使用网页授权', 'Alipay did not open? Continue in the browser')}</a>}
          <button className="auth-textbtn" onClick={() => setSocialLaunched(null)}><span aria-hidden="true">←</span> <span className="sr-only">{t('返回', 'Back')}</span></button>
        </div>
      </>
    );
  }

  if (canAutoStart && autoProviderAvailable !== false && !socialError) {
    const labelMap: Record<Exclude<MobileAuthProvider, 'google'>, [string, string]> = {
      wca: ['WCA', 'WCA'],
      apple: ['Apple', 'Apple'],
      wechat: ['微信', 'WeChat'],
      qq: ['QQ', 'QQ'],
      alipay: ['支付宝', 'Alipay'],
      douyin: ['抖音', 'Douyin'],
    };
    const [zhName, enName] = labelMap[autoStartProvider];
    return (
      <>
        <h2 className="auth-title">{t('正在跳转授权', 'Continuing sign-in')}</h2>
        <div className="auth-flow">
          <p className="auth-hint" role="status">
            <Loader2 size={ICON} className="auth-spin" style={{ verticalAlign: 'text-bottom', marginInlineEnd: 6 }} />
            {t(`正在前往 ${zhName} 完成授权…`, `Opening ${enName} to finish signing in…`)}
          </p>
          <button type="button" className="auth-textbtn auth-footer-action" onClick={() => {
            socialRedirect.cancel();
            setAutoDismissed(true);
          }}>
            {t('改用其他方式登录', 'Use another sign-in method')}
          </button>
        </div>
      </>
    );
  }

  const activeSocials = SOCIALS.filter((s) => s.key === 'apple' ? avail.apple : !!avail.social[s.key]);
  const hasCred = avail.email || avail.phone;
  const hasSso = !localUsernameLogin && !recovering && !firstPartyOnly && (avail.wca || googleOn || activeSocials.length > 0);

  return (
    <>
      <h2 className="auth-title" data-password-recovery={recovering ? recoveryId : undefined}>
        {localUsernameLogin ? t('登录', 'Sign in') : recovering ? t('找回密码', 'Reset password') : signInTitle}
      </h2>

      <WebCredentialForms><FirstPartyLogin recovering={recovering} onRecoveryChange={changeRecovery} existingOnly={existingOnly} email={avail.email} phone={avail.phone} onDone={onDone} usernameOnly={localUsernameLogin} /></WebCredentialForms>

      {hasCred && hasSso && <OrDivider />}

      {hasSso && (
        <div className="auth-sso-list">
          {avail.wca && (
            <SsoButton icon={<providerGlyphs.wca size={ICON} />} label={t('用 WCA 登录', 'Continue with WCA')} mobileAuthProvider="wca" onClick={() => {
              // A previous binding attempt may have ended with browser Back.
              try { sessionStorage.removeItem('wca_oauth_intent'); authActions.loginWithWca(); }
              catch { setSocialError(authErrorText('session storage failed', t)); }
            }} />
          )}
          {googleOn && (
            <SsoButton icon={<providerGlyphs.google size={ICON} />} busy={gBusy} label={t('用 Google 登录', 'Continue with Google')} mobileAuthProvider="google" onClick={() => void handleGoogleLogin()} />
          )}
          {activeSocials.map((s) => (
            <SsoButton key={s.key} icon={<s.Glyph size={ICON} />} busy={socialBusy === s.key} label={s.key === 'apple' ? t('通过 Apple 登录', 'Continue with Apple') : t(`用${s.name.zh}登录`, `Continue with ${s.name.en}`)} mobileAuthProvider={s.key} onClick={() => void startSocial(s.key)} />
          ))}
        </div>
      )}
      {(gError || socialError) && <p className="auth-error auth-sso-error">{gError || socialError}</p>}
      {socialBusy && <button type="button" className="auth-textbtn" onClick={socialRedirect.cancel}>{t('取消等待', 'Cancel waiting')}</button>}
    </>
  );
}

/**
 * 发起「绑定 WCA」的 OAuth。与「用 WCA 登录」同一条授权链路,靠 sessionStorage 里的 intent
 * 让 callback 页走 link 分支(加身份)而不是 login 分支(另建账号)。
 * returnTo:授权完成后落到哪。新人引导用它把人直接送回 ?next= 的来处,不在账号页多停一站。
 */
async function startWcaLink(setError: (message: string) => void, t: ReturnType<typeof useT>, returnTo?: string) {
  setError('');
  try {
    sessionStorage.setItem('wca_oauth_intent', 'link');
    const pending = authActions.loginWithWca(returnTo);
    if (pending) await pending.catch(() => setError(t('无法打开 WCA 绑定，请返回小程序重试。', 'Could not open WCA linking. Return to the Mini Program and try again.')));
  } catch { setError(authErrorText('session storage failed', t)); }
}

/**
 * 新人引导:刚注册、账号还没有 WCA 身份时问一次「有没有 WCA ID」。渲染于 /account,由页面在
 * LoginForm 的 onDone 里切进来 —— 挡在回跳 ?next= 之前,是注册流程的最后一步,不是弹窗打断。
 *
 * 只给 OAuth 一条路,**不提供手填 WCA ID 的输入框**:手填没有所有权证明,等于让任何人认领
 * 别人的成绩与纪录。问句本身也得解释「WCA ID 是什么」—— 会走到这一步的人多半是刚入坑的,
 * 直接问一个术语,他答不上来。
 */
export function WcaLinkPrompt({ returnTo, onSkip }: { returnTo?: string | null; onSkip: () => void }) {
  const t = useT();
  const [linkError, setLinkError] = useState('');
  return <>
    <WcaLinkOffer t={t} onSkip={onSkip} onLink={() => startWcaLink(setLinkError, t, returnTo ?? undefined)} />
    {linkError && <p role="alert" className="auth-error">{linkError}</p>}
  </>;
}

/** Only an authenticated account may issue this short-lived proof; it is never an account lookup. */
function MiniProgramLinkCodePanel({ emphasized = false }: { emphasized?: boolean }) {
  const t = useT();
  const uid = useAuthUser()?.uid;
  const [result, setResult] = useState<{ linkCode: string; expiresAt: number; uid: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { copied, copy, reset: resetCopy } = useCopy();
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    setResult(null); setError(''); resetCopy(); setBusy(false);
    return () => { request.current?.abort(); request.current = null; };
  }, [uid, resetCopy]);
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => { setResult(null); resetCopy(); }, Math.max(0, result.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [result, resetCopy]);
  const generate = async () => {
    if (!uid || request.current) return;
    const controller = new AbortController(); request.current = controller;
    setBusy(true); setError(''); setResult(null); resetCopy();
    try {
      const issued = await issueIdentityLinkCode(uid, controller.signal);
      if (controller.signal.aborted || getAuthUser()?.uid !== uid) return;
      setResult({ linkCode: issued.linkCode, expiresAt: Date.now() + issued.expiresInSeconds * 1000, uid });
    } catch (cause) {
      if (!controller.signal.aborted) setError(authErrorText(cause instanceof Error ? cause.message : String(cause), t));
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  };
  return <section className={`auth-flow auth-mini-link${emphasized ? ' auth-mini-link-emphasized' : ''}`} aria-labelledby="mini-program-link-title">
    <h2 id="mini-program-link-title" className="auth-mini-link-title">{t('在小程序登录已有账号', 'Sign in to your existing account in the Mini Program')}</h2>
    <p className="auth-hint">{t('生成 6 位登录码，然后在小程序中输入。', 'Generate a 6-digit sign-in code, then enter it in the Mini Program.')}</p>
    <p className="auth-hint">{t('登录码 10 分钟内有效，只能使用一次。请勿转发给他人。', 'The sign-in code works once and expires in 10 minutes. Do not share it with anyone.')}</p>
    {result?.uid === uid && result && <>
      <input className="auth-input auth-mini-link-code" inputMode="numeric" readOnly value={result.linkCode} aria-label={t('小程序登录码', 'Mini Program sign-in code')} />
      <button type="button" className="auth-textbtn" aria-label={copied ? t('已复制', 'Copied') : t('复制登录码', 'Copy sign-in code')} title={copied ? t('已复制', 'Copied') : t('复制登录码', 'Copy sign-in code')} onClick={async () => {
        setError('');
        if (!await copy(result.linkCode)) { setError(t('无法复制，请选中登录码手动复制。', 'Could not copy. Select the sign-in code and copy it manually.')); }
      }}>{copied ? <CopySuccessIcon size={ICON} /> : <Copy size={ICON} aria-hidden="true" />}</button>
    </>}
    <button type="button" className="auth-primary" disabled={busy || !uid} onClick={() => void generate()}>{busy ? <Loader2 size={ICON} className="auth-spin" /> : t('生成 6 位登录码', 'Generate 6-digit sign-in code')}</button>
    {error && <p className="auth-error" role="alert">{error}</p>}
  </section>;
}

/**
 * 账号面板:已绑定身份 + 绑定新方式 + 解绑 + 设/改密码。只渲染于账户设置。
 * 姓名与登出归宿主页头部管(那是页面级信息),这里只管凭据本身。
 */
export function AccountPanel(props: { expectedLinkUid?: number | null; requestedProvider?: MobileAuthProvider | null; miniProgramLogin?: boolean }) {
  return <WebCredentialForms><AccountSecurity {...props} /></WebCredentialForms>;
}

// Only the ID prefix is shown in the review. The server verifies the code on submission.
function mergeTargetUid(code: string): number | null {
  const match = /^([1-9]\d*)-[0-9]{6}$/.exec(code);
  const uid = Number(match?.[1]);
  return Number.isSafeInteger(uid) ? uid : null;
}

function AccountSecurity({ expectedLinkUid, requestedProvider, miniProgramLogin = false }: { expectedLinkUid?: number | null; requestedProvider?: MobileAuthProvider | null; miniProgramLogin?: boolean }) {
  const lang = useLang();
  const currentUid = useAuthUser()?.uid;
  const linkAccountMismatch = expectedLinkUid !== undefined && (!expectedLinkUid || currentUid !== expectedLinkUid);
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  const [identities, setIdentities] = useState<Identity[] | null>(null);
  const [identityLoadFailed, setIdentityLoadFailed] = useState(false);
  const identityRequest = useRef(0);
  const [hasPassword, setHasPassword] = useState(false);
  // 短信找回授权仅能免旧密码改密，移除密码单独判断。
  const [canReset, setCanReset] = useState(false);
  const [canRemove, setCanRemove] = useState(false);
  const [pwAction, setPwAction] = useState<'set' | 'remove' | null>(null);
  const [linking, setLinking] = useState<'email' | 'phone' | null>(null);
  // 换绑邮箱 / 手机号。与 linking 互斥:同时展开两个验证码表单,用户分不清哪个码填哪儿。
  const [replacing, setReplacing] = useState<'email' | 'phone' | null>(null);
  const [error, setError] = useState<string | null>(null);
  // 解绑二次确认:先点「解绑」进入待确认态,再点「确定」才真正调用。
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [unlinking, setUnlinking] = useState(false);
  // 未配置的登录方式不给「绑定」入口(绑定同样会 503)。默认全开 email/phone/wca,退化成旧行为;
  // googleClientId 拿不到没法弹窗,不能乐观开。
  const [providers, setProviders] = useState<AuthProviders | null>(null);
  useEffect(() => { void fetchAuthProviders().then(setProviders); }, []);
  const avail = providers ?? { email: true, phone: true, wca: true, apple: false, googleClientId: null, googleRelayUrl: null, social: { wechat: null, qq: null, alipay: null, douyin: null } };
  const googleOn = !!(avail.googleClientId && avail.googleRelayUrl);
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const socialRedirect = useSocialRedirect();
  const linkingSocial = socialRedirect.busy;
  const [linkBrowserUrl, setLinkBrowserUrl] = useState<string>();
  const [mergeMode, setMergeMode] = useState<'keep' | 'move' | null>(null);
  const [mergeCode, setMergeCode] = useState('');
  const [generatedMergeCode, setGeneratedMergeCode] = useState('');
  const [mergeCodeExpiresAt, setMergeCodeExpiresAt] = useState(0);
  const [mergeBusy, setMergeBusy] = useState(false);
  const [confirmMerge, setConfirmMerge] = useState(false);
  const targetUid = confirmMerge ? mergeTargetUid(mergeCode.trim()) : null;
  const mergeRequest = useRef(false);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { setMergeMode(null); setMergeCode(''); setGeneratedMergeCode(''); setConfirmMerge(false); }, [currentUid]);
  useEffect(() => {
    if (!mergeCodeExpiresAt) return;
    const timer = setTimeout(() => setGeneratedMergeCode(''), Math.max(0, mergeCodeExpiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [mergeCodeExpiresAt]);

  const reload = useCallback(async () => {
    const requestId = ++identityRequest.current;
    setIdentityLoadFailed(false);
    try {
      const acct = await fetchIdentities();
      if (requestId !== identityRequest.current || getAuthUser()?.uid !== currentUid) return;
      setIdentities(acct.identities);
      setHasPassword(acct.hasPassword);
      setCanReset(acct.canResetPassword);
      setCanRemove(acct.canRemovePassword);
    } catch {
      if (requestId !== identityRequest.current || getAuthUser()?.uid !== currentUid) return;
      setIdentities(null);
      setHasPassword(false);
      setCanReset(false);
      setIdentityLoadFailed(true);
    }
  }, [currentUid]);
  useEffect(() => { void reload(); }, [reload]);
  // 手机支付宝唤起 App 绑定后切回本页时,重拉身份列表(同浏览器完成的绑定即刻反映)。
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'visible') void reload(); };
    const onFocus = () => { void reload(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', onFocus);
    };
  }, [reload]);

  const hasWca = (identities ?? []).some((i) => i.provider === 'wca');
  const hasGoogle = (identities ?? []).some((i) => i.provider === 'google');
  // 密码登录 = 邮箱 + 密码,故仅当账号有邮箱身份时才给密码入口(无邮箱设了也用不上)。
  const hasEmail = (identities ?? []).some((i) => i.provider === 'email');
  const hasPhone = (identities ?? []).some((i) => i.provider === 'phone');
  const boundProviders = new Set((identities ?? []).map((i) => i.provider));
  const availableSocials = SOCIALS.filter((s) => (s.key === 'apple' ? avail.apple : !!avail.social[s.key]) && !boundProviders.has(s.key));

  const doUnlink = async (provider: string, providerUid: string) => {
    setError(null);
    setUnlinking(true);
    try {
      const current = () => currentUid !== undefined && getAuthUser()?.uid === currentUid;
      const marker = getSessionToken();
      if (!current() || !marker) throw new Error('account changed');
      const result = await unlinkIdentity(provider, providerUid);
      // The account proxy already rotated the cookie. Adopt the new identity
      // even when the user has since navigated away from this panel.
      if (!current() || getSessionToken() !== marker) return;
      if (!result.token || !result.user || result.user.uid !== currentUid ||
          !(await applySession(result.token, result.user, current))) throw new Error('session storage failed');
      if (!mounted.current || !current()) return;
      setConfirmKey(null);
      setIdentities(result.identities);
      await reload();
    } catch (e) {
      setError(authErrorText(e instanceof Error ? e.message : String(e), t));
    } finally {
      setUnlinking(false);
    }
  };

  // 绑完回本页(账号设置就是来处),故不传 returnTo。
  const linkBlocked = (provider: MobileAuthProvider) => linkAccountMismatch
    || Boolean(requestedProvider && requestedProvider !== provider);
  const linkWcaStart = () => !linkBlocked('wca') && getAuthUser()?.uid === currentUid && startWcaLink(setError, t);

  const linkGoogleStart = async () => {
    const { googleClientId: clientId, googleRelayUrl: relayUrl } = avail;
    if (!clientId || !relayUrl) return;
    setError(null);
    setLinkingGoogle(true);
    try {
      const assertion = await requestGoogleAssertion(clientId, relayUrl);
      if (linkBlocked('google') || getAuthUser()?.uid !== currentUid) throw new Error('account changed');
      await linkGoogle(assertion, currentUid);
      await reload();
    } catch (e) {
      setError(authErrorText(e instanceof Error ? e.message : String(e), t));
    } finally {
      setLinkingGoogle(false);
    }
  };

  // 国内三方绑定:桌面/微信扫码整页跳授权页;手机支付宝唤起 App(页面不卸载 → 收起 chip spinner,
  // 切回时上面的 visibilitychange 会 reload 拉到新绑定)。微信/QQ 内置浏览器直接引导去浏览器。
  const linkSocialStart = async (provider: RedirectAuthProvider) => {
    setError(null);
    if (expectedLinkUid !== undefined
      && (!expectedLinkUid || getAuthUser()?.uid !== expectedLinkUid)) {
      setError(t('浏览器账号与 App 不一致，请退出后登录 App 中的同一账号再绑定。', 'This browser account differs from the app. Sign out and sign in to the same account before linking.'));
      return;
    }
    if (provider === 'alipay' && isBlockedWebview()) {
      setError(t('微信 / QQ 内暂不支持支付宝绑定,请在浏览器中打开本页。', 'Alipay linking does not work inside WeChat / QQ — open this page in your browser.'));
      return;
    }
    try {
      setLinkBrowserUrl(undefined);
      const result = await socialRedirect.start(provider, 'link', expectedLinkUid ?? currentUid);
      if (result?.browserUrl) setLinkBrowserUrl(result.browserUrl);
    } catch (e) {
      setError(authErrorText(e instanceof Error ? e.message : String(e), t));
    }
  };

  const generateMergeCode = async () => {
    if (mergeRequest.current || !currentUid) return;
    if (getAuthUser()?.uid !== currentUid) {
      setGeneratedMergeCode('');
      setError(t('当前账号已更改，请重新登录并确认。', 'Your account changed. Sign in and confirm again.'));
      return;
    }
    mergeRequest.current = true;
    setError(null);
    setMergeBusy(true);
    try {
      const issued = await issueAccountMergeCode(currentUid);
      if (!mounted.current || getAuthUser()?.uid !== currentUid) return;
      if (mergeTargetUid(issued.code) !== currentUid) {
        setGeneratedMergeCode('');
        throw new Error('account changed; sign in again');
      }
      setGeneratedMergeCode(issued.code);
      setMergeCodeExpiresAt(Date.now() + issued.expiresInSeconds * 1000);
    } catch (e) {
      setError(authErrorText(e instanceof Error ? e.message : String(e), t));
    } finally {
      mergeRequest.current = false;
      setMergeBusy(false);
    }
  };

  const submitMerge = async () => {
    if (!confirmMerge || mergeRequest.current || !currentUid) return;
    if (getAuthUser()?.uid !== currentUid) {
      setConfirmMerge(false);
      setError(t('当前账号已更改，请重新登录并确认。', 'Your account changed. Sign in and confirm again.'));
      return;
    }
    mergeRequest.current = true;
    setError(null);
    setMergeBusy(true);
    try {
      const result = await mergeAccount(mergeCode.trim(), currentUid);
      if (!mounted.current || getAuthUser()?.uid !== currentUid) return;
      if (!(await applySession(result.token, result.user))) throw new Error('session storage failed');
      setConfirmMerge(false);
      setMergeMode(null);
      setMergeCode('');
      await reload();
    } catch (e) {
      setError(authErrorText(e instanceof Error ? e.message : String(e), t));
    } finally {
      mergeRequest.current = false;
      setMergeBusy(false);
    }
  };

  // Browser handoff: read the authenticated account before offering a single explicit action.
  if (requestedProvider) {
    if (!expectedLinkUid || linkAccountMismatch) return <p className="auth-error" role="alert">
      {expectedLinkUid
        ? t('浏览器账号与 App 不一致，请退出后登录 App 中的同一账号再绑定。', 'This browser account differs from the app. Sign out and sign in to the same account before linking.')
        : t('绑定请求无效，请返回 App 重新发起。', 'Invalid link request. Start again in the app.')}
    </p>;
    if (identityLoadFailed) return <div role="alert">
      <p className="auth-error">{t('无法读取账号信息，请重试或重新登录。', 'Could not load account details. Retry or sign in again.')}</p>
      <button type="button" className="auth-textbtn" onClick={() => void reload()}>{t('重试', 'Retry')}</button>
    </div>;
    if (!identities) return <div className="auth-loading" role="status"><Loader2 size={ICON} className="auth-spin" /></div>;
    const label = PROVIDER_LABEL[requestedProvider];
    const name = t(label.zh, label.en);
    const linked = identities.find(i => i.provider === requestedProvider);
    if (linked) return <div className="auth-flow" role="status">
      <h2 className="auth-title">{t(`${name} 已绑定`, `${name} linked`)}</h2>
      {requestedProvider === 'wca' && <strong>{linked.providerUid}</strong>}
      <p className="auth-hint">{t('请返回 CubeRoot App 查看绑定结果。', 'Return to the CubeRoot app to see your linked account.')}</p>
    </div>;
    const available = requestedProvider === 'wca' ? avail.wca : requestedProvider === 'google' ? googleOn
      : availableSocials.some(s => s.key === requestedProvider);
    const confirm = () => {
      if (getAuthUser()?.uid !== expectedLinkUid) {
        setError(t('当前账号已更改，请重新确认。', 'Your account changed. Confirm the account again.'));
        return;
      }
      if (requestedProvider === 'wca') linkWcaStart();
      else if (requestedProvider === 'google') void linkGoogleStart();
      else void linkSocialStart(requestedProvider);
    };
    return <div className="auth-flow">
      <p className="auth-hint">{t(`已核对 App 账号。确认后，将为上方账号绑定 ${name}。`, `This account matches your app. Confirm to link ${name} to the account above.`)}</p>
      {available ? <button type="button" className="auth-primary" data-mobile-account-link={requestedProvider}
        disabled={linkingGoogle || !!linkingSocial} onClick={confirm}>
        {t(`确认绑定 ${name}`, `Confirm linking ${name}`)}
      </button> : providers && <p role="alert" className="auth-error">{t(`${name} 绑定暂不可用，请稍后重试。`, `${name} linking is temporarily unavailable. Try again later.`)}</p>}
      {error && <p role="alert" className="auth-error">{error}</p>}
      {linkBrowserUrl && requestedProvider === 'alipay' && <a className="auth-textbtn" href={linkBrowserUrl}>
        {t('未打开支付宝？使用网页授权', 'Alipay did not open? Continue in the browser')}
      </a>}
      {linkingSocial && <button type="button" className="auth-textbtn" onClick={socialRedirect.cancel}>{t('取消等待', 'Cancel waiting')}</button>}
    </div>;
  }

  return (
    <>
      {expectedLinkUid !== undefined ? (
        <p className={linkAccountMismatch ? 'auth-error' : 'auth-hint'} role={linkAccountMismatch ? 'alert' : undefined}>
          {linkAccountMismatch
            ? t('浏览器账号与 App 不一致，请退出后登录 App 中的同一账号再绑定。', 'This browser account differs from the app. Sign out and sign in to the same account before linking.')
            : t('浏览器账号与 App 一致。请选择要绑定的登录方式。', 'This browser is signed in to the same account as the app. Choose the sign-in method to link.')}
        </p>
      ) : null}
      <MiniProgramLinkCodePanel emphasized={miniProgramLogin} />
      <div className="auth-idlist">
        {identityLoadFailed ? (
          <div role="alert">
            <p className="auth-error">{t('无法读取账号信息，请重试或重新登录。', 'Could not load account details. Retry or sign in again.')}</p>
            <button type="button" className="auth-textbtn" onClick={() => void reload()}>{t('重试', 'Retry')}</button>
          </div>
        ) : identities === null ? (
          <div className="auth-loading"><Loader2 size={ICON} className="auth-spin" /></div>
        ) : identities.length === 0 ? (
          <p className="auth-hint">{t('暂无已绑定的登录方式。', 'No linked login methods yet.')}</p>
        ) : (
          visibleAccountIdentities(identities).map((i) => {
            const lab = PROVIDER_LABEL[i.provider] ?? { zh: i.provider, en: i.provider };
            const key = `${i.provider}:${i.providerUid}`;
            const onlyOne = new Set(identities.map((row) => row.provider === 'douyin' ? 'douyin' : `${row.provider}:${row.providerUid}`)).size <= 1;
            // WCA ID / 邮箱 / 手机号对用户有意义,展示;三方(Google/支付宝/微信/QQ)的 uid 是不透明数字串,不展示。
            const showUid = i.provider === 'wca' || i.provider === 'email' || i.provider === 'phone';
            return (
              <div key={key} className="auth-idrow">
                <ProviderGlyph provider={i.provider} />
                <span className="auth-idprov">{lang === 'zh' ? lab.zh : lab.en}</span>
                {showUid && <span className="auth-iduid">{i.providerUid}</span>}
                {confirmKey === key ? (
                  <div className="auth-unlink-confirm">
                    <span className="auth-unlink-confirm-text">{t('确定解绑?', 'Unlink?')}</span>
                    <button
                      type="button"
                      className="auth-unlink-yes"
                      disabled={unlinking}
                      onClick={() => void doUnlink(i.provider, i.providerUid)}
                    >
                      {unlinking ? <Loader2 size={12} className="auth-spin" /> : t('确定', 'Yes')}
                    </button>
                    <button
                      type="button"
                      className="auth-unlink-no"
                      disabled={unlinking}
                      onClick={() => setConfirmKey(null)}
                    >
                      {t('取消', 'Cancel')}
                    </button>
                  </div>
                ) : (
                  <div className="auth-idactions">
                    {/* 换邮箱 / 手机号只能走这里:各只能有一个、唯一的登录方式又不许解绑,
                        「先解绑再绑定」对只有这一条的账号是死路。这个按钮原地换掉那条身份。
                        方式本身没开(如短信未配置)就别给入口 —— 点进去发码必 503。 */}
                    {(i.provider === 'email' || i.provider === 'phone') && avail[i.provider] && (
                      <button
                        type="button"
                        className="auth-link"
                        onClick={() => {
                          setLinking(null);
                          setReplacing((v) => (v === i.provider ? null : (i.provider as 'email' | 'phone')));
                        }}
                      >
                        {t('更换', 'Change')}
                      </button>
                    )}
                    <button
                      type="button"
                      className="auth-unlink"
                      disabled={onlyOne}
                      title={onlyOne ? t('不能解绑唯一的登录方式', 'Cannot unlink your only method') : undefined}
                      onClick={() => setConfirmKey(key)}
                    >
                      {t('解绑', 'Unlink')}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {error && <p className="auth-error">{error}</p>}

      {replacing && (
        <div className="auth-replace">
          <p className="auth-hint">
            {replacing === 'email'
              ? t('验证新邮箱后,原邮箱立即失效。', 'Once the new address is verified, the old one stops working immediately.')
              : t('验证新手机号后,原手机号立即失效。', 'Once the new number is verified, the old one stops working immediately.')}
          </p>
          <CodeFlow
            channel={replacing}
            mode="replace"
            onDone={() => { setReplacing(null); void reload(); }}
          />
        </div>
      )}

      {/* 「还能绑什么」在拿到已绑列表前无从谈起:identities 为 null 时 hasEmail/hasWca 全是
          false,会把已绑过的方式先闪一行再撤掉。等加载完再渲染整块。
          一个账号只能绑一个邮箱 / 一个手机号(0078 / 0103 偏唯一索引),已有就不给入口 ——
          否则和上面「邮箱 xxx@x 解绑」那行撞脸,看着像重复渲染;要换走上面的「更换」。 */}
      {identities !== null
        && ((avail.email && !hasEmail) || (avail.phone && !hasPhone) || !hasWca || (googleOn && !hasGoogle) || availableSocials.length > 0) && (
        <div className="auth-linklist">
          {avail.email && !hasEmail && (
            <div className="auth-idrow">
              <ProviderGlyph provider="email" />
              <span className="auth-idprov">{t('邮箱', 'Email')}</span>
              <div className="auth-idactions">
                <button type="button" className="auth-link" onClick={() => { setReplacing(null); setLinking(linking === 'email' ? null : 'email'); }}>
                  {t('绑定', 'Link')}
                </button>
              </div>
            </div>
          )}
          {avail.phone && !hasPhone && (
            <div className="auth-idrow">
              <ProviderGlyph provider="phone" />
              <span className="auth-idprov">{t('手机', 'Phone')}</span>
              <div className="auth-idactions">
                <button type="button" className="auth-link" onClick={() => { setReplacing(null); setLinking(linking === 'phone' ? null : 'phone'); }}>
                  {t('绑定', 'Link')}
                </button>
              </div>
            </div>
          )}
          {!hasWca && (
            <div className="auth-idrow">
              <ProviderGlyph provider="wca" />
              <span className="auth-idprov">WCA</span>
              <div className="auth-idactions">
                <button type="button" className="auth-link" data-mobile-account-link="wca" disabled={linkBlocked('wca')} onClick={linkWcaStart}>
                  {t('绑定', 'Link')}
                </button>
              </div>
            </div>
          )}
          {googleOn && !hasGoogle && (
            <div className="auth-idrow">
              <ProviderGlyph provider="google" />
              <span className="auth-idprov">Google</span>
              <div className="auth-idactions">
                <button type="button" className="auth-link" data-mobile-account-link="google" disabled={linkingGoogle || linkBlocked('google')} onClick={() => void linkGoogleStart()}>
                  {linkingGoogle ? <Loader2 size={12} className="auth-spin" /> : t('绑定', 'Link')}
                </button>
              </div>
            </div>
          )}
          {availableSocials.map((s) => (
            <div key={s.key} className="auth-idrow">
              <ProviderGlyph provider={s.key} />
              <span className="auth-idprov">{t(s.name.zh, s.name.en)}</span>
              <div className="auth-idactions">
                <button type="button" className="auth-link" data-mobile-account-link={s.key} disabled={linkingSocial === s.key || linkBlocked(s.key)} onClick={() => void linkSocialStart(s.key)}>
                  {linkingSocial === s.key ? <Loader2 size={12} className="auth-spin" /> : t('绑定', 'Link')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {linkBrowserUrl && !linkAccountMismatch && !boundProviders.has('alipay') && <a className="auth-textbtn" href={linkBrowserUrl}>
        {t('未打开支付宝？使用网页授权', 'Alipay did not open? Continue in the browser')}
      </a>}
      {linkingSocial && <button type="button" className="auth-textbtn" onClick={socialRedirect.cancel}>{t('取消等待', 'Cancel waiting')}</button>}
      {linking && (
        <CodeFlow channel={linking} mode="link" onDone={() => { setLinking(null); void reload(); }} />
      )}

      {hasEmail && (
        <div className="auth-linklist">
          <div className="auth-idrow">
            <ProviderGlyph provider="password" />
            <span className="auth-idprov">{t('密码', 'Password')}</span>
            <div className="auth-idactions">
              <button
                type="button"
                className="auth-link"
                onClick={() => setPwAction((a) => (a === 'set' ? null : 'set'))}
              >
                {hasPassword ? t('修改', 'Change') : t('设置', 'Set')}
              </button>
              {hasPassword && (
                <button
                  type="button"
                  className="auth-unlink"
                  onClick={() => setPwAction((a) => (a === 'remove' ? null : 'remove'))}
                >
                  {t('移除', 'Remove')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {pwAction === 'set' && (
        <SetPasswordForm
          username={primaryHandle(identities ?? [], currentUid)}
          needCurrent={hasPassword && !canReset}
          label={hasPassword ? t('新密码', 'New password') : t('设置密码', 'Set password')}
          onDone={() => { setPwAction(null); void reload(); }}
        />
      )}
      {pwAction === 'remove' && (
        <RemovePasswordForm
          username={primaryHandle(identities ?? [], currentUid)}
          needCurrent={!canRemove}
          onDone={() => { setPwAction(null); void reload(); }}
          onCancel={() => setPwAction(null)}
        />
      )}

      <div className="auth-linklist">
        <MoreToggle
          type="button"
          className="auth-idrow auth-merge-trigger"
          disabled={mergeBusy}
          expanded={Boolean(mergeMode)}
          onClick={() => { setMergeMode((mode) => mode ? null : 'keep'); setConfirmMerge(false); }}
        >
          <span className="auth-idicon"><Merge size={ICON} /></span>
          <span className="auth-idprov">{t('合并账号', 'Merge accounts')}</span>
        </MoreToggle>
      </div>
      {mergeMode && (
        <div className="auth-flow">
          <p className="auth-hint">{t(`当前账号：ID ${currentUid ?? ''}`, `Current account: ID ${currentUid ?? ''}`)}</p>
          <p className="auth-hint">
            {t('合并后不能撤销。登录方式和个人数据会进入保留账号；遇到重复或归属不明确的数据会停止,不会改动任何账号。',
              'Merging cannot be undone. Sign-in methods and personal data move to the kept account; conflicts stop the merge without changing either account.')}
          </p>
          <select
            disabled={mergeBusy}
            value={String(mergeMode === 'keep')}
            onChange={event => { const keep = event.currentTarget.value === 'true'; if (!mergeBusy) { setMergeMode(keep ? 'keep' : 'move'); setConfirmMerge(false); } }}
            aria-label={t('选择合并方向', 'Choose merge direction')}
            className="native-select"
          >
            <option value="true">{t('保留当前账号', 'Keep this account')}</option>
            <option value="false">{t('保留另一个账号', 'Keep the other account')}</option>
          </select>
          {mergeMode === 'keep' ? (
            <>
              <p className="auth-hint">{t('生成合并码,再登录另一个账号输入。合并后保留当前账号。', 'Generate a code, then sign in to the other account and enter it. This account will be kept.')}</p>
              <p className="auth-hint">{t('合并码有效期 10 分钟，只能使用一次。请勿向他人分享；小程序登录请使用上面的登录码。', 'The merge code lasts 10 minutes and works once. Do not share it. To sign in to the Mini Program, use the sign-in code above.')}</p>
              {generatedMergeCode && <input className="auth-input" readOnly value={generatedMergeCode} aria-label={t('合并码', 'Merge code')} />}
              <button type="button" className="auth-primary" disabled={mergeBusy} onClick={() => void generateMergeCode()}>
                {mergeBusy ? <Loader2 size={ICON} className="auth-spin" /> : t('生成合并码', 'Generate merge code')}
              </button>
            </>
          ) : (
            <>
              <p className="auth-hint">{t('输入保留账号生成的合并码。确认后当前账号会并入对方。', 'Enter the code generated by the account you want to keep. This account will be merged into it.')}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input className="auth-input" style={{ minWidth: 0 }} disabled={mergeBusy} value={mergeCode} onChange={(event) => { setMergeCode(event.target.value); setConfirmMerge(false); }} placeholder="330-123456" autoComplete="off" aria-label={t('合并码', 'Merge code')} />
                  {mergeCode && !mergeBusy && <ClearButton variant="standalone" onClick={() => { setMergeCode(''); setConfirmMerge(false); }} />}
                </div>
              {confirmMerge ? <>
                <p className="auth-error" role="alert">{targetUid !== null
                  ? t(`当前账号 ID ${currentUid ?? ''} 将并入账号 ID ${targetUid}。确认后不可撤销。`, `Account ID ${currentUid ?? ''} will be merged into account ID ${targetUid}. This cannot be undone.`)
                  : t(`当前账号 ID ${currentUid ?? ''} 将并入合并码指定的账号。确认后不可撤销。`, `Account ID ${currentUid ?? ''} will be merged into the account specified by the merge code. This cannot be undone.`)}</p>
                <button type="button" className="auth-primary" disabled={mergeBusy || !mergeCode.trim()} onClick={() => void submitMerge()}>{mergeBusy ? <Loader2 size={ICON} className="auth-spin" /> : t('确认不可撤销的合并', 'Confirm irreversible merge')}</button>
                <button type="button" className="auth-textbtn" disabled={mergeBusy} onClick={() => setConfirmMerge(false)}>{t('取消', 'Cancel')}</button>
              </> : <button type="button" className="auth-primary" disabled={mergeBusy || !mergeCode.trim()} onClick={() => setConfirmMerge(true)}>{t('检查合并方向', 'Review merge direction')}</button>}
            </>
          )}
        </div>
      )}
    </>
  );
}

/**
 * 注销账号。**独立一屏**,不是账号面板底部的一个红按钮 —— 这件事不可撤销,要先把「删什么、
 * 留什么」摊开讲清楚,再问一次确认;塞在面板末尾的按钮会被顺手点掉。入口在账号设置最底部
 * (一条不起眼的文字按钮),链到 /account?view=delete,所以这一屏也能被中键新开、后退退出。
 *
 * 确认方式是照抄主标识(邮箱 / 手机 / WCA ID)而不是弹个「确定吗」:后者点两下就过了,
 * 前者要求人先认一眼这是哪个账号 —— 多账号的人最容易在这里删错。
 */
export function DeleteAccountPanel({ backHref }: { backHref: string }) {
  const user = useAuthUser();
  const t = useT();
  const [deletedUid, setDeletedUid] = useState<number | null>(null);
  if (deletedUid !== null && (!user || user.uid === deletedUid)) {
    return (
      <>
        <h2 className="auth-title">{t('账号已注销', 'Account deleted')}</h2>
        <div className="auth-flow">
          <p className="auth-lead">
            {t('你的账号和私有数据已经删除,登录方式即刻失效。感谢一路同行。',
              'Your account and private data are gone, and your sign-in methods no longer work. Thanks for having been here.')}
          </p>
          <AppLink href="/" className="auth-textbtn"><span aria-hidden="true">←</span> <span className="sr-only">{t('返回首页', 'Back to home')}</span></AppLink>
        </div>
      </>
    );
  }

  return <DeleteAccountForm key={user?.uid ?? user?.wcaId} uid={user?.uid} backHref={backHref} onDeleted={setDeletedUid} />;
}

function DeleteAccountForm({ uid, backHref, onDeleted }: { uid?: number; backHref: string; onDeleted: (uid: number) => void }) {
  const t = useT();
  const logout = authActions.logout;
  const [handle, setHandle] = useState<string | null>(null);
  const [hasPassword, setHasPassword] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [renewalBlocked, setRenewalBlocked] = useState(false);

  useEffect(() => {
    let live = true;
    void fetchIdentities().then((acct) => {
      if (!live) return;
      setHandle(primaryHandle(acct.identities, uid));
      setHasPassword(acct.hasPassword);
    }).catch(() => { if (live) setHandle(''); });
    return () => { live = false; };
  }, [uid]);

  // 大小写折叠比对,与服务端同一判据 —— 邮箱按小写存、WCA ID 全大写,照抄时对不上很常见。
  const matched = !!handle && confirm.trim().toLowerCase() === handle.toLowerCase();

  const submit = useCallback(async (password: string) => {
    if (!uid || !matched || busy || getAuthUser()?.uid !== uid) return;
    setError(null);
    setRenewalBlocked(false);
    setBusy(true);
    try {
      await deleteAccount(confirm.trim(), hasPassword ? password : undefined);
      if (getAuthUser()?.uid !== uid) return;
      onDeleted(uid);
      logout();       // 账号已经没了,本地会话立刻清掉,别留一个指向空账号的 token
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setError(authErrorText(message, t));
      setRenewalBlocked(message.toLowerCase().includes('cancel automatic renewal before deleting account'));
      setBusy(false);
    }
  }, [uid, matched, busy, confirm, hasPassword, logout, onDeleted, t]);


  return (
    <>
      <h2 className="auth-title">{t('注销账号', 'Delete account')}</h2>
      <div className="auth-flow">
        <p className="auth-lead">
          {t('注销立即生效,无法撤销,也没有恢复期。', 'Deletion takes effect immediately. It cannot be undone, and there is no grace period.')}
        </p>

        <p className="auth-dl-head">{t('永久删除', 'Permanently deleted')}</p>
        <ul className="auth-dl">
          <li>{t('与其他用户的整段好友聊天记录及双方相关提醒；对方已复制的内容不受影响', 'Entire friend conversations and their notifications for both participants; copies already made by others are unaffected')}</li>
          <li>{t('登录方式(邮箱 / 手机 / WCA / 第三方绑定)', 'Sign-in methods (email / phone / WCA / third-party links)')}</li>
          <li>{t('计时器云备份、训练成绩、公式掌握与记忆进度', 'Timer backups, training results, algorithm mastery and review progress')}</li>
          <li>{t('关注的比赛、打乱标记、画板作品', 'Followed competitions, scramble marks, drawings')}</li>
          <li>{t('通知与反馈会话', 'Notifications and feedback threads')}</li>
          <li>{t('私享 / 不公开列出的复盘', 'Private and unlisted reconstructions')}</li>
        </ul>

        <p className="auth-dl-head">{t('留在站上,但不再关联到你', 'Stays on the site, no longer tied to you')}</p>
        <ul className="auth-dl">
          <li>{t('论坛主题与回帖、评论、公式提交', 'Forum threads and replies, comments, algorithm submissions')}</li>
          <li>{t('已公开的复盘', 'Public reconstructions')}</li>
        </ul>
        <p className="auth-hint">
          {t('作者位会显示为「已注销用户」,不再带你的 WCA ID 或邮箱 —— 这样别人的讨论不会断链、公开复盘的链接也不会失效。如有付费订单,交易记录会作为对账凭证保留。',
            'These keep an author slot reading “Deleted user”, with no WCA ID or email attached — so other people’s discussions stay intact and public reconstruction links keep working. Any purchase records are kept for accounting.')}
        </p>

        <p className="auth-hint">{t('如果你通过 Apple 或 Google Play 订阅会员，请先在对应商店的订阅管理中取消自动续费。注销 CubeRoot 账号不会取消商店订阅，注销后的购买记录也不能恢复到新账号。', 'If you subscribe through Apple or Google Play, cancel auto-renewal in that store first. Deleting your CubeRoot account does not cancel store subscriptions, and purchases cannot be restored to a new account after deletion.')}</p>
        {handle === null ? (
          <div className="auth-loading"><Loader2 size={ICON} className="auth-spin" /></div>
        ) : handle === '' ? (
          /* 身份列表没拉到(会话过期 / 接口不通)。这时不能渲染确认框:比对串是空的,按钮
             永远点不亮,人只会以为自己抄错了。说清楚为什么,别给一个死掉的表单。 */
          <p className="auth-error">
            {t('读不到账号信息,请刷新页面后重试。', 'Could not load your account details — reload the page and try again.')}
          </p>
        ) : (
          <>
            <label className="auth-label">
              {t('输入 ', 'Type ')}<span className="auth-sample">{handle}</span>{t(' 以确认', ' to confirm')}
            </label>
            <input
              className="auth-input"
              value={confirm}
              autoFocus
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setConfirm(e.target.value)}
            />
            <form method="post" className="auth-flow" onSubmit={(event) => {
              event.preventDefault();
              void submit(String(new FormData(event.currentTarget).get('password') ?? ''));
            }}>
              {hasPassword && (
                <>
                  <CredentialUsername value={handle} />
                  <label className="auth-label">{t('当前密码', 'Current password')}</label>
                  <PasswordInput
                    className="auth-input"
                    value={pw}
                    onChange={setPw}
                    autoComplete="current-password"
                    required
                  />
                </>
              )}
              {error && <p className="auth-error">{error}</p>}
              {renewalBlocked && (
                <AppLink href="/membership/subscription" className="auth-textbtn" prefetch={false}>
                  {t('管理并取消自动续费', 'Manage and cancel automatic renewal')}
                </AppLink>
              )}
              <button
                type="submit"
                className="auth-danger"
                disabled={busy || !matched}
              >
                {busy ? <Loader2 size={ICON} className="auth-spin" /> : null}
                {t('永久注销账号', 'Permanently delete my account')}
              </button>
            </form>
            <AppLink href={backHref} className="auth-textbtn" prefetch={false}>{t('取消', 'Cancel')}</AppLink>
          </>
        )}
      </div>
    </>
  );
}
