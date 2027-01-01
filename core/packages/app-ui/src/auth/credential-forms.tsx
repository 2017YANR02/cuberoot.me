import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { ClearButton } from '@cuberoot/timer-ui/clear-button';
import LiquidGlassChips from '@cuberoot/timer-ui/liquid-glass-chips';
import type { WebSession, WebSessionUser } from '@cuberoot/shared/auth/web-session';
import { CredentialUsername, PasswordInput } from './PasswordInput';
import { authErrorText } from './account-errors';

export type AccountTranslate = (zh: string, en: string) => string;
export interface SignedIn { isNew?: boolean; hasWca?: boolean }
type OnSignedIn = (info?: SignedIn) => void;
type CredentialResult = WebSession & { isNew?: boolean };

export interface CredentialFormPort {
  sendEmailCode(email: string): Promise<unknown>;
  verifyEmailCode(email: string, code: string, options: { existingOnly?: boolean; signal: AbortSignal }): Promise<CredentialResult>;
  sendPhoneCode(phone: string): Promise<unknown>;
  verifyPhoneCode(phone: string, code: string, options: { signal: AbortSignal }): Promise<CredentialResult>;
  sendPhonePasswordResetCode(phone: string): Promise<unknown>;
  verifyPhonePasswordResetCode(phone: string, code: string, signal: AbortSignal): Promise<CredentialResult>;
  loginPassword(email: string, password: string, signal: AbortSignal): Promise<CredentialResult>;
  applySession(token: string, user: WebSessionUser, signal: AbortSignal): Promise<boolean>;
  passwordLoginEmail?(): Promise<string | undefined>;
  rememberPassword?(username: string, password: string): void;
  apiSetPassword(password: string, currentPassword?: string): Promise<unknown>;
  handleChoice(error: unknown, signal: AbortSignal): Promise<boolean>;
  manage?: {
    send(channel: Channel, target: string): Promise<unknown>;
    verify(channel: Channel, mode: 'link' | 'replace', target: string, code: string): Promise<unknown>;
  };
}

const CredentialFormsContext = createContext<{ t: AccountTranslate; port: CredentialFormPort; autoFocus: boolean } | null>(null);

export function CredentialFormsProvider({ t, port, autoFocus = true, children }: {
  t: AccountTranslate; port: CredentialFormPort; autoFocus?: boolean; children: ReactNode;
}) {
  return <CredentialFormsContext.Provider value={{ t, port, autoFocus }}>{children}</CredentialFormsContext.Provider>;
}

function useCredentialForms() {
  const context = useContext(CredentialFormsContext);
  if (!context) throw new Error('Credential forms require a sign-in port');
  return context;
}

const ICON = 16;
const CODE_LEN = 6;
type Channel = 'email' | 'phone';
type RememberedLogin = Channel | 'username';

// A convenience hint only: never store passwords, codes or authorization here.
function readRememberedLogin(channel: RememberedLogin): string {
  try { return localStorage.getItem('cuberoot_login_' + channel) ?? ''; }
  catch { return ''; }
}
function rememberLogin(channel: RememberedLogin, value: string): void {
  try {
    const key = 'cuberoot_login_' + channel;
    if (value.trim()) localStorage.setItem(key, value.trim());
    else localStorage.removeItem(key);
  } catch { /* Remembering an account is optional; sign-in still succeeds. */ }
}

/** Apple 风格分格验证码输入:6 个格子 + 高亮当前格 + 跳动光标。一个透明原生 input 承接
 *  键盘/粘贴/iOS 短信自动填充(autocomplete=one-time-code),格子只做展示、始终左到右填。 */
