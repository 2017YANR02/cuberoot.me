import { sessionAvatarUrl } from '@cuberoot/shared/account-avatar';
import { useTimerHaptic } from '@cuberoot/timer-ui';
import { Bell, ChevronLeft, ChevronRight, LogOut, Settings, Shield, UserRound } from 'lucide-react';
import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import { COPY, type SupportedLanguage } from '../copy';
import { mobileApiUrl } from '../data/api-url';
import type { InstalledAppAuth, InstalledNativeAuth, InstalledNativePlatform } from '../platform';
import { AccountMembershipLabel, type AccountMembership } from './AccountMembershipLabel';
import type { AccountTranslate } from './credential-forms';
import { GuestCompetitionPreferences } from './GuestCompetitionPreferences';
import { InstalledSignIn } from './InstalledSignIn';
import { providerGlyphs } from './provider-glyphs';
import { WcaLinkOffer } from './WcaLinkOffer';
import './credential-forms.css';
import './account-home.css';

type LocalAccountPage = 'home' | 'sign-in' | 'recover-password' | 'guest-competition-announcements';
export type AccountPage = LocalAccountPage | 'profile' | 'security' | 'membership' | 'notifications' | 'competition-announcements';

export function AccountBack({ language, onBack, label }: { language: SupportedLanguage; label?: string; onBack: () => void }) {
  const haptic = useTimerHaptic();
  return <button className="installed-account-back" aria-label={label ?? { zh: '返回「我的」', en: 'Back to My account' }[language]}
    type="button" onClick={() => { haptic('selection'); onBack(); }}><ChevronLeft aria-hidden="true" size={22} /></button>;
}

