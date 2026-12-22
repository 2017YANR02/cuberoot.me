'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useTimerHaptic } from '@cuberoot/timer-ui';
import LiquidGlassChips from '@cuberoot/timer-ui/liquid-glass-chips';
import { ChevronLeft } from 'lucide-react';
import { AppearanceSettings, type AppearanceSettingsProps } from './AppearanceSettings';

/** App-level settings page matching the website's General + Appearance sections. */
export function AppAppearanceSettings({ onClose, footer, ...props }: AppearanceSettingsProps & { onClose: () => void; footer?: ReactNode }) {
  const haptic = useTimerHaptic();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const restoreFocus = previous?.matches(':focus-visible') ?? false;
    headingRef.current?.focus({ preventScroll: true });
    return () => { if (restoreFocus && previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, []);
  const locale = props.value.locale;
  const pageTitle = { zh: '设置', en: 'Settings' }[locale];
  const generalTitle = { zh: '通用', en: 'General' }[locale];
  const appearanceTitle = { zh: '外观', en: 'Appearance' }[locale];
  const languageLabel = { zh: '语言', en: 'Language' }[locale];

  return <section className="app-appearance-settings" aria-label={pageTitle}>
    <header className="app-appearance-settings-header app-subpage-header">
      <button className="app-appearance-settings-back app-subpage-back" type="button" onClick={() => { haptic('selection'); onClose(); }}
        aria-label={{ zh: '返回', en: 'Back' }[locale]}><ChevronLeft aria-hidden="true" size={22} /></button>
      <h1 ref={headingRef} tabIndex={-1} className="app-appearance-settings-title app-subpage-title">{pageTitle}</h1>
    </header>
    <div className="app-appearance-settings-scroll settings-typography">
      <div className="app-appearance-settings-sections">
        <section className="app-appearance-settings-card" data-site-surface="panel" aria-label={generalTitle}>
          <h2 className="app-appearance-settings-section-title">{generalTitle}</h2>
          <div className="appearance-setting-rows">
            <div className="app-appearance-settings-language accent-color-select">
              <span>{languageLabel}</span>
              <LiquidGlassChips<'zh' | 'en'>
                ariaLabel={languageLabel}
                value={locale}
                onChange={next => { if (next !== locale) props.onChange({ locale: next }); }}
                items={[
                  { value: 'zh', label: <span lang="zh-Hans">中</span>, title: '简体中文' },
                  { value: 'en', label: <span lang="zh-Hans">英</span>, title: 'English' },
                ]}
              />
            </div>
          </div>
        </section>
        <section className="app-appearance-settings-card" data-site-surface="panel" aria-label={appearanceTitle}>
          <h2 className="app-appearance-settings-section-title">{appearanceTitle}</h2>
          <AppearanceSettings {...props} />
        </section>
      </div>
      {footer && <footer className="app-appearance-settings-footer">{footer}</footer>}
    </div>
  </section>;
}