function CodeCells({ value, onChange, disabled }: {
  value: string; onChange: (v: string) => void; disabled?: boolean;
}) {
  const { t, autoFocus } = useCredentialForms();
  const ref = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const toEnd = () => { const el = ref.current; if (el) el.setSelectionRange(el.value.length, el.value.length); };
  return (
    <div className="auth-otp" onMouseDown={(e) => { e.preventDefault(); ref.current?.focus(); toEnd(); }}>
      <input
        ref={ref}
        className="auth-otp-native"
        name="one-time-code"
        enterKeyHint="done"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d*"
        maxLength={CODE_LEN}
        value={value}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-label={t('验证码', 'Verification code')}
        onFocus={() => { setFocused(true); toEnd(); }}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, CODE_LEN))}
      />
      {Array.from({ length: CODE_LEN }).map((_, i) => {
        const active = focused && (i === value.length || (value.length === CODE_LEN && i === CODE_LEN - 1));
        return (
          <div key={i} className={`auth-otp-cell${value[i] ? ' is-filled' : ''}`}>
            {value[i] ? <span>{value[i]}</span> : active ? <span className="auth-otp-caret" /> : null}
          </div>
        );
      })}
    </div>
  );
}

/**
 * 邮箱/手机验证码流程(发码 → 输码 → 校验)。
 *   login    验证后登录
 *   link     绑到当前账号
 *   replace  换掉当前账号已有的那条(邮箱 / 手机号)—— 发码与 link 同一条链路,只有最后落库不同
 *   reset    手机走专用重置授权，邮箱只验证已有账号
 */
