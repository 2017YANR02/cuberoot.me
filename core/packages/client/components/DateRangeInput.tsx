'use client';

import {
  DateRangeInput as SharedDateRangeInput,
  type DateRangeInputLabels,
  type DateRangeInputProps as SharedDateRangeInputProps,
} from '@cuberoot/timer-ui';

import { tr } from '@/i18n/tr';
import { webDateInputLabels } from '@/components/DateInput';
import { CompactSelect } from '@/components/CompactSelect';
import { useT } from '@/hooks/useT';

export interface DateRangeInputProps extends Omit<SharedDateRangeInputProps, 'labels'> {
  presets?: { today: string; allowAll?: boolean };
}

const RANGE_PRESETS = [7, 30, 90, 365] as const;

export function rangeFromDays(days: number, to: string): string {
  // Work with calendar dates so a daylight-saving transition never shifts the range.
  const end = Date.parse(`${to}T00:00:00.000Z`);
  return new Date(end - (days - 1) * 86400000).toISOString().slice(0, 10);
}

function RangePresets({ today, allowAll, from, to, onChange, disabled }:
  NonNullable<DateRangeInputProps['presets']> & Pick<DateRangeInputProps,'from'|'to'|'onChange'|'disabled'>) {
  const t = useT();
  const items = [
    ...(allowAll ? [{ value: 0, label: t('全部时间','All time') }] : []),
    ...RANGE_PRESETS.map(days => ({
      value: days,
      label: allowAll ? t(`近 ${days} 天`, `Last ${days} days`) : t(`${days} 天`, `${days} days`),
    })),
  ];
  const selected = items.find(({value}) => value
    ? to === today && from === rangeFromDays(value,today)
    : !from && !to);
  const label = selected?.label ?? t('自定义','Custom');
  return <CompactSelect<number> items={items} value={selected?.value} disabled={disabled}
    label={label} valueText={label} ariaLabel={t('快捷日期范围','Quick date ranges')}
    onChange={days => days ? onChange(rangeFromDays(days,today),today) : onChange('','')} />;
}

export function webDateRangeInputLabels(): DateRangeInputLabels {
  return {
    dateInput: webDateInputLabels(),
    dateRange: tr({ zh: '日期范围', en: 'Date range' }),
    startDate: tr({ zh: '开始日期', en: 'Start date' }),
    endDate: tr({ zh: '结束日期', en: 'End date' }),
    clearDateRange: tr({ zh: '清除日期范围', en: 'Clear date range' }),
  };
}

export function DateRangeInput({presets, ...props}: DateRangeInputProps) {
  return <>
    {presets && <RangePresets {...presets} from={props.from} to={props.to} onChange={props.onChange} disabled={props.disabled} />}
    <SharedDateRangeInput {...props} labels={webDateRangeInputLabels()} />
  </>;
}
