import BoolToggle from './BoolToggle';
import { CompactSelect } from './CompactSelect';
import './compact-select.css';

import { useEffect, useState } from 'react';
import { hasTrainingSolution, TRAINING_GOALS, formatTargetTime, parseTargetTime, parseDailySolveGoal, timerSettingFieldContract,
  TRAINING_START_MODES, TRAINING_START_MODE_COPY, timerSupportsTrainingTiming,
  TIMER_TRAINING_COPY, timerRoundFormatChoices, timerTrainingTargetPatch,
  type EventId, type RoundConfig, type RoundFormat, type TimerSettingCopy, type TimerSettingFieldId, type TimerTrainingSettings } from '@cuberoot/shared/timer';
import { TimerSettingRow, TimerSettingsSection } from './TimerTimingSettingsSections';

export function TimerTrainingTimingStatus({ event, mode, phase, matched, language }: {
  event?: EventId;
  mode?: TimerTrainingSettings['trainingStartMode']; phase: string; matched: boolean; language: 'en' | 'zh';
}) {
  const copy = mode && phase === 'inspecting'
    ? { zh: '观察中，起手后自动记录分段', en: 'Observing, turn to record the attempt' }
    : mode === 'manual' && (phase === 'idle' || phase === 'stopped') && matched
      ? { zh: '按空格或点击计时区开始观察', en: 'Press Space or tap the timer to start observation' } : null;
  if (!copy && event && hasTrainingSolution(event) && (phase === 'idle' || phase === 'stopped')) {
    return <div className="timer-training-goal">{TRAINING_GOALS[event][language]}</div>;
  }
  return copy ? <div className="timer-live-tps">{copy[language]}</div> : null;
}

export const TIMER_TRAINING_SETTING_FIELD_IDS = [
  'settings.training.start-mode',
  'settings.training.target-time', 'settings.training.daily-goal', 'settings.training.round-enabled',
  'settings.training.round-format', 'settings.training.round-cutoff', 'settings.training.round-time-limit',
  'settings.training.round-cumulative',
] as const satisfies readonly TimerSettingFieldId[];

interface Props {
  value: TimerTrainingSettings;
  onChange(patch: Partial<TimerTrainingSettings>): void;
  localize(copy: TimerSettingCopy): string;
}