export function AccountHome({ auth, language, page, onNavigate, choiceBack, onLinkWca, onSettings, onLogout, openPolicy, nativePlatform, nativeAuth }: {
  auth: InstalledAppAuth;
  language: SupportedLanguage;
  page: LocalAccountPage;
  onNavigate: (page: AccountPage) => void;
  choiceBack: RefObject<(() => void) | null>;
  onLinkWca: (uid: number) => Promise<void>;
  onSettings: () => void;
  onLogout: () => void;
  openPolicy: (policy: 'terms' | 'privacy') => void;
  nativePlatform?: InstalledNativePlatform;
  nativeAuth?: InstalledNativeAuth;
}) {
  const t = (zh: string, en: string) => ({ zh, en })[language];
  const haptic = useTimerHaptic();
  const session = auth.session;
  const user = session?.user;
  const [welcomeUid, setWelcomeUid] = useState<number>();
  const [link, setLink] = useState<{ uid: number; status: 'opening' | 'waiting' | 'error' }>();
  const unlinkedUid = !user?.wcaId ? user?.uid : undefined;
  const offer = !!unlinkedUid && welcomeUid === unlinkedUid;
  const linkStatus = link && link.uid === unlinkedUid ? link.status : undefined;
  useEffect(() => {
    if (welcomeUid && welcomeUid !== unlinkedUid) setWelcomeUid(undefined);
    if (link && link.uid !== unlinkedUid) setLink(undefined);
  }, [link, welcomeUid, unlinkedUid]);
  useEffect(() => {
    if (linkStatus !== 'waiting') return;
    const refresh = () => {
      if (!document.hidden) void auth.refreshAccountSession().catch(() => undefined);
    };
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [auth.refreshAccountSession, linkStatus, unlinkedUid]);
  const linkWca = async () => {
    if (!unlinkedUid || linkStatus === 'opening') return;
    const uid = unlinkedUid;
    setLink({ uid, status: 'opening' });
    try {
      await onLinkWca(uid);
      setWelcomeUid(undefined);
      setLink({ uid, status: 'waiting' });
    } catch {
      setLink({ uid, status: 'error' });
    }
  };
  const avatarUrl = sessionAvatarUrl(user, 'https://cuberoot.me', false);
  const settingsAction = <AccountAction icon={<Settings />} label={t('设置', 'Settings')} onClick={onSettings} />;
  const announcementsAction = <AccountAction icon={<Bell />} label={COPY[language].competitionAnnouncements}
    onClick={() => onNavigate(user ? 'competition-announcements' : 'guest-competition-announcements')} />;
  if (page !== 'home') {
    const guestAnnouncements = page === 'guest-competition-announcements';
    const recovering = page === 'recover-password';
    const title = guestAnnouncements ? COPY[language].competitionAnnouncements
      : recovering ? t('找回密码', 'Reset password') : t('登录', 'Sign in');
    return <section className="installed-account" aria-label={title}>
      <div className="installed-account-content">
        <header className="installed-account-header">
          <AccountBack language={language} label={recovering ? t('返回登录', 'Back to sign-in') : undefined} onBack={() => {
            if (page === 'sign-in' && choiceBack.current) choiceBack.current();
            else onNavigate(recovering ? 'sign-in' : 'home');
          }} />
          <h1>{title}</h1>
        </header>
        {guestAnnouncements ? <GuestCompetitionPreferences language={language} />
          : <InstalledSignIn recovering={recovering} onRecoveryChange={open => onNavigate(open ? 'recover-password' : 'sign-in')} auth={auth} language={language} choiceBack={choiceBack}
            onClose={uid => { setWelcomeUid(uid); onNavigate('home'); }} openPolicy={openPolicy} nativePlatform={nativePlatform} nativeAuth={nativeAuth} />}
      </div>
    </section>;
  }
  return (
    <section className="installed-account" aria-label={t('我的', 'My account')}>
      <div className="installed-account-content">
        <header className="installed-account-header"><h1>{t('我的', 'My account')}</h1></header>
        {auth.loading ? <p className="auth-hint" role="status">{t('正在读取账号…', 'Loading account…')}</p>
          : auth.accountReadError ? (
            <div className="installed-account-status-card" data-site-surface="panel">
              <p className="auth-error" role="alert">{t('暂时无法读取账号，请重试。', 'Could not read your account. Please retry.')}</p>
              <button className="auth-primary installed-account-login" type="button" onClick={() => void auth.retryAccountRead()}>
                {t('重试', 'Retry')}
              </button>
            </div>
          )
          : session && user ? (
            <div className="installed-account-identity" data-site-surface="panel">
              {avatarUrl
                ? <img className="installed-account-avatar" src={avatarUrl} alt="" />
                : <span className="installed-account-avatar"><UserRound aria-hidden="true" size={25} /></span>}
              <div><strong>{user.name || t('CubeRoot 用户', 'CubeRoot user')}</strong>
                <span>{user.wcaId || `ID ${user.uid}`}</span></div>
              <InstalledMembership key={`${user.uid}:${user.wcaId ?? ''}`} token={session.token}
                t={t} onClick={() => onNavigate('membership')} />
            </div>
          ) : (
            <div className="installed-account-identity installed-account-guest" data-site-surface="panel">
              <div className="installed-account-guest-top">
                <span className="installed-account-avatar" aria-hidden="true">
                  <UserRound aria-hidden="true" size={25} />
                </span>
                <div className="installed-account-guest-copy">
                  <strong>{t('登录 CubeRoot', 'Sign in to CubeRoot')}</strong>
                  <span>{t('同步成绩、云备份与比赛提醒', 'Sync solves, cloud backup, and competition alerts')}</span>
                </div>
              </div>
              <button className="auth-primary installed-account-signin-cta" type="button" onClick={() => { haptic('selection'); onNavigate('sign-in'); }}>
                {t('登录 / 注册', 'Sign in / Register')}
              </button>
            </div>
          )}
        {offer && <div className="installed-account-status-card" data-site-surface="panel">
          <WcaLinkOffer t={t} onLink={linkWca} onSkip={() => { setWelcomeUid(undefined); setLink(undefined); }} busy={linkStatus === 'opening'} />
        </div>}
        {linkStatus === 'error' && <p className="auth-error" role="alert">{t('无法打开浏览器，请重试。', 'Could not open your browser. Please try again.')}</p>}
        {linkStatus === 'waiting' && <p className="auth-hint" role="status">
          {t('请在浏览器中完成绑定。', 'Finish linking in your browser.')}
          <button className="auth-textbtn" type="button" onClick={() => void auth.refreshAccountSession().catch(() => undefined)}>
            {t('刷新绑定状态', 'Refresh link status')}
          </button>
        </p>}
        <div className="installed-account-actions" data-site-surface="panel">
          {user && <>
            <AccountAction icon={<UserRound />} label={t('我的空间', 'My space')} onClick={() => onNavigate('profile')} />
            {unlinkedUid && !offer && <AccountAction icon={<providerGlyphs.wca size={20} />} label={t('绑定 WCA 账号', 'Link WCA account')}
              onClick={linkWca} disabled={auth.busy || linkStatus === 'opening'} />}
            <AccountAction icon={<Shield />} label={t('账号与安全', 'Account & security')} onClick={() => onNavigate('security')} />
            <AccountAction icon={<Bell />} label={t('消息', 'Notifications')} onClick={() => onNavigate('notifications')} />
          </>}
          {(user || (!auth.loading && !auth.accountReadError)) && announcementsAction}
          {settingsAction}
          {user && <AccountAction icon={<LogOut />} label={t('退出登录', 'Sign out')} onClick={onLogout} disabled={auth.busy} />}
        </div>
      </div>
    </section>
  );
}

function InstalledMembership({ token, t, onClick }: { token: string; t: AccountTranslate; onClick: () => void }) {
  const [membership, setMembership] = useState<AccountMembership | null>();
  useEffect(() => {
    let request: AbortController | undefined;
    const refresh = async () => {
      if (document.hidden) return;
      request?.abort();
      const controller = new AbortController();
      request = controller;
      const timeout = setTimeout(() => controller.abort(), 12_000);
      try {
        const response = await fetch(mobileApiUrl('/v1/membership/me'), {
          headers: { Authorization: `Bearer ${token}` }, credentials: 'omit', cache: 'no-store',
          redirect: 'error', signal: controller.signal,
        });
        const result = response.ok ? await response.json() : undefined;
        if (request === controller) setMembership(result?.membership);
      } catch {
        if (request === controller) setMembership(undefined);
      } finally {
        clearTimeout(timeout);
      }
    };
    void refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
      request?.abort();
      request = undefined;
    };
  }, [token]);
  const haptic = useTimerHaptic();
  return <button className="installed-account-membership" type="button" onClick={() => { haptic('selection'); onClick(); }}>
    <AccountMembershipLabel membership={membership} t={t} />
  </button>;
}

function AccountAction({ icon, label, onClick, disabled }: { icon: ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  const haptic = useTimerHaptic();
  return <button type="button" className="installed-account-action" onClick={() => { haptic('selection'); onClick(); }} disabled={disabled}>
    <span aria-hidden="true">{icon}</span>
    {label}
    <ChevronRight aria-hidden="true" size={16} />
  </button>;
}
