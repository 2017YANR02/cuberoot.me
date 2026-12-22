import {
  TIMER_SETTING_FIELD_CONTRACTS,
  normalizeTimerHoldMs,
  TIMER_INPUT_MODES,
  TIMER_INPUT_MODE_COPY,
  timerInputMode,
  timerInputModePatch,
  normalizeTimerResultPrecision,
  normalizeTimerRunningPrecision,
  normalizeTimerTimingSettings,
  type TimerSettingCopy,
  type TimerSettingFieldContract,
  type TimerSettingFieldId,
  type TimerTimingSettings,
} from '@cuberoot/shared/timer';
import { CompactSelect } from './CompactSelect';
import './compact-select.css';
import { useEffect, useId, useState, type ReactNode } from 'react';

export interface TimerBooleanControlProps {
  disabled?: boolean;
  label: string;
  onChange: (value: boolean) => void;
  settingId: TimerSettingFieldId;
  value: boolean;
}

export interface TimerTimingSettingsSectionsProps {
  liveShare?: ReactNode;
  /** False keeps non-Timing settings categories out of the DOM, like Web SettingsPanel. */
  active?: boolean;
  /** Hosts with mandatory timing omit the legacy untimed-practice control. */
  timingRequired?: boolean;
  /** Room settings only expose the inspection and hold controls. */
  basicOnly?: boolean;
  /** An input device can require a fixed arming interval without overwriting the normal setting. */
  fixedHoldMs?: number;
  localize: (copy: TimerSettingCopy) => string;
  onChange: (patch: Partial<TimerTimingSettings>) => void;
  /** Platform visual primitive; this shared component owns the row and setting behavior. */
  renderBooleanControl: (props: TimerBooleanControlProps) => ReactNode;
  value: TimerTimingSettings;
}

const TIMER_TIMING_SECTION_COPY = {
  timing: { en: 'Timing', zh: '计时' },
  eventsAndSessions: { en: 'Events and sessions', zh: '项目与分组' },
  timingDisplay: { en: 'Display', zh: '显示' },
} as const satisfies Record<string, TimerSettingCopy>;

type TimingStoragePath = Exclude<keyof TimerTimingSettings, 'manualInput'>;

function timingField(storagePath: TimingStoragePath): TimerSettingFieldContract {
  const field = TIMER_SETTING_FIELD_CONTRACTS.find((candidate) => (
    candidate.category === 'timer' && candidate.storagePath === storagePath
  ));
  if (!field) throw new Error(`Missing timer timing setting contract: ${storagePath}`);
  return field;
}

const TIMING_FIELDS = {
  timingEnabled: timingField('timingEnabled'),
  inspectionSec: timingField('inspectionSec'),
  holdMs: timingField('holdMs'),
  autoSessionForEvent: timingField('autoSessionForEvent'),
  autoEventForSession: timingField('autoEventForSession'),
  hideTime: timingField('hideTime'),
  runningPrecision: timingField('runningPrecision'),
  precision: timingField('precision'),
} as const satisfies Record<TimingStoragePath, TimerSettingFieldContract>;

/** Exact contract-derived set rendered by this shared UI. */
export const TIMER_TIMING_SETTING_FIELD_IDS: readonly TimerSettingFieldId[] =
  TIMER_SETTING_FIELD_CONTRACTS
    .filter((field) => field.category === 'timer' && field.storagePath !== null
      && Object.hasOwn(TIMING_FIELDS, field.storagePath))
    .map((field) => field.id as TimerSettingFieldId);

function numberEnumValues(field: TimerSettingFieldContract): readonly number[] {
  if (field.value.kind !== 'enum' || !field.value.values) {
    throw new Error(`Expected enum setting contract: ${field.id}`);
  }
  const values = field.value.values.filter((value): value is number => typeof value === 'number');
  if (values.length !== field.value.values.length) {
    throw new Error(`Expected numeric enum setting contract: ${field.id}`);
  }
  return values;
}

function integerRule(field: TimerSettingFieldContract): Required<Pick<
  NonNullable<TimerSettingFieldContract['value']>,
  'min' | 'max' | 'step'
>> {
  const { max, min, step } = field.value;
  if (field.value.kind !== 'integer' || min === undefined || max === undefined || step === undefined) {
    throw new Error(`Expected bounded integer setting contract: ${field.id}`);
  }
  return { max, min, step };
}