/** Original Web editing semantics, shared with all installed clients. */
export function TimerGoalSettings({ value: s, onChange: updateSettings, localize: tr, event, trainingTiming = false }: Props & { event: EventId; trainingTiming?: boolean }) {
  // Target-time input is a free-form string while editing; commit on blur /
  // Enter. Empty / invalid / non-positive → clear the per-event target.
  const currentTargetMs: number | null = (() => {
    const v = s.targetMsByEvent[event];
    return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;
  })();
  const [targetInput, setTargetInput] = useState<string>(() => formatTargetTime(currentTargetMs));
  // Keep input in sync when user changes event while modal is open.
  useEffect(() => {
    setTargetInput(formatTargetTime(currentTargetMs));
  }, [event, currentTargetMs]);

  function commitTargetInput(raw: string): void {
    const parsed = parseTargetTime(raw);
    updateSettings(timerTrainingTargetPatch(s, event, parsed));
    setTargetInput(formatTargetTime(parsed));
  }

  // Daily solve-count goal — free-form string while editing, commit on
  // blur / Enter. Empty / 0 / non-positive → null (disable the pill).
  const currentDailyGoal: number | null =
    typeof s.dailySolveGoal === 'number' && Number.isFinite(s.dailySolveGoal) && s.dailySolveGoal > 0
      ? Math.floor(s.dailySolveGoal)
      : null;
  const [goalInput, setGoalInput] = useState<string>(() =>
    currentDailyGoal === null ? '' : String(currentDailyGoal),
  );
  useEffect(() => {
    setGoalInput(currentDailyGoal === null ? '' : String(currentDailyGoal));
  }, [currentDailyGoal]);
  function commitGoalInput(raw: string): void {
    const parsed = parseDailySolveGoal(raw);
    updateSettings({ dailySolveGoal: parsed });
    setGoalInput(parsed === null ? '' : String(parsed));
  }

  return <>
          {trainingTiming && timerSupportsTrainingTiming(event) && <TimerSettingRow
            field={timerSettingFieldContract('settings.training.start-mode')}
            label={tr(timerSettingFieldContract('settings.training.start-mode').copy)}>
            <CompactSelect
              className="settings-row-compact-select"
              value={s.trainingStartMode}
              label={tr(TRAINING_START_MODE_COPY[s.trainingStartMode])}
              ariaLabel={tr(timerSettingFieldContract('settings.training.start-mode').copy)}
              items={TRAINING_START_MODES.map(mode => ({ value: mode, label: tr(TRAINING_START_MODE_COPY[mode]) }))}
              onChange={trainingStartMode => updateSettings({ trainingStartMode })}
              mobileSheet
              showArrow
              dataNoTimer
            />
            <span className="hint">{tr({ zh: '连接智能魔方后，起手前用时包含停顿、转体和起手 U 调整。公式主体开始后计为执行。训练不计 WCA 观察罚时。', en: 'With a smart cube, time before execution includes pauses, rotations and leading U turns. Execution starts with the algorithm. WCA inspection penalties do not apply.' })}</span>
          </TimerSettingRow>}
          <TimerSettingRow field={timerSettingFieldContract('settings.training.target-time')} label={tr(timerSettingFieldContract('settings.training.target-time').copy)}>
            <input
              autoComplete="off"
              className="settings-row-control-input"
              type="text"
              aria-label={tr(timerSettingFieldContract('settings.training.target-time').copy)}
              value={targetInput}
              placeholder={tr(TIMER_TRAINING_COPY.targetPlaceholder)}
              onChange={(e) => setTargetInput(e.target.value)}
              onBlur={(e) => commitTargetInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') commitTargetInput((e.target as HTMLInputElement).value); }}
            />

          </TimerSettingRow>
          <TimerSettingRow field={timerSettingFieldContract('settings.training.daily-goal')} label={tr(timerSettingFieldContract('settings.training.daily-goal').copy)}>
            <input
              className="settings-row-control-input"
              type="number"
              min={0}
              step={1}
              aria-label={tr(timerSettingFieldContract('settings.training.daily-goal').copy)}
              value={goalInput}
              style={{ width: '100%' }}
              placeholder={tr(TIMER_TRAINING_COPY.goalPlaceholder)}
              onChange={(e) => setGoalInput(e.target.value)}
              onBlur={(e) => commitGoalInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') commitGoalInput((e.target as HTMLInputElement).value); }}
            />

          </TimerSettingRow>

  </>;
}

export function TimerRoundSettings({ value: s, onChange, localize: tr }: Omit<Props, 'onChange'> & { onChange(patch: Partial<RoundConfig>): void }) {
  const settingLabel = (id: TimerSettingFieldId) => tr(timerSettingFieldContract(id).copy);
  // Round-simulation cutoff / time limit. Free-form while editing, committed on
  // blur or Enter, exactly like the target-time field above — and parsed by the
  // same `parseTargetTime`, so `1:00`, `60`, `10.50` all mean what they look like.
  const [roundCutoffInput, setRoundCutoffInput] = useState<string>(() => formatTargetTime(s.round.cutoffMs));
  const [roundLimitInput, setRoundLimitInput] = useState<string>(() => formatTargetTime(s.round.limitMs));
  useEffect(() => {
    setRoundCutoffInput(formatTargetTime(s.round.cutoffMs));
  }, [s.round.cutoffMs]);
  useEffect(() => {
    setRoundLimitInput(formatTargetTime(s.round.limitMs));
  }, [s.round.limitMs]);
  function commitRoundLimitField(field: 'cutoffMs' | 'limitMs', raw: string): void {
    const parsed = parseTargetTime(raw);
    onChange({ [field]: parsed });
    (field === 'cutoffMs' ? setRoundCutoffInput : setRoundLimitInput)(formatTargetTime(parsed));
  }

  return (
        <TimerSettingsSection

          title={settingLabel('settings.training.round-enabled')}
          headerControl={
            <span data-setting-id="settings.training.round-enabled">
              <BoolToggle
                label=""
                value={s.round.on}
                onChange={on => onChange({ on })}
                ariaLabel={settingLabel('settings.training.round-enabled')}
              />
            </span>
          }
        >
          {s.round.on && (
            <>
          <TimerSettingRow field={timerSettingFieldContract('settings.training.round-format')} label={tr(timerSettingFieldContract('settings.training.round-format').copy)}>
            {(() => {
              const formatItems = timerRoundFormatChoices(s.round.format).map(option => ({
                value: option.value as RoundFormat,
                label: tr(option.copy),
              }));
              return (
                <CompactSelect<RoundFormat>
                  className="settings-row-compact-select"
                  ariaLabel={tr(timerSettingFieldContract('settings.training.round-format').copy)}
                  value={s.round.format}
                  label={formatItems.find(item => item.value === s.round.format)?.label ?? formatItems[0].label}
                  items={formatItems}
                  onChange={format => onChange({ format })}
                  mobileSheet
                  showArrow
                  dataNoTimer
                />
              );
            })()}
          </TimerSettingRow>
          <TimerSettingRow field={timerSettingFieldContract('settings.training.round-cutoff')} label={tr(timerSettingFieldContract('settings.training.round-cutoff').copy)}>
            <input
              autoComplete="off"
              className="settings-row-control-input"
              type="text"
              aria-label={tr(timerSettingFieldContract('settings.training.round-cutoff').copy)}
              value={roundCutoffInput}
              placeholder={tr(TIMER_TRAINING_COPY.limitPlaceholder)}
              onChange={(e) => setRoundCutoffInput(e.target.value)}
              onBlur={(e) => commitRoundLimitField('cutoffMs', e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') commitRoundLimitField('cutoffMs', (e.target as HTMLInputElement).value); }}
            />
          </TimerSettingRow>
          <TimerSettingRow field={timerSettingFieldContract('settings.training.round-time-limit')} label={tr(timerSettingFieldContract('settings.training.round-time-limit').copy)}>
            <input
              autoComplete="off"
              className="settings-row-control-input"
              type="text"
              aria-label={tr(timerSettingFieldContract('settings.training.round-time-limit').copy)}
              value={roundLimitInput}
              placeholder={tr(TIMER_TRAINING_COPY.limitPlaceholder)}
              onChange={(e) => setRoundLimitInput(e.target.value)}
              onBlur={(e) => commitRoundLimitField('limitMs', e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') commitRoundLimitField('limitMs', (e.target as HTMLInputElement).value); }}
            />
            <span data-setting-id="settings.training.round-cumulative">
              <CompactSelect<'true' | 'false'>
                value={String(s.round.cumulative) as 'true' | 'false'}
                label={s.round.cumulative ? tr(TIMER_TRAINING_COPY.cumulative) : tr(TIMER_TRAINING_COPY.perAttempt)}
                items={[
                  { value: 'true', label: tr(TIMER_TRAINING_COPY.cumulative) },
                  { value: 'false', label: tr(TIMER_TRAINING_COPY.perAttempt) },
                ]}
                onChange={value => onChange({ cumulative: value === 'true' })}
                ariaLabel={settingLabel('settings.training.round-cumulative')}
                className="settings-row-compact-select"
                mobileSheet
                showArrow
                dataNoTimer
              />
            </span>
          </TimerSettingRow>
            </>
          )}
        </TimerSettingsSection>
  );
}
