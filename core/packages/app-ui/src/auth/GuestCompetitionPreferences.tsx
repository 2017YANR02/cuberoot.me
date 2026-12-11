import { COMPETITION_MILESTONES, milestoneKinds } from '@cuberoot/shared/competition-notifications';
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
  const milestones = settings.milestones ?? ['comp_registration_open'];
  const automaticRegion = t('根据 IP 自动选择国家或地区', 'Use the country or region detected from my IP');
  return (
    <div className="installed-account-notification-options">
      <BoolToggle label={t('接收系统通知', 'Receive system notifications')} value={settings.enabled}
        onChange={enabled => save({ ...settings, enabled })} />
      {settings.enabled && <>
        <p>{t('比赛开始提前 1 天提醒，报名暂停在检测到变化时提醒，其余事项提前 30 分钟提醒。', 'Get notified 24 hours before the competition starts, when a registration pause is detected, and 30 minutes before other milestones.')}</p>
        {milestoneKinds.map(kind => <BoolToggle key={kind} label={COMPETITION_MILESTONES[kind][language]}
          value={milestones.includes(kind)} onChange={on => save({ ...settings, milestones: on
            ? [...milestones, kind] : milestones.filter(item => item !== kind) })} />)}
        <BoolToggle label={country ? `${automaticRegion} (${countryName(country, language === 'zh')})` : automaticRegion}
          value={settings.regions === null}
          onChange={automatic => save({ ...settings, regions: automatic ? null : country ? [country] : [] })} />
        {settings.regions !== null && <CountryInput multi host={{ language }} value={settings.regions}
          ariaLabel={t('比赛举办地区', 'Competition regions')} onChange={regions => save({ ...settings, regions })} />}
      </>}
    </div>
  );
}
