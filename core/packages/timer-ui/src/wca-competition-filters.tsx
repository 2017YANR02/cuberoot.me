import { useMemo, useState, type ReactNode } from 'react';
import { TIMER_WCA_COMPETITION_PERIODS, timerWcaCompetitionPeriodStart, type TimerWcaCompetitionPeriod } from '@cuberoot/shared/timer/wca-source-config';
import { countryName } from '@cuberoot/shared/country-name';
import { CompactSelect } from './CompactSelect';
import './compact-select.css';
import { CountryInput, type CountryInputProps } from './CountryInput';
import type { TimerWcaSourceConfigProps } from './TimerWcaSourceConfig';
import './wca-competition-filters.css';

export function useTimerWcaCompetitionFilters({ today, language, disabled, renderCountry }: {
  today: string;
  language: 'en' | 'zh';
  disabled?: boolean;
  renderCountry?(props: CountryInputProps): ReactNode;
}): NonNullable<TimerWcaSourceConfigProps['competitionFilters']> {
  const [period, setPeriod] = useState<TimerWcaCompetitionPeriod>('all');
  const [country, setCountry] = useState('');
  const from = useMemo(() => timerWcaCompetitionPeriodStart(today, period), [period, today]);
  const tr = (text: { en: string; zh: string }) => text[language];
  const periodItems = TIMER_WCA_COMPETITION_PERIODS.map(option => ({
    value: option.id, label: tr(option.label),
  }));
  return { from, country, fields: countries => [
    { id: 'period', caption: tr({ zh: '时间范围', en: 'Time range' }), value: period,
      options: periodItems.map(({ value, label }) => ({ id: value, label })),
      select(id) { const item = periodItems.find(option => option.value === id); if (item) setPeriod(item.value); } },
    { id: 'country', caption: tr({ zh: '国家', en: 'Country' }), value: country,
      options: [{ id: '', label: tr({ zh: '全部国家', en: 'All countries' }) },
        ...[...new Set([...countries, country])].filter(Boolean).map(id => ({ id, label: countryName(id, language === 'zh') }))
          .sort((a, b) => a.label.localeCompare(b.label, language))],
      select: setCountry },
  ], render: countries => {
    const props: CountryInputProps = {
      ariaLabel: tr({ zh: '国家', en: 'Country' }),
      placeholder: tr({ zh: '全部国家', en: 'All countries' }),
      allLabel: tr({ zh: '全部国家', en: 'All countries' }),
      restrictTo: country ? [...new Set([...countries, country])] : countries,
      value: country, onChange: iso2 => setCountry(iso2.toUpperCase()),
    };
    return <fieldset className="wca-src-filters" disabled={disabled} aria-label={tr({ zh: '筛选比赛', en: 'Filter competitions' })}>
      <CompactSelect<TimerWcaCompetitionPeriod>
        className="timer-wca-source-select"
        ariaLabel={tr({ zh: '时间范围', en: 'Time range' })}
        disabled={disabled}
        value={period}
        label={periodItems.find(item => item.value === period)?.label ?? periodItems[0].label}
        items={periodItems}
        onChange={setPeriod}
        mobileSheet
        showArrow
        dataNoTimer
      />
      {renderCountry ? renderCountry(props) : <CountryInput {...props} host={{ language }} />}
    </fieldset>;
  } };
}
