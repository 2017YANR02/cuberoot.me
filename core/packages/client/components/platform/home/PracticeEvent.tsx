'use client';

import { useEffect, useRef, useState } from 'react';
import { platformSkillEvents as events } from '@/lib/platform-skills';
import { platformPuzzleGroups } from '@/lib/platform-skill-puzzles';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { platformLearningRequest } from '@/lib/platform-learning';
import { persistItem } from '@/lib/safe-storage';

const defaultEvent = '333';
type Choice = { owner: string; eventId: string; loading?: boolean; saving?: boolean; localOnly?: boolean };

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
    setChoice({ owner, eventId: local, loading: owner !== 'guest' });
    if (owner === 'guest') return;
    const controller = new AbortController();
    request.current = controller;
    void platformLearningRequest<{ eventId: string | null }>('/me/practice-event', undefined, 'GET',
      AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]))
      .then(({ eventId }) => {
        if (controller.signal.aborted) return;
        if (!eventId || !events.has(eventId)) return setChoice({ owner, eventId: local });
        setChoice({ owner, eventId });
        persistItem(key, eventId);
      }).catch(() => {
        if (!controller.signal.aborted) setChoice({ owner, eventId: local });
      });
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
  return { eventId: current?.eventId ?? defaultEvent, select, loading: !current || current.loading, saving: current?.saving, localOnly: current?.localOnly };
}

export function PracticeEventPicker({ eventId, select, saving, localOnly }: ReturnType<typeof usePracticeEvent>) {
  const t = useT();
  const isZh = useLang() === 'zh';
  return <fieldset className="study-event-picker" disabled={saving} aria-busy={saving || undefined}>
    <span>{t('主练项目', 'Focus event')}</span>
    <PuzzlePicker groups={platformPuzzleGroups(isZh)} selectedEvent={eventId} showTriggerLabel showArrow triggerVariant="pill"
      discovery={{ searchLabel: t('搜索项目', 'Search puzzles'), clearLabel: t('清除搜索', 'Clear search'),
        emptyLabel: t('没有匹配项目', 'No matching puzzles'), resultsLabel: '' }}
      isZh={isZh} onSelect={select} />
    {localOnly && <button className="platform-text-button" type="button" onClick={() => select(eventId)}>
      {t('未同步，重试', 'Not synced. Retry')}
    </button>}
  </fieldset>;
}
