'use client';

import { useMemo, useState } from 'react';
import { Globe } from '@app-foundation/icons/lucide';
import { localZone } from '@cuberoot/shared/tz';
import { ListSelect, type ListSelectItem } from './ListSelect';
import { setDisplayTimeZone, useDisplayTimeZone } from '@/lib/display-time-zone';
import { calendarZoneSelectItems, zoneLabel } from '@/lib/tz-zones';
import { tr, useLang } from '@/i18n/tr';

function displayCity(zone: string, isZh: boolean) {
  return zone === 'Asia/Shanghai' ? tr({ zh: '北京', en: 'Beijing' }) : zoneLabel(zone, isZh);
}

export function DisplayTimeZoneSelect({ compact = false, settingsRow = false, venueZone, onOpen }: {
  compact?: boolean;
  settingsRow?: boolean;
  venueZone?: string;
  onOpen?: () => void;
}) {
  const isZh = useLang() === 'zh';
  const { zone, followsDevice } = useDisplayTimeZone();
  const [opened, setOpened] = useState(false);
  const options = useMemo(() => opened ? calendarZoneSelectItems(isZh, new Date()) : [], [opened, isZh]);
  const device = tr({ zh: '跟随设备', en: 'Use device time zone' });
  const title = tr({ zh: '显示时区', en: 'Display time zone' });
  const city = displayCity(zone, isZh);
  const venueLabel = tr({ zh: '比赛场馆', en: 'Venue' });
  const items = useMemo<ListSelectItem[]>(() => {
    const venue = options.find(item => item.value === venueZone);
    const rest = options.filter(item => item !== venue);
    if (!compact) return [
      { value: '', label: device },
      ...(venue ? [{ ...venue, hint: venueLabel }] : []),
      ...rest,
    ];

    const current = !followsDevice && rest.find(item => item.value === zone);
    const pinned = [venue, current].filter((item): item is typeof options[number] => !!item);
    const cities = rest.filter(item => item !== current);
    return [
      { value: '', label: device, hint: opened ? displayCity(localZone(), isZh) : undefined },
      ...[...pinned, ...cities].map(item => ({
        value: item.value,
        label: item.menuLabel,
        description: item === venue ? venueLabel : undefined,
        hint: item.offset,
        separatorBefore: item === cities[0],
        searchTerms: `${item.searchTerms} ${item.description} ${item.label}`,
      })),
    ];
  }, [options, venueZone, compact, device, venueLabel, followsDevice, zone, opened, isZh]);
  const label = followsDevice && !compact
    ? tr({ zh: `跟随设备（${city}）`, en: `Device time zone (${city})` })
    : city;
  return <ListSelect portal={settingsRow} popupClassName="settings-typography display-time-zone-popup"
    className={settingsRow ? 'display-time-zone accent-color-select-value' : 'display-time-zone'}
    items={items} value={followsDevice ? '' : zone}
    selectedLabel={compact ? <><Globe size={15} aria-hidden />{label}</> : label} allLabel={title} ariaLabel={`${title} ${label}`} clearable={false}
    searchable maxVisible={60} searchPlaceholder={tr({ zh: '搜索城市、国家或时区', en: 'Search city, country or time zone' })}
    onOpen={() => { setOpened(true); onOpen?.(); }} onChange={setDisplayTimeZone} />;
}
