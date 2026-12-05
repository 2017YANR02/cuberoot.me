import { useEffect, useState } from 'react';
import BoolToggle from '@cuberoot/timer-ui/bool-toggle';
import { countryName } from '@cuberoot/shared/country-name';
import { CountryInput } from '@cuberoot/timer-ui/country-input';
import { guestCompetitionSettings, saveGuestCompetitionSettings } from '../guest-competition-settings';
import { mobileApiUrl } from '../data/api-url';
import type { SupportedLanguage } from '../copy';

export function GuestCompetitionPreferences({ language }: { language: SupportedLanguage }) {
  const [settings, set] = useState(guestCompetitionSettings);
  const [country, setCountry] = useState('');
  const t = (zh: string, en: string) => ({ zh, en })[language];
  useEffect(() => {
    const controller = new AbortController();
    void fetch(mobileApiUrl('/v1/geo/country'), { signal: controller.signal })
      .then(r => r.ok ? r.json() : null).then(data => setCountry(data?.country || '')).catch(() => {});
    return () => controller.abort();
  }, []);
  function save(next: typeof settings) {
    saveGuestCompetitionSettings(next);
    set(next);
  }
  const automaticRegion = t('根据 IP 自动选择国家或地区', 'Use the country or region detected from my IP');
  return (
    <div className="installed-account-notification-options">
      <BoolToggle label={t('接收系统通知', 'Receive system notifications')} value={settings.enabled}
        onChange={enabled => save({ ...settings, enabled })} />
      {settings.enabled && <>
        <BoolToggle label={country ? `${automaticRegion} (${countryName(country, language === 'zh')})` : automaticRegion}
          value={settings.regions === null}
          onChange={automatic => save({ ...settings, regions: automatic ? null : country ? [country] : [] })} />
        {settings.regions !== null && <CountryInput multi host={{ language }} value={settings.regions}
          ariaLabel={t('比赛举办地区', 'Competition regions')} onChange={regions => save({ ...settings, regions })} />}
      </>}
    </div>
  );
}
