'use client';

import WcaEventSelector from '@/components/WcaEventSelector';
import { tr, useLang } from '@/i18n/tr';
import { eventDisplayName } from '@/lib/wca-events';
import { events, eventsAvailable, retired, type EventId, type FormerEvent } from './events';

export function eventTitle(id: string, isZh: boolean) {
  if (id === 'fto') return isZh ? '转面八面体（FTO）' : 'Face Turning Octahedron (FTO)';
  return eventDisplayName(id, isZh);
}

const historyEvents = new Set([...events, ...retired]);
type HistoryEvent = EventId | FormerEvent;

export default function EventPicker({ current, onChange, all = false, former = false }: {
  current?: HistoryEvent | null;
  onChange: (id: HistoryEvent | null) => void;
  all?: boolean;
  former?: boolean;
}) {
  const isZh = useLang() === 'zh';
  return <WcaEventSelector presentation="menu" showTriggerLabel isZh={isZh}
    allowAll={all} allLabel={tr({ zh: '全部项目', en: 'All events' })}
    availableEvents={former ? historyEvents : eventsAvailable}
    selectedEvent={current ?? ''}
    onSelect={id => onChange(id && historyEvents.has(id as HistoryEvent) ? id as HistoryEvent : null)}
    appendEvents={[{ id: 'fto', iconClass: 'unofficial-fto', label: eventTitle('fto', isZh) }]} />;
}
