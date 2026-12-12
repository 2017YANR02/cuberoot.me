'use client';

import { useEffect, useRef, useState } from 'react';
import { PLATFORM_TIMER_EVENTS } from '@cuberoot/shared/platform';
import { ArrowRight } from '@app-foundation/icons/lucide';
import WcaEventSelector from '@/components/WcaEventSelector';
import AppLink from '@/components/AppLink';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { eventDisplayName } from '@/lib/wca-events';
import { platformLearningRequest } from '@/lib/platform-learning';
import { persistItem } from '@/lib/safe-storage';

const events = new Set(PLATFORM_TIMER_EVENTS);
const defaultEvent = '333';
type Choice = { owner: string; eventId: string; saving?: boolean; localOnly?: boolean };

export function usePracticeEvent(owner: string) {
  const key = `cuberoot:platform:practice-event:v1:${owner}`;
  const [choice, setChoice] = useState<Choice>();
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    let local = defaultEvent;
    try {
      const saved = localStorage.getItem(key);
      if (saved && events.has(saved)) local = saved;
    } catch { /* The account can still supply the preference. */ }
    setChoice({ owner, eventId: local });
    if (owner === 'guest') return;
    const controller = new AbortController();
    request.current = controller;
    void platformLearningRequest<{ eventId: string | null }>('/me/practice-event', undefined, 'GET', controller.signal)
      .then(({ eventId }) => {
        if (controller.signal.aborted || !eventId || !events.has(eventId)) return;
        setChoice({ owner, eventId });
        persistItem(key, eventId);
      }).catch(() => { /* Fall back to the last choice on this device. */ });
    return () => { request.current?.abort(); };
  }, [owner, key]);

  const current = choice?.owner === owner ? choice : undefined;
  const select = (eventId: string) => {
    if (!events.has(eventId) || current?.saving || (current?.eventId === eventId && !current.localOnly)) return;
    request.current?.abort();
    const sync = owner !== 'guest';
    setChoice({ owner, eventId, saving: sync });
    persistItem(key, eventId);
    if (!sync) return;
    const controller = new AbortController();
    request.current = controller;
    void platformLearningRequest('/me/practice-event', { eventId }, 'PUT',
      AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]))
      .then(() => { if (!controller.signal.aborted) setChoice({ owner, eventId }); })
      .catch(() => { if (!controller.signal.aborted) setChoice({ owner, eventId, localOnly: true }); });
  };
  return { eventId: current?.eventId ?? defaultEvent, select, saving: current?.saving, localOnly: current?.localOnly };
}

export function PracticeEventPicker({ eventId, select, saving, localOnly }: ReturnType<typeof usePracticeEvent>) {
  const t = useT();
  const isZh = useLang() === 'zh';
  return <fieldset className="study-event-picker" disabled={saving} aria-busy={saving || undefined}>
    <span>{t('主练项目', 'Focus event')}</span>
    <WcaEventSelector availableEvents={events} selectedEvent={eventId} onlyAvailable showTriggerLabel
      isZh={isZh} onSelect={select} />
    {localOnly && <button className="platform-text-button" type="button" onClick={() => select(eventId)}>
      {t('未同步，重试', 'Not synced. Retry')}
    </button>}
  </fieldset>;
}

export function EventFocus({ eventId }: { eventId: string }) {
  const t = useT();
  const name = eventDisplayName(eventId, useLang() === 'zh');
  return <section className="study-event-focus">
    <h2>{t(`${name}专项练习`, `${name} practice`)}</h2>
    <p>{t('自由练习的成绩单独保存，不计入课时作业。', 'Free practice solves do not count toward lesson tasks.')}</p>
    <div className="study-event-links">
      <AppLink className="platform-button" href={`/timer?event=${encodeURIComponent(eventId)}`}>
        {t(`${name}计时`, `Time ${name}`)}
      </AppLink>
      <AppLink className="platform-home-secondary" href={`/platform/courses?puzzle=${encodeURIComponent(eventId)}`}>
        {t(`浏览${name}课程`, `Browse ${name} courses`)}<ArrowRight size={15} aria-hidden />
      </AppLink>
    </div>
  </section>;
}