const INSPECTION_VALUES = numberEnumValues(TIMING_FIELDS.inspectionSec);
const INSPECTION_OFF = INSPECTION_VALUES.find((value) => value === 0) ?? 0;
const INSPECTION_ON = INSPECTION_VALUES.find((value) => value > 0);
if (INSPECTION_ON === undefined) {
  throw new Error(`Inspection setting requires an enabled value: ${TIMING_FIELDS.inspectionSec.id}`);
}

const HOLD_RULE = integerRule(TIMING_FIELDS.holdMs);
const RUNNING_PRECISION_VALUES = numberEnumValues(TIMING_FIELDS.runningPrecision);
const RESULT_PRECISION_VALUES = numberEnumValues(TIMING_FIELDS.precision);

function precisionLabel(value: number): string {
  return value === 0 ? 'x' : `x.${'x'.repeat(value)}`;
}

export function TimerSettingsSection({
  children,
  headerControl,
  title,
}: {
  children: ReactNode;
  headerControl?: ReactNode;
  title?: string;
}) {
  return (
    <section className="settings-section">
      {(title || headerControl) && (
        <div className="settings-section-head">
          {title && <h4>{title}</h4>}
          {headerControl}
        </div>
      )}
      {children}
    </section>
  );
}

export function TimerSettingRow({
  children,
  field,
  label,
}: {
  children: ReactNode;
  field: TimerSettingFieldContract;
  label: string;
}) {
  const labelId = useId();
  return (
    <div className="settings-row" data-setting-id={field.id}>
      <span id={labelId} className="settings-row-label">{label}</span>
      <span className="settings-row-control" role="group" aria-labelledby={labelId}>
        {children}
      </span>
    </div>
  );
}

export function TimerBooleanSettingRow({
  disabled = false,
  field,
  hint,
  label,
  onChange,
  renderBooleanControl,
  value,
}: {
  disabled?: boolean;
  field: TimerSettingFieldContract;
  hint?: ReactNode;
  label: string;
  onChange: (value: boolean) => void;
  renderBooleanControl: TimerTimingSettingsSectionsProps['renderBooleanControl'];
  value: boolean;
}) {
  return (
    <div className="settings-row settings-row-boolean" data-setting-id={field.id}>
      <span className="settings-row-label">{label}</span>
      <span className="settings-row-control">
        {renderBooleanControl({
          disabled,
          label,
          onChange,
          settingId: field.id as TimerSettingFieldId,
          value,
        })}
      </span>
      {hint && <span className="hint settings-row-hint">{hint}</span>}
    </div>
  );
}

/**
 * The complete Web `/timer` Timing category UI.
 *
 * Field identity, order, copy, value ranges and normalization come from the
 * runtime-neutral settings contract. Hosts only persist a patch and inject
 * their already-canonical switch primitive.
 */
