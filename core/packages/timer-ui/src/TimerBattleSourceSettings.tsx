import type { ReactNode } from 'react';
import { LOCAL_BATTLE_SCRAMBLE_COPY } from '@cuberoot/shared/timer';
import { CompactSelect } from './CompactSelect';
import './compact-select.css';

export function TimerBattleSourceSettings({ language, value, onChange, children }: {
  language: 'en' | 'zh'; value: 'wca' | 'random'; onChange(value: 'wca' | 'random'): void; children?: ReactNode;
}) {
  const copy = LOCAL_BATTLE_SCRAMBLE_COPY;
  const items: { value: 'wca' | 'random'; label: string }[] = [
    { value: 'wca', label: copy.wca[language] },
    { value: 'random', label: copy.random[language] },
  ];
  return <div className="settings-group">
    <div className="settings-row">
      <span className="settings-row-label">{copy.source[language]}</span>
      <span className="settings-row-control">
        <CompactSelect<'wca' | 'random'>
          className="settings-row-compact-select"
          ariaLabel={copy.source[language]}
          value={value}
          label={value === 'wca' ? copy.wca[language] : copy.random[language]}
          items={items}
          onChange={onChange}
          mobileSheet
          showArrow
          dataNoTimer
        />
      </span>
    </div>
    {value === 'wca' && children}
  </div>;
}
