'use client';

import { COMPETITION_MILESTONES, milestoneKinds, COMPETITION_REMINDER_MINUTES, type CompetitionNotificationPreferences } from '@cuberoot/shared/competition-notifications';
import { RECORD_NOTIFICATION_EVENTS } from '@cuberoot/shared/record-notifications';
import BoolToggle from '@/components/BoolToggle';
import WcaEventMultiSelector from '@/components/WcaEventMultiSelector';
import { RegionPicker } from '@/components/RegionPicker';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { fetchCompetitionNotifySettings, saveCompetitionNotifySettings, type CompetitionNotifySettings } from '@/lib/notifications-api';
import { useNotificationPreferences } from './_useNotificationPreferences';

const EVENTS = new Set(RECORD_NOTIFICATION_EVENTS);
export default function CompetitionPreferences({ showHeading = true }: { showHeading?: boolean }) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const { settings, draft, error, saving, change, load } = useNotificationPreferences<CompetitionNotificationPreferences, CompetitionNotifySettings>(
    fetchCompetitionNotifySettings, saveCompetitionNotifySettings);
  const leadLabel = (minutes: number) => ({
    0: t('准点', 'At the scheduled time'), 10: t('提前 10 分钟', '10 minutes before'),
    30: t('提前 30 分钟', '30 minutes before'), 60: t('提前 1 小时', '1 hour before'), 1440: t('提前 1 天', '1 day before'),
  })[minutes];
  return <section className="ntf-record-prefs">
    {showHeading && <h3 className="ntf-record-title">{t('比赛通知', 'Competition notifications')}</h3>}
    {error && <p role="alert" className="ntf-error">{error}</p>}
    {!draft || !settings ? <button type="button" onClick={load} disabled={!error}>
      {error ? t('重试', 'Retry') : <LoadingIndicator>{t('加载中…', 'Loading…')}</LoadingIndicator>}
    </button> : <fieldset className="ntf-record-fields" disabled={saving} aria-label={t('比赛通知', 'Competition notifications')}>
      <BoolToggle label={t('新比赛公示', 'New competition announcements')} value={draft.announcements}
        onChange={announcements => change({ announcements })} />
      {draft.announcements && <WcaEventMultiSelector availableEvents={EVENTS} selectedEvents={new Set(draft.events)}
        onChange={events => change({ events: [...events] })} isZh={isZh} />}
      <p>{settings.hasWcaId
        ? t('WCA 代表国家或地区的比赛提醒', 'Competition reminders for my WCA country or region')
        : t('所选地区的比赛提醒', 'Competition reminders for my selected regions')}</p>
      <p>{t('比赛开始提前 1 天提醒，报名暂停在检测到变化时提醒，其余事项提前 30 分钟提醒。', 'Get notified 24 hours before the competition starts, when a registration pause is detected, and 30 minutes before other milestones.')}</p>
      {milestoneKinds.map(kind => {
        const label = COMPETITION_MILESTONES[kind];
        const extra = draft.extraMilestones ?? [];
        return <BoolToggle key={kind} label={t(label.zh, label.en)}
          value={kind === 'comp_registration_open' ? draft.countryRegistration : extra.includes(kind)}
          onChange={on => kind === 'comp_registration_open' ? change({ countryRegistration: on })
            : change({ extraMilestones: on ? [...extra, kind] : extra.filter(item => item !== kind) })} />;
      })}
      {(draft.announcements || (!settings.hasWcaId && (draft.countryRegistration || !!draft.extraMilestones?.length))) && <>
        <label>{settings.hasWcaId ? t('比赛公示地区', 'Announcement regions') : t('比赛举办地区', 'Competition regions')}</label>
        <RegionPicker multi value={draft.regions} onChange={regions => change({ regions })}
          restrictTo={settings.countries} isZh={isZh} />
      </>}
      <p>{t('已关注比赛的提醒', 'Reminders for competitions you follow')}</p>
      {(['registrationOpenMinutes', 'registrationCloseMinutes'] as const).map(key => <label key={key}>
        {key === 'registrationOpenMinutes' ? t('报名开放', 'Registration opens') : t('报名截止', 'Registration closes')}
        {' '}<select value={draft[key] ?? 'off'} onChange={e => {
          const value = e.target.value;
          void change({ [key]: value === 'off' ? null : Number(value) });
        }}>
          <option value="off">{t('关闭', 'Off')}</option>
          {COMPETITION_REMINDER_MINUTES.map(minutes => <option key={minutes} value={minutes}>{leadLabel(minutes)}</option>)}
        </select>
      </label>)}
      <BoolToggle label={t('同时发送 App 系统通知', 'Also send app push notifications')} value={draft.systemPush}
        onChange={systemPush => change({ systemPush })} />
      <p>{t('系统通知需要新版 App 已登录并允许通知。开启后不补发历史提醒。', 'Push notifications require a signed-in, updated app with notification permission. Past reminders are not sent when enabled.')}</p>
    </fieldset>}
  </section>;
}