export function TimerTimingSettingsSections({
  liveShare,
  active = true,
  timingRequired = false,
  basicOnly = false,
  fixedHoldMs,
  localize,
  onChange,
  renderBooleanControl,
  value,
}: TimerTimingSettingsSectionsProps) {
  const settings = normalizeTimerTimingSettings(value);
  const [holdInput, setHoldInput] = useState(String(settings.holdMs));
  useEffect(() => setHoldInput(String(settings.holdMs)), [settings.holdMs, active]);
  const commitHold = () => {
    const holdMs = holdInput.trim() ? normalizeTimerHoldMs(Number(holdInput)) : settings.holdMs;
    setHoldInput(String(holdMs));
    if (holdMs !== settings.holdMs) onChange({ holdMs });
  };
  if (!active) return null;
  const label = (field: TimerSettingFieldContract) => localize(field.copy);

  return (
    <>
      {liveShare}
      <TimerSettingsSection title={basicOnly ? undefined : localize(TIMER_TIMING_SECTION_COPY.timing)}>
        {!timingRequired && !basicOnly && (
          <TimerSettingRow field={TIMING_FIELDS.timingEnabled} label={label(TIMING_FIELDS.timingEnabled)}>
            <CompactSelect
              className="settings-row-compact-select"
              ariaLabel={label(TIMING_FIELDS.timingEnabled)}
              items={TIMER_INPUT_MODES.map(mode => ({
                value: mode,
                label: localize(TIMER_INPUT_MODE_COPY[mode]),
              }))}
              label={localize(TIMER_INPUT_MODE_COPY[timerInputMode(settings)])}
              value={timerInputMode(settings)}
              mobileSheet
              showArrow
              dataNoTimer
              onChange={mode => onChange(timerInputModePatch(mode))}
            />
          </TimerSettingRow>
        )}
        <TimerBooleanSettingRow
          field={TIMING_FIELDS.inspectionSec}
          label={label(TIMING_FIELDS.inspectionSec)}
          onChange={(enabled) => onChange({ inspectionSec: enabled ? INSPECTION_ON : INSPECTION_OFF })}
          renderBooleanControl={renderBooleanControl}
          value={settings.inspectionSec > 0}
        />
        <TimerSettingRow field={TIMING_FIELDS.holdMs} label={label(TIMING_FIELDS.holdMs)}>
          <input
            className="settings-row-control-input"
            max={HOLD_RULE.max}
            min={HOLD_RULE.min}
            aria-label={label(TIMING_FIELDS.holdMs)}
            onChange={(event) => setHoldInput(event.target.value)}
            onBlur={commitHold}
            onKeyDown={event => { if (event.key === 'Enter') commitHold(); }}
            step={HOLD_RULE.step}
            type="number"
            disabled={fixedHoldMs !== undefined}
            value={fixedHoldMs ?? holdInput}
          />
        </TimerSettingRow>
      </TimerSettingsSection>

      {!basicOnly && <>
        <TimerSettingsSection title={localize(TIMER_TIMING_SECTION_COPY.timingDisplay)}>
          <TimerBooleanSettingRow
            field={TIMING_FIELDS.hideTime}
            label={label(TIMING_FIELDS.hideTime)}
            onChange={(hideTime) => onChange({ hideTime })}
            renderBooleanControl={renderBooleanControl}
            value={settings.hideTime}
          />

          <TimerSettingRow
            field={TIMING_FIELDS.runningPrecision}
            label={label(TIMING_FIELDS.runningPrecision)}
          >
            <CompactSelect
              className="settings-row-compact-select"
              ariaLabel={label(TIMING_FIELDS.runningPrecision)}
              items={RUNNING_PRECISION_VALUES.map(precision => ({
                value: precision,
                label: precisionLabel(precision),
              }))}
              label={precisionLabel(settings.runningPrecision)}
              value={settings.runningPrecision}
              mobileSheet
              showArrow
              dataNoTimer
              onChange={precision => onChange({
                runningPrecision: normalizeTimerRunningPrecision(precision),
              })}
            />
          </TimerSettingRow>
          <TimerSettingRow field={TIMING_FIELDS.precision} label={label(TIMING_FIELDS.precision)}>
            <CompactSelect
              className="settings-row-compact-select"
              ariaLabel={label(TIMING_FIELDS.precision)}
              items={RESULT_PRECISION_VALUES.map(precision => ({
                value: precision,
                label: precisionLabel(precision),
              }))}
              label={precisionLabel(settings.precision)}
              value={settings.precision}
              mobileSheet
              showArrow
              dataNoTimer
              onChange={precision => onChange({
                precision: normalizeTimerResultPrecision(precision),
              })}
            />
          </TimerSettingRow>
        </TimerSettingsSection>
        <TimerSettingsSection title={localize(TIMER_TIMING_SECTION_COPY.eventsAndSessions)}>
          <TimerBooleanSettingRow
            field={TIMING_FIELDS.autoSessionForEvent}
            label={label(TIMING_FIELDS.autoSessionForEvent)}
            onChange={(autoSessionForEvent) => onChange({ autoSessionForEvent })}
            renderBooleanControl={renderBooleanControl}
            value={settings.autoSessionForEvent}
          />
          <TimerBooleanSettingRow
            field={TIMING_FIELDS.autoEventForSession}
            label={label(TIMING_FIELDS.autoEventForSession)}
            onChange={(autoEventForSession) => onChange({ autoEventForSession })}
            renderBooleanControl={renderBooleanControl}
            value={settings.autoEventForSession}
          />
        </TimerSettingsSection>
      </>}

    </>
  );
}