export function CodeFlow({ channel, mode, onDone, identifier, hint, allowBoth, toPassword }: {
  channel: Channel; mode: 'login' | 'link' | 'replace' | 'reset'; onDone: OnSignedIn;
  identifier?: { value: string; change: (value: string) => void };
  hint?: string;
  allowBoth?: boolean;
  toPassword?: () => void;
}) {
  const { t, port, autoFocus } = useCredentialForms();
  const targetId = useId();
  const [localTarget, setLocalTarget] = useState('');
  const target = identifier?.value ?? localTarget;
  const setTarget = identifier?.change ?? setLocalTarget;
  const controlled = !!identifier;
  useEffect(() => {
    if (!controlled && (mode === 'login' || mode === 'reset')) setLocalTarget(readRememberedLogin(channel));
  }, [channel, mode, controlled]);
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'input' | 'code'>('input');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const verification = useRef<AbortController | null>(null);
  useEffect(() => () => { verification.current?.abort(); }, []);

  const label = channel === 'email' ? t('邮箱', 'Email') : t('手机号', 'Phone');
  const placeholder = allowBoth ? t('手机号或邮箱', 'Phone number or email')
    : channel === 'phone' ? t('11 位手机号', '11-digit mobile number') : undefined;
  const showPrefix = channel === 'phone' && !/^\s*\+/.test(target);
  const emailSignIn = channel === 'email' && (mode === 'login' || mode === 'reset');

  const send = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === 'link' || mode === 'replace') {
        if (!port.manage) throw new Error('account service unavailable');
        await port.manage.send(channel, target);
      } else if (mode === 'reset' && channel === 'phone') {
        await port.sendPhonePasswordResetCode(target);
      } else {
        channel === 'email' ? await port.sendEmailCode(target) : await port.sendPhoneCode(target);
      }
      setStep('code');
    } catch (e) {
      setError(authErrorText(e instanceof Error ? e.message : String(e), t));
    } finally {
      setBusy(false);
    }
  }, [channel, mode, target, port, t]);

  const verify = useCallback(async () => {
    if (verification.current) return;
    const controller = new AbortController();
    verification.current = controller;
    setError(null);
    setBusy(true);
    try {
      if (mode === 'replace') {
        if (!port.manage) throw new Error('account service unavailable');
        await port.manage.verify(channel, 'replace', target, code);
        if (!controller.signal.aborted) onDone();
      } else if (mode === 'link') {
        if (!port.manage) throw new Error('account service unavailable');
        await port.manage.verify(channel, 'link', target, code);
        if (!controller.signal.aborted) onDone();
      } else if (mode === 'reset') {
        const r = channel === 'phone'
          ? await port.verifyPhonePasswordResetCode(target, code, controller.signal)
          : await port.verifyEmailCode(target, code, { existingOnly: true, signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!(await port.applySession(r.token, r.user, controller.signal))) throw new Error('session storage failed');
        rememberLogin(channel, target);
        onDone();
      } else {
        const r = channel === 'email' ? await port.verifyEmailCode(target, code, { signal: controller.signal }) : await port.verifyPhoneCode(target, code, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!(await port.applySession(r.token, r.user, controller.signal))) throw new Error('session storage failed');
        rememberLogin(channel, target);
        onDone({ isNew: r.isNew, hasWca: !!r.user.wcaId });
      }
    } catch (e) {
      if (controller.signal.aborted) return;
      if (mode === 'login') {
        try { if (await port.handleChoice(e, controller.signal)) return; }
        catch (storageError) { setError(authErrorText(String(storageError), t)); return; }
      }
      setError(authErrorText(e instanceof Error ? e.message : String(e), t));
    } finally {
      if (verification.current === controller) verification.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }, [channel, mode, target, code, onDone, port, t]);

  // 满 6 位自动提交(Apple 风格,免点按钮);验证失败后 code 不变不会重复触发。
  useEffect(() => {
    if (step === 'code' && code.length === CODE_LEN && !busy) void verify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, step]);

  const input = (
    <input
      id={targetId}
      aria-label={allowBoth ? label : undefined}
      className="auth-input"
      type={allowBoth ? 'text' : channel === 'email' ? 'email' : 'tel'}
      value={target}
      readOnly={busy}
      autoComplete={allowBoth ? 'username' : channel === 'email' ? 'email' : 'tel-national'}
      inputMode={allowBoth || channel === 'email' ? 'email' : 'tel'}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      autoFocus={autoFocus}
      placeholder={placeholder}
      onChange={(e) => { setError(null); setTarget(e.target.value); }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229 && target && !busy) void send();
      }}
    />
  );

  return (
    <div className="auth-flow">
      {step === 'input' ? (
        <>
          {!allowBoth && <label className="auth-label auth-identifier-label" htmlFor={targetId}>{label}</label>}
          <div className={showPrefix ? 'auth-clearfield auth-phonefield' : 'auth-clearfield'}>
            {showPrefix && <span className="auth-phoneprefix">+86</span>}
            {input}
            {target && !busy && <ClearButton ariaLabel={t('清除并忘记账号', 'Clear and forget account')} onClick={() => {
              setTarget('');
              setError(null);
              if (mode === 'login' || mode === 'reset') rememberLogin(channel, '');
            }} />}
          </div>
          {hint && <p className="auth-field-hint">{hint}</p>}
          {error && <p className="auth-error">{error}</p>}
          <button className="auth-primary" disabled={!target || busy} onClick={() => void send()}>
            {busy ? <Loader2 size={ICON} className="auth-spin" /> : null}
            {t('发送验证码', 'Send code')}
          </button>
          {toPassword && (
            <button type="button" className="auth-textbtn auth-footer-action" onClick={toPassword}>
              {mode === 'reset' ? t('返回密码登录', 'Back to password sign-in') : t('用密码登录', 'Sign in with a password')}
            </button>
          )}
        </>
      ) : (
        <>
          {emailSignIn
            ? <p className="auth-hint">{t(`验证码已发送至 ${target}`, `We sent a code to ${target}`)}</p>
            : <label className="auth-label">{t('验证码', 'Verification code')}&ensp;{target}</label>}
          <CodeCells value={code} onChange={setCode} disabled={busy} />
          {error && <p className="auth-error">{error}</p>}
          <button className="auth-primary" disabled={code.length !== CODE_LEN || busy} onClick={() => void verify()}>
            {busy ? <Loader2 size={ICON} className="auth-spin" /> : null}
            {mode === 'login' ? t('登录', 'Sign in') : mode === 'replace' ? t('更换', 'Change') : mode === 'reset' ? t('继续', 'Continue') : t('绑定', 'Link')}
          </button>
          <button type="button" className={emailSignIn ? 'auth-textbtn auth-footer-action' : 'auth-textbtn'} disabled={busy} onClick={() => { setStep('input'); setCode(''); setError(null); }}>
            {channel === 'phone' ? t('改用其他手机号', 'Use a different number') : emailSignIn ? t('返回填写邮箱', 'Back to email entry') : t('改用其他邮箱', 'Use a different email address')}
          </button>
        </>
      )}
    </div>
  );
}

