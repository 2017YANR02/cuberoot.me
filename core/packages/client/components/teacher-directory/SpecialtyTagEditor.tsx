'use client';

import { useState } from 'react';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { ClearButton } from '@/components/ClearButton';
import WcaEventSelector from '@/components/WcaEventSelector';
import { useT } from '@/hooks/useT';
import { useLang, type Lang } from '@/i18n/tr';
import { ALL_EVENT_IDS, CANCELLED_EVENT_IDS } from '@/lib/event-constants';
import { directoryTagEvent, splitDirectoryTags } from '@/lib/teacher-directory-presentation';
import { eventDisplayName } from '@/lib/wca-events';

const availableEvents = new Set(ALL_EVENT_IDS.filter(id => !CANCELLED_EVENT_IDS.has(id)));
const limit = 8;

export function SpecialtyTagEditor({ value, change, language, showSelected = true }: {
  value: string; change: (value: string) => void; language?: Lang; showSelected?: boolean;
}) {
  const t = useT();
  const siteLanguage = useLang();
  const lang = language ?? siteLanguage;
  const [custom, setCustom] = useState('');
  const tags = splitDirectoryTags(value);
  const selected = new Set(tags.flatMap(tag => {
    const event = directoryTagEvent(tag, true);
    return event ? [event] : [];
  }));
  const full = tags.length >= limit;
  const add = () => {
    const additions = splitDirectoryTags(custom).filter(tag => !tags.includes(tag) &&
      !selected.has(directoryTagEvent(tag, true) ?? ''));
    if (full || !additions.length) return;
    change([...tags, ...additions].slice(0, limit).join(', '));
    setCustom('');
  };
  return <div className="specialty-tag-editor">
    {showSelected && <div className="specialty-tag-list" aria-label={t('已选擅长方向', 'Selected specialties')}>
      {tags.map((tag, index) => {
        const event = directoryTagEvent(tag);
        return <span className="specialty-tag" key={`${index}-${tag}`}>
          {event && <EventIcon event={event} aria-hidden />}{tag}
          <ClearButton variant="standalone" ariaLabel={t(`移除${tag}`, `Remove ${tag}`)}
            onClick={() => change(tags.filter((_, position) => position !== index).join(', '))} />
        </span>;
      })}
    </div>}
    <WcaEventSelector presentation="inline" availableEvents={availableEvents} selectedEvents={selected}
      onlyAvailable isZh={lang === 'zh'} onToggle={id => {
        if (selected.has(id)) change(tags.filter(tag => directoryTagEvent(tag, true) !== id).join(', '));
        else if (!full) change([...tags, eventDisplayName(id, lang === 'zh')].join(', '));
      }} />
    <div className="specialty-tag-add">
      <small aria-live="polite">{tags.length} / {limit}</small>
      <input className="directory-field-control" value={custom} maxLength={80} disabled={full}
        aria-label={t('添加自定义方向', 'Add a custom specialty')} placeholder={t('添加自定义方向', 'Add a custom specialty')}
        onChange={event => setCustom(event.target.value)} onKeyDown={event => {
          if (event.key !== 'Enter' || event.metaKey || event.ctrlKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          add();
        }} />
      <button type="button" className="platform-button" disabled={full || !custom.trim()} onClick={add}>{t('添加', 'Add')}</button>
    </div>
  </div>;
}
