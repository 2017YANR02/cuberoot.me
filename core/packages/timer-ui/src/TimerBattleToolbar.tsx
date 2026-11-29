import type { ReactNode } from 'react';
import { History, LayoutTemplate, Settings } from 'lucide-react';
import { TIMER_SOLO_LAYOUT_COPY } from '@cuberoot/shared/timer/solo-layout';
import { TimerTopbar } from './TimerChrome';
import { Tooltip } from './Tooltip';

export interface TimerBattleToolbarProps {
  language: 'en' | 'zh';
  controls?: ReactNode;
  brand?: ReactNode;
  devices?: ReactNode;
  eventControl?: ReactNode;
  layoutControl?: { editing: boolean; disabled?: boolean; onToggle(): void };
  disabled?: boolean;
  onHistory(): void;
  onSettings(): void;
  onNext?(): void;
  onStart?(): void;
  startDisabled?: boolean;
}
export function TimerBattleToolbar({ language, controls, brand, devices, eventControl, layoutControl, disabled, onHistory, onSettings, onNext, onStart, startDisabled }: TimerBattleToolbarProps) {
  const copy = { en: { history: 'Local battle history', settings: 'Settings', next: 'Next round', start: 'Start together' }, zh: { history: '本地对战历史', settings: '设置', next: '下一轮', start: '同时开始' } }[language];
  return <TimerTopbar className="timer-battle-toolbar" brand={brand} controls={<>{devices}{eventControl}{controls}<div className="timer-room-actions">
    {onStart && <button type="button" disabled={disabled || startDisabled} onClick={onStart}>{copy.start}</button>}
    {onNext && <button type="button" disabled={disabled} onClick={onNext}>{copy.next}</button>}
    {layoutControl && <Tooltip content={TIMER_SOLO_LAYOUT_COPY.edit[language]}>{tip => (
      <button {...tip} type="button" className="tb-btn solo-layout-toggle" data-no-timer
        aria-label={TIMER_SOLO_LAYOUT_COPY.edit[language]} aria-pressed={layoutControl.editing}
        disabled={layoutControl.disabled} onClick={layoutControl.onToggle}>
        <LayoutTemplate size={18} strokeWidth={1.6} aria-hidden="true" />
      </button>
    )}</Tooltip>}
    <button type="button" disabled={disabled} onClick={onHistory} aria-label={copy.history} title={copy.history}><History size={16} /></button>
    <button type="button" disabled={disabled} onClick={onSettings} aria-label={copy.settings} title={copy.settings}><Settings size={16} /></button>
  </div></>} />;
}