/** 邮箱 + 密码登录(受控 email;仅登录已设密码的账号,未设密码走验证码 + 账号面板设密码)。 */
// 密码登录只对「已注册且已设密码」的账号成立 → 永远不是新注册,onDone 不带 info。
function EmailPasswordFlow({ email, setEmail, onDone, toCode, onForgot, usernameOnly = false }: {
  email: string; setEmail: (v: string) => void; onDone: OnSignedIn; toCode?: () => void; onForgot?: () => void;
  usernameOnly?: boolean;
}) {
  const { t, port, autoFocus } = useCredentialForms();
  const emailId = useId();
  const passwordId = useId();
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rememberAs = usernameOnly ? 'username' : 'email';

  const verification = useRef<AbortController | null>(null);
  useEffect(() => () => { verification.current?.abort(); }, []);
  const submit = useCallback(async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('username') ?? '').trim();
    const pw = String(fields.get('password') ?? '');
    if (!email || !pw || verification.current) return;
    const controller = new AbortController();
    verification.current = controller;
    setError(null);
    setBusy(true);
    try {
      const r = await port.loginPassword(email, pw, controller.signal);
      if (controller.signal.aborted) return;
      if (!(await port.applySession(r.token, r.user, controller.signal))) throw new Error('session storage failed');
      rememberLogin(rememberAs, email);
      port.rememberPassword?.(email, pw);
      onDone();
    } catch (e) {
      if (!controller.signal.aborted) setError(authErrorText(e instanceof Error ? e.message : String(e), t));
    } finally {
      if (verification.current === controller) verification.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onDone, port, rememberAs, t]);

  return (
    <form method="post" className="auth-flow" onSubmit={submit}>
      <label className="auth-label auth-identifier-label" htmlFor={emailId}>{usernameOnly ? t('账号', 'Username') : t('邮箱', 'Email')}</label>
      <div className="auth-clearfield">
        <input
          name="username"
          required
          id={emailId}
          className="auth-input"
          type={usernameOnly ? 'text' : 'email'}
          style={{ minWidth: 0 }}
          value={email}
          autoFocus={autoFocus}
          autoComplete="username"
          inputMode={usernameOnly ? undefined : 'email'}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => setEmail(e.target.value)}
        />
        {email && !busy && <ClearButton ariaLabel={t('清除并忘记账号', 'Clear and forget account')} onClick={() => { setEmail(''); rememberLogin(rememberAs, ''); }} />}
      </div>
      <div className="auth-label-row">
        <label className="auth-label auth-identifier-label" htmlFor={passwordId}>{t('密码', 'Password')}</label>
        {onForgot && (
          <button type="button" className="auth-inline-link" onClick={onForgot}>
            {t('忘记密码？', 'Forgot your password?')}
          </button>
        )}
      </div>
      <PasswordInput t={t}
        id={passwordId}
        className="auth-input"
        value={pw}
        onChange={setPw}
        autoComplete="current-password"
        placeholder={t('密码', 'Password')}
        required
      />
      {error && <p className="auth-error">{error}</p>}
      <button className="auth-primary" type="submit" disabled={busy}>
        {busy ? <Loader2 size={ICON} className="auth-spin" /> : null}
        {t('登录', 'Sign in')}
      </button>
      {toCode && (
        <button type="button" className="auth-textbtn auth-footer-action" onClick={toCode}>
          {t('用邮箱验证码登录', 'Sign in with a code')}
        </button>
      )}
    </form>
  );
}

interface RecoveryNavigation {
  recovering: boolean;
  onRecoveryChange: (open: boolean) => void;
}

