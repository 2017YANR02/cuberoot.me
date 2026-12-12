'use client';

import { RECORD_NOTIFICATION_EVENTS, RECORD_NOTIFICATION_LEVELS, type RecordNotificationPreferences } from '@cuberoot/shared/record-notifications';
import AppLink from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import WcaEventMultiSelector from '@/components/WcaEventMultiSelector';
import { RegionPicker } from '@/components/RegionPicker';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { countryName } from '@/lib/country-name';
import { fetchRecordNotifySettings, saveRecordNotifySettings, type RecordNotifySettings } from '@/lib/notifications-api';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useNotificationPreferences } from './_useNotificationPreferences';

const EVENTS = new Set(RECORD_NOTIFICATION_EVENTS);

export default function RecordPreferences() {
  const t = useT();
  const isZh = useLang() === 'zh';
  const { settings, draft, error, saving, change, load } = useNotificationPreferences<RecordNotificationPreferences, RecordNotifySettings>(
    fetchRecordNotifySettings, saveRecordNotifySettings);
  const home = settings?.homeCountry && countryName(settings.homeCountry, isZh);

  return <section className="ntf-record-prefs">
    <h3 className="ntf-record-title">{t('成绩与纪录订阅', 'Result and record subscriptions')}</h3>
    {error && <p role="alert" className="ntf-error">{error}</p>}
    {!draft || !settings ? <button type="button" onClick={load} disabled={!error}>
      {error ? t('重试', 'Retry') : <LoadingIndicator>{t('加载中…', 'Loading…')}</LoadingIndicator>}
    </button> : <>
      {!settings.emailReady && <p><AppLink href="/account">{t('绑定并验证邮箱后可接收邮件通知。', 'Link and verify an email address to receive email notifications.')}</AppLink></p>}
      <fieldset className="ntf-record-fields ntf-all-events" disabled={saving}>
        <legend>{t('所有项目的单次和平均', 'Singles and averages across all events')}</legend>
        <BoolToggle label={t('世界前十的成绩（含并列）', 'World top 10 results, including ties')}
          value={draft.worldTop10 ?? false} onChange={worldTop10 => change({ worldTop10 })} />
        <BoolToggle label={home
          ? t(`${home}选手的所有纪录（NR、CR、WR、FWR、NWR）`, `All records for ${home} (NR, CR, WR, FWR, NWR)`)
          : t('我所在国家或地区的所有纪录', 'All records for my WCA country or region')}
          disabled={!home && !draft.homeRecords}
          value={draft.homeRecords ?? false} onChange={homeRecords => change({ homeRecords })} />
        {!settings.ownWcaId ? <AppLink href="/account">{t('绑定 WCA 账号后可订阅本国或地区的纪录，并自动接收本人纪录。',
          'Link your WCA account to subscribe to records for your country or region and automatically receive your own records.')}</AppLink>
          : !home && <span>{t('未获取到 WCA 代表地区。可在下方开启 NR 并选择地区。', 'WCA region unavailable. Turn on NR below and select a region.')}</span>}
      </fieldset>
      <fieldset className="ntf-record-fields" disabled={saving}>
        <legend>{t('自定义纪录订阅', 'Custom record subscriptions')}</legend>
        <div className="ntf-record-options">
          {RECORD_NOTIFICATION_LEVELS.map(level => <BoolToggle key={level} label={level}
            value={draft.levels.includes(level)} onChange={enabled => change({
              levels: enabled ? [...draft.levels, level] : draft.levels.filter(item => item !== level),
            })} />)}
        </div>
        {draft.levels.length > 0 && <>
          <div className="ntf-record-options">
            {(['single', 'average'] as const).map(type => <BoolToggle key={type}
              label={type === 'single' ? t('单次', 'Single') : t('平均', 'Average')}
              value={draft.types.includes(type)} onChange={enabled => change({
                types: enabled ? [...draft.types, type] : draft.types.filter(item => item !== type),
              })} />)}
          </div>
          <WcaEventMultiSelector availableEvents={EVENTS} selectedEvents={new Set(draft.events)}
            onChange={events => change({ events: [...events] })} isZh={isZh} />
          <label>{t('选手所属地区', 'Competitor region')}</label>
          <RegionPicker multi value={draft.regions} onChange={regions => change({ regions })}
            restrictTo={settings.countries} isZh={isZh} />
        </>}
      </fieldset>
    </>}
  </section>;
}
