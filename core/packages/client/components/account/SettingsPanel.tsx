'use client';

import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { parseAsStringEnum, useQueryStates } from 'nuqs';
import { Settings, Sun, ShieldCheck, UserRound, X } from '@app-foundation/icons/lucide';
import { Glass } from '@cuberoot/app-ui/appearance';
import AppearanceToggle from '@/components/AppearanceToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import PageBackLink from '@/components/PageBackLink';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useT } from '@/hooks/useT';
import { openInstalledAppearance, useInlineInstalledAccountSettings, useInstalledAccountDetailNavigation, useInstalledShellNavigation, useInstalledShellSurface } from '@/lib/installed-shell-navigation';
import '@cuberoot/timer-ui/timer-settings-panel.css';
import './settings-panel.css';

type SettingsCategory = 'general' | 'space' | 'security';

const SettingsBackground = lazy(() => import('@/components/HomeBackground'));

// Keep SSR session-neutral. React.lazy uses the same chunk loader as the
// client, avoiding stale preload URLs for nested dynamic modules in dev.
const AccountSettings = lazy(() => import('./AccountSettings'));

/** One settings surface for the account URL and the chat's modal entry. */
export default function SettingsPanel({ embedded = false, onClose }: { embedded?: boolean; onClose?: () => void }) {
  const t = useT();
  const titleId = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const [{ settings, view, mini_program }, setQuery] = useQueryStates({
    mini_program: parseAsStringEnum(['space', 'login']),
    settings: parseAsStringEnum(['account', 'general', 'appearance']),
    view: parseAsStringEnum(['main', 'signin', 'delete', 'submissions', 'user']),
  });
  const general = settings === 'general' || settings === 'appearance';
  const shellNavigation = useInstalledShellNavigation();
  const accountShell = useInstalledShellSurface() === 'account';
  const inlineSettings = useInlineInstalledAccountSettings();
  const detailNavigation = useInstalledAccountDetailNavigation();
  const installedDetail = !embedded && detailNavigation;
  const accountDetail = installedDetail || (!embedded && mini_program === 'space');
  const showHeader = !accountDetail && (!accountShell || inlineSettings);
  const delegateSettings = shellNavigation && (accountDetail || !inlineSettings);
  useEffect(() => {
    if (general && delegateSettings) openInstalledAppearance();
  }, [general, delegateSettings]);
  const security = !general && (view === 'signin' || view === 'delete' || view === 'user');
  const miniProgramDetail = !embedded && mini_program === 'space' && !general;
  const detailTitle = security ? t('账号与安全', 'Account & security') : t('我的空间', 'My space');
  useDocumentTitle(detailTitle, detailTitle, miniProgramDetail);
  // Direct appearance links must not start unrelated auth continuations.
  // Retain an opened account form while browsing General settings.
  const [accountVisited, setAccountVisited] = useState(!general);
  // Derive retention in this render, not in a click/effect update that can land
  // between nuqs's optimistic selection and Next's URL commit and restore the old tab.
  if (!general && !accountVisited) setAccountVisited(true);
  useEffect(() => { contentRef.current?.scrollTo?.({ top: 0 }); }, [settings, view]);

  const categories = [
    { value: 'general', label: t('设置', 'Settings'), Icon: Settings },
    { value: 'space', label: t('我的空间', 'My space'), Icon: UserRound },
    { value: 'security', label: t('账号与安全', 'Account & security'), Icon: ShieldCheck },
  ] as const;
  const select = (section: SettingsCategory) => {
    if (section === 'general') {
      if (delegateSettings && openInstalledAppearance()) return;
      void setQuery({ settings: section });
    } else {
      void setQuery({ settings: embedded ? 'account' : null, view: section === 'security' ? 'signin' : null });
    }
  };

  return <section className={`settings-panel${embedded ? ' settings-panel-embedded' : ' settings-panel-page'}${accountDetail ? ' settings-panel-account-detail' : ''}`} aria-labelledby={showHeader ? titleId : undefined} aria-label={showHeader ? undefined : accountDetail && !general
      ? detailTitle : t('设置', 'Settings')}>
    {general && !embedded && !delegateSettings && <Suspense fallback={null}><SettingsBackground /></Suspense>}
    {showHeader && <header className="settings-panel-header">
      <div className="settings-panel-heading">
        {!embedded && !accountShell && <PageBackLink className="settings-panel-back" label={t('返回', 'Back')} miniProgramTarget="account"
          onClick={event => {
            const recovery = contentRef.current?.querySelector<HTMLElement>('[data-password-recovery]');
            if (!general && recovery && recovery.dataset.passwordRecovery === window.history.state?.accountPasswordRecovery) {
              event.preventDefault();
              window.history.back();
            }
          }} />}
        <h1 id={titleId}>{t('设置', 'Settings')}</h1>
      </div>
      {onClose && <button type="button" className="settings-panel-close" aria-label={t('关闭设置', 'Close settings')} onClick={onClose}><X size={20} aria-hidden="true" /></button>}
    </header>}
    {!accountDetail && <nav className="settings-panel-nav" aria-label={t('设置分类', 'Settings categories')}>
      <LiquidGlassChips<SettingsCategory>
        ariaLabel={t('设置分类', 'Settings categories')}
        value={general ? (showHeader ? 'general' : null) : security ? 'security' : 'space'}
        onChange={select}
        items={categories.filter(({ value }) => value !== 'general' || showHeader).map(({ value, label, Icon }) => ({
          value,
          label: <><Icon size="1.15em" aria-hidden="true" /><span className="max-md:sr-only">{label}</span></>,
        }))}
      />
    </nav>}
    <div className="settings-panel-content" ref={contentRef}>
      {general && !delegateSettings && <section aria-label={t('设置', 'Settings')} className="settings-general settings-modal">
        <h2>{t('设置', 'Settings')}</h2>
        {(['general', 'appearance'] as const).map(section => (
          <section key={section} className="settings-section">
            <Glass className="settings-section-glass" variant="regular" aria-hidden="true" />
            <div className="settings-section-head">
              <h4>{section === 'general' ? t('通用', 'General') : t('外观', 'Appearance')}</h4>
            </div>
            <AppearanceToggle embedded section={section} />
          </section>
        ))}
      </section>}
      {general && delegateSettings && <button type="button" className="settings-panel-appearance" data-mobile-open-settings="appearance"><Sun size={18} aria-hidden="true" /><span>{t('外观', 'Appearance')}</span></button>}
      {(accountVisited || !general) && <div hidden={general}>
        <Suspense fallback={<ClientLoadStatus />}><AccountSettings embedded={embedded} /></Suspense>
      </div>}
    </div>
  </section>;
}