function PasswordRecovery({ channel, username, onDone, children }: {
  channel: Channel; username: string; onDone: OnSignedIn; children: (onVerified: () => void) => ReactNode;
}) {
  const { t, port } = useCredentialForms();
  const [verified, setVerified] = useState(false);
  const [loginEmail, setLoginEmail] = useState<string>();
  useEffect(() => {
    if (!verified || channel !== 'phone' || !port.passwordLoginEmail) return;
    let active = true;
    void port.passwordLoginEmail().then(email => { if (active) setLoginEmail(email); }).catch(() => {});
    return () => { active = false; };
  }, [verified, channel, port]);
  if (!verified) return children(() => setVerified(true));
  return <div className="auth-flow">
    <p className="auth-hint">{channel === 'email'
      ? t('邮箱已验证。设置一个新密码，下次即可用它登录。', 'Email verified. Set a new password to sign in with next time.')
      : t('手机号已验证。现在可以为账号设置新密码。', 'Phone number verified. You can now set a new account password.')}</p>
    <SetPasswordForm username={channel === 'email' ? username : loginEmail} needCurrent={false} label={t('新密码', 'New password')} onDone={onDone} />
    {channel === 'email' && <button className="auth-textbtn" onClick={() => onDone()}>{t('跳过', 'Skip')}</button>}
  </div>;
}

// 数字也能作为邮箱前缀，后续输入 @ 时始终按邮箱处理。保留原文和光标，格式校验交给对应通道。
function loginChannel(value: string, current: Channel): Channel {
  const text = value.trim();
  if (!text || text === '+') return current;
  return /^\+?[\d\s()-]+$/.test(text) ? 'phone' : 'email';
}

/**
 * 设置 / 修改 / 重置密码。needCurrent 决定要不要先验旧密码 —— 与后端同一条规矩:
 * 已有密码要改 → 要旧密码;首次设置、或本次会话刚验过邮箱(忘记密码) → 不要。
 */
export function SetPasswordForm({ username, needCurrent, label, onDone }: {
  username?: string; needCurrent: boolean; label: string; onDone: () => void;
}) {
  const { t, port, autoFocus } = useCredentialForms();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const mounted = useRef(false);
  const completionTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      window.clearTimeout(completionTimer.current);
    };
  }, []);

  const submit = useCallback(async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const current = String(fields.get('password') ?? '');
    const next = String(fields.get('newPassword') ?? '');
    const confirm = String(fields.get('confirmPassword') ?? '');
    setError(null);
    if (next.length < 8) { setError(t('密码至少 8 位', 'Password must be at least 8 characters')); return; }
    if (next !== confirm) { setError(t('两次输入的密码不一致', 'Passwords do not match')); return; }
    setBusy(true);
    try {
      await port.apiSetPassword(next, needCurrent ? current : undefined);
      if (!mounted.current) return;
      if (username) port.rememberPassword?.(username, next);
      setDone(true);
      completionTimer.current = window.setTimeout(onDone, 800);
    } catch (e) {
      if (!mounted.current) return;
      setError(authErrorText(e instanceof Error ? e.message : String(e), t));
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, username, needCurrent, onDone, port, t]);

  if (done) {
    return <div className="auth-flow auth-pwform"><p className="auth-hint">{t('密码已保存。', 'Password saved.')}</p></div>;
  }
  return (
    <form method="post" className="auth-flow auth-pwform" onSubmit={submit}>
      {username && <CredentialUsername value={username} />}
      {needCurrent && (
        <>
          <label className="auth-label">{t('当前密码', 'Current password')}</label>
          <PasswordInput t={t} className="auth-input" required value={current} onChange={setCurrent} autoComplete="current-password" autoFocus={autoFocus} />
        </>
      )}
      <label className="auth-label">{label}</label>
      <PasswordInput t={t}
        className="auth-input"
        name="newPassword"
        required
        value={next}
        onChange={setNext}
        autoComplete="new-password"
        autoFocus={autoFocus && !needCurrent}
        placeholder={t('至少 8 位', 'At least 8 characters')}
      />
      <label className="auth-label">{t('确认密码', 'Confirm password')}</label>
      <PasswordInput t={t}
        className="auth-input"
        name="confirmPassword"
        required
        value={confirm}
        onChange={setConfirm}
        autoComplete="new-password"
      />
      {error && <p className="auth-error">{error}</p>}
      <button
        className="auth-primary"
        type="submit"
        disabled={busy}
      >
        {busy ? <Loader2 size={ICON} className="auth-spin" /> : null}
        {t('保存', 'Save')}
      </button>
    </form>
  );
}

