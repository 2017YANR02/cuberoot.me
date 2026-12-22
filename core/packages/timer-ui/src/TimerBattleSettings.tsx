import { useEffect, useState, type ReactNode } from 'react';
import { isLocalBattleAssignableKey, type TimerSettingCategoryId } from '@cuberoot/shared/timer';
import BoolToggle from './BoolToggle';
import { CompactSelect } from './CompactSelect';
import './compact-select.css';
import { TimerBattleLayoutControls } from './TimerBattleLayout';
import type { ComponentProps } from 'react';
import { useTimerConfirm } from './TimerConfirmDialog';
import { TimerSettingsPanel } from './TimerSettingsPanel';

interface Setting<T> { value: T; onChange(value: T): void }
export interface TimerBattleSettingsProps {
  language: 'en' | 'zh';
  layout?: Omit<ComponentProps<typeof TimerBattleLayoutControls>, 'language' | 'autoOrientation'>;
  onClose(): void;
  onReset?(): void | Promise<void>;
  keys: readonly string[];
  onKeyChange(playerId: number, key: string): void;
  precision?: Setting<number> & { options?: readonly number[] };
  inspection?: Setting<number> & { options?: readonly number[] };
  hold?: Setting<number> & { disabled?: boolean };
  preview?: Setting<boolean>;
  hideTime?: Setting<boolean>;
  syncStart?: Setting<boolean>;
  source?: ReactNode;
  children?: ReactNode;
}
const COPY = {
  en: { sync: 'Start together', settings: 'Settings', reset: 'Clear battle results', confirm: 'Clear all results in the current battle session? This cannot be undone. Your settings will be kept.', resetHint: 'Clears this battle session’s results, not its settings.', keys: 'Key bindings', player: 'Player', press: 'Press a key…', space: 'Space', precision: 'Precision', inspection: 'Inspection', off: 'Off', hold: 'Hold to start', preview: 'Show scramble preview', hide: 'Hide running time' },
  zh: { sync: '同时开始', settings: '设置', reset: '清空对战成绩', confirm: '清空当前对战会话的全部成绩？此操作无法撤销，设置会保留。', resetHint: '清空当前对战会话的成绩，保留设置。', keys: '按键', player: '玩家', press: '按任意键…', space: '空格', precision: '精度', inspection: '观察', off: '关闭', hold: '按住起表', preview: '显示打乱图', hide: '隐藏计时读数' },
};
export function TimerBattleKeyBindings({ language, keys, onChange }: { language: 'en' | 'zh'; keys: readonly string[]; onChange(playerId: number, key: string): void }) {
  const copy = COPY[language];
  const [recording, setRecording] = useState<number | null>(null);
  useEffect(() => {
    if (recording === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (event.key === 'Escape') { setRecording(null); return; }
      if (!isLocalBattleAssignableKey(event.key) || event.repeat) return;
      onChange(recording, event.key); setRecording(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recording, onChange]);
  return <fieldset className="timer-battle-key-bindings"><legend>{copy.keys}</legend>{keys.map((key, id) => <div key={id}>
    <span>{copy.player} {id + 1}</span><button type="button" aria-pressed={recording === id} onClick={() => setRecording(recording === id ? null : id)}>
      {recording === id ? copy.press : key === ' ' ? copy.space : key.length === 1 ? key.toUpperCase() : key}
    </button>
  </div>)}</fieldset>;
}
export function TimerBattleSettings({ language, layout, onClose, keys, onKeyChange, precision, inspection, hold, preview, hideTime, syncStart, source, children, onReset }: TimerBattleSettingsProps) {
  const copy = COPY[language];
  const confirmDialog = useTimerConfirm();
  const [resetting, setResetting] = useState(false);
  const [category, setCategory] = useState<TimerSettingCategoryId>('timer');
  const categories: TimerSettingCategoryId[] = ['timer'];
  if (source) categories.push('scramble');
  if (layout || preview || children) categories.push('appearance');
  if (onReset) categories.push('data');
  return <TimerSettingsPanel language={language} onClose={onClose} categories={categories}
    activeCategory={category} onCategoryChange={setCategory}>
    {category === 'timer' && <div className="settings-section timer-battle-settings">
      {precision && (() => {
        const items = (precision.options ?? [0, 1, 2, 3]).map((value) => ({ value, label: `${(10 ** -value).toFixed(value)}s` }));
        return (
          <div className="settings-row">
            <span className="settings-row-label">{copy.precision}</span>
            <span className="settings-row-control">
              <CompactSelect<number>
                className="settings-row-compact-select"
                ariaLabel={copy.precision}
                value={precision.value}
                label={items.find(item => item.value === precision.value)?.label ?? `${(10 ** -precision.value).toFixed(precision.value)}s`}
                items={items}
                onChange={precision.onChange}
                mobileSheet
                showArrow
                dataNoTimer
              />
            </span>
          </div>
        );
      })()}
      {inspection && (() => {
        const formatInspection = (value: number) => value === 0 ? copy.off : value === 9999 ? '∞' : `${value}s`;
        const items = (inspection.options ?? [0, 15]).map((value) => ({ value, label: formatInspection(value) }));
        return (
          <div className="settings-row">
            <span className="settings-row-label">{copy.inspection}</span>
            <span className="settings-row-control">
              <CompactSelect<number>
                className="settings-row-compact-select"
                ariaLabel={copy.inspection}
                value={inspection.value}
                label={formatInspection(inspection.value)}
                items={items}
                onChange={inspection.onChange}
                mobileSheet
                showArrow
                dataNoTimer
              />
            </span>
          </div>
        );
      })()}
      {hold && <label>{copy.hold}<span className="timer-battle-hold-control"><span>{(hold.value / 1000).toFixed(2)}s</span><input type="range" disabled={hold.disabled} min={0} max={1000} step={50} value={hold.value} onChange={(event) => hold.onChange(Number(event.target.value))} /></span></label>}
      {syncStart && <BoolToggle label={copy.sync} {...syncStart} />}
      {hideTime && <BoolToggle label={copy.hide} {...hideTime} />}
      {keys.length > 0 && <TimerBattleKeyBindings language={language} keys={keys} onChange={onKeyChange} />}
    </div>}
    {category === 'scramble' && <div className="settings-section timer-battle-settings">{source}</div>}
    {category === 'appearance' && <div className="settings-section timer-battle-settings">
      {layout && <TimerBattleLayoutControls {...layout} language={language} autoOrientation={false} />}
      {preview && <BoolToggle label={copy.preview} {...preview} />}
      {children}
    </div>}
    {category === 'data' && onReset && <div className="timer-battle-settings-reset"><p>{copy.resetHint}</p><button type="button" disabled={resetting} onClick={async () => {
        if (!await confirmDialog({ message: copy.confirm, destructive: true, confirmLabel: copy.reset })) return;
        setResetting(true);
        try { await onReset(); onClose(); } catch { /* Host reports persistence failure. */ }
        finally { setResetting(false); }
      }}>{copy.reset}</button></div>}
  </TimerSettingsPanel>;
}