export function FirstPartyLogin({ email, phone, onDone, usernameOnly = false, ...recovery }: RecoveryNavigation & {
  email: boolean; phone: boolean; onDone: OnSignedIn; usernameOnly?: boolean;
}) {
  const { t } = useCredentialForms();
  const [entry, setEntry] = useState<{ kind: RememberedLogin; value: string }>();
  const [password, setPassword] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const channel = phone && (!email || entry?.kind !== 'email') ? 'phone' : 'email';
  const kind = usernameOnly ? 'username' : channel;
  const target = entry?.kind === kind ? entry.value : '';
  const setTarget = (value: string) => setEntry({ kind, value });
  // 登录方式配置可能晚于首次输入返回。只在还没有该方式的输入时读取记住的账号。
  useEffect(() => {
    if (entry?.kind !== kind) setEntry({ kind, value: readRememberedLogin(kind) });
  }, [entry?.kind, kind]);
  if (usernameOnly) return <EmailPasswordFlow email={target} setEmail={setTarget} onDone={onDone} usernameOnly />;
  if (!email && !phone) return null;

  const allowBoth = email && phone;
  const regionHint = channel === 'phone' ? t('目前仅支持中国大陆手机号 (+86)', 'Mainland China (+86) numbers only for now.') : undefined;
  const identifier = {
    value: target,
    change(value: string) {
      setEntry({ kind: allowBoth ? loginChannel(value, channel) : channel, value });
    },
  };
  function selectChannel(next: Channel) {
    if (next === channel) return;
    setEntry({ kind: next, value: readRememberedLogin(next) });
    setPassword(recovery.recovering && next === 'email');
    // 手动切换时丢弃上一次的验证码和待处理请求，自动识别时保留输入框。
    setAttempt(n => n + 1);
  }

  return (
    <>
      {allowBoth && (
        <div className="auth-channel-bar">
          <LiquidGlassChips<Channel>
            value={channel}
            onChange={selectChannel}
            ariaLabel={recovery.recovering ? t('找回密码方式', 'Password recovery method') : t('登录方式', 'Sign-in method')}
            className="auth-channel-switch"
            items={[
              { value: 'phone', label: t('手机号', 'Phone') },
              { value: 'email', label: t('邮箱', 'Email') },
            ]}
          />
        </div>
      )}
      {recovery.recovering ? (
        <PasswordRecovery key={channel} username={target} channel={channel} onDone={onDone}>{onVerified => (
          <div className="auth-flow">
            <p className="auth-hint">{channel === 'email'
              ? t('给你的邮箱发一个验证码，验证后即可设置新密码。', "We'll email you a code — verify it and you can set a new password.")
              : t('给已绑定的手机号发一个验证码，验证后即可设置新密码。', "We'll text your linked phone number a code to reset your password.")}</p>
            <CodeFlow channel={channel} mode="reset" identifier={{ value: target, change: setTarget }} hint={regionHint}
              onDone={onVerified} toPassword={channel === 'email' ? () => recovery.onRecoveryChange(false) : undefined} />
            {channel === 'phone' && (
              <button type="button" className="auth-textbtn auth-footer-action" onClick={() => recovery.onRecoveryChange(false)}>
                {t('返回登录', 'Back to sign-in')}
              </button>
            )}
          </div>
        )}</PasswordRecovery>
      ) : password && channel === 'email' ? (
        <EmailPasswordFlow email={target} setEmail={setTarget} onDone={onDone}
          toCode={() => setPassword(false)} onForgot={() => recovery.onRecoveryChange(true)} />
      ) : (
        <CodeFlow key={allowBoth ? attempt : channel} channel={channel} mode="login" identifier={identifier} hint={regionHint} allowBoth={allowBoth}
          onDone={onDone} toPassword={channel === 'email' ? () => setPassword(true) : undefined} />
      )}
    </>
  );
}
