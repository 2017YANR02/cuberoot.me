import { Fragment, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import {
  TIMER_COLOR_HEX, TIMER_COLOR_NAMES, TIMER_COLOR_SWATCH_ORDER, timerColorSubsetGroups,
  timerColorSubsetOption, timerInclusiveRange, type TimerColorLetter,
} from '@cuberoot/shared/timer';
import { NativeDifficultyDialog, type DifficultyHost } from './NativeDifficultyDialog';
import { SubsetColorPicker, type TimerUiLanguage } from './TimerColorSubsetPicker';
import { MethodMenu, methodStageMenu } from './TimerPuzzlePicker';
import { DifficultyClose, DifficultyFooter, DifficultySurface, difficultyActions, difficultyCloseLabel } from './TimerDifficultyDialog';
import { CompactSelect } from './CompactSelect';
import './compact-select.css';
import { TimerDifficultyHelp } from './TimerDifficultyHelp';
import { TimerDifficultySlider, type TimerDifficultyRange } from './TimerRangeSlider';

// Both native and web editors must release the input guard on unmount, even
// when the source changes without going through Apply or Cancel.
export function useDifficultyVisibility(open: boolean, blocked: boolean, discard: (value: null) => void,
  onOpenChange?: (open: boolean) => void) {
  const notify = useRef(onOpenChange);
  notify.current = onOpenChange;
  useLayoutEffect(() => {
    if (!open) return;
    if (blocked) {
      discard(null);
      return;
    }
    notify.current?.(true);
    return () => notify.current?.(false);
  }, [blocked, discard, open]);
}

type Option = { id: string; label: string; disabled?: boolean; children?: readonly Option[]; colors?: string[]; group?: string };
interface Field {
  id: string;
  value: string;
  options: readonly Option[];
  caption?: string;
  colors?: string[];
  disabled?: boolean;
  ariaLabel?: string;
  onSelect(value: string): void;
  render?(disabled: boolean): ReactNode;
}

export function difficultyColor(value: string, language: TimerUiLanguage, onSelect: Field['onSelect'], ariaLabel?: string): Field {
  const current = timerColorSubsetOption(value);
  const swatch = (colors: readonly TimerColorLetter[]) => TIMER_COLOR_SWATCH_ORDER.filter(c => colors.includes(c)).map(c => TIMER_COLOR_HEX[c]);
  return {
    id: 'color', value: current.key, colors: swatch(current.colors), ariaLabel, onSelect,
    options: timerColorSubsetGroups(language).flatMap(group => group.options.map(option => ({
      id: option.key, group: group.label, label: option.colors.map(c => TIMER_COLOR_NAMES[c][language]).join(' '),
      colors: swatch(option.colors),
    }))),
    render: disabled => <SubsetColorPicker glassOptics="frosted" language={language} ariaLabel={ariaLabel} disabled={disabled}
      sel={{ colorMode: current.mode, selectedColors: [...current.colors], subsetKey: current.key, selectByKey: onSelect }} />,
  };
}

export function difficultyMethod(props: Parameters<typeof methodStageMenu>[0], select: (method: string, stage: string) => void): Field {
  const menu = methodStageMenu(props);
  const onSelect = (id: string) => {
    const [method, stage] = JSON.parse(id) as [string, string];
    select(method, stage);
  };
  return {
    id: 'method', value: menu.selectedEvent, caption: menu.triggerLabel, ariaLabel: menu.puzzleLabel,
    options: menu.groups[0].items, onSelect,
    render: disabled => <MethodMenu {...menu} disabled={disabled} onSelect={onSelect} />,
  };
}

type Interval = [number, number];
interface Notice { text: string; help?: { text: string; label: string } }

export function TimerDifficultyEditor({ nativeDifficulty, anchorRef, language, variant, fields, range, notice,
  disabled = false, canApply = true, onRange, onPreviewRange, onApply, onClear, onClose }: {
  nativeDifficulty?: DifficultyHost;
  anchorRef: RefObject<HTMLButtonElement | null>;
  language: TimerUiLanguage;
  variant: 'random' | 'wca';
  fields: Field[];
  range?: TimerDifficultyRange;
  notice?: Notice;
  disabled?: boolean;
  canApply?: boolean;
  onRange(value: Interval): void;
  onPreviewRange?(value: Interval): void;
  onApply(value?: Interval): void;
  onClear(): void;
  onClose(): void;
}) {
  const rows = [
    { kind: 'fields' as const, fields, close: difficultyCloseLabel[language] },
    ...(range ? [{ kind: 'range' as const, ...range, preview: !!onPreviewRange, values: range.allowed ?? timerInclusiveRange(range.min, range.max) }] : []),
    ...(notice ? [{ kind: 'notice' as const, ...notice }] : []),
    { kind: 'actions' as const, actions: difficultyActions(language, disabled, canApply) },
  ];
  const act = (action: 'clear' | 'apply', value?: Interval) => {
    if (disabled || (action === 'apply' && !canApply)) return;
    if (action === 'clear') onClear();
    else onApply(value);
    onClose();
  };
  if (nativeDifficulty) return <NativeDifficultyDialog host={nativeDifficulty} anchor={anchorRef}
    config={{ language, disabled, rows }} onEvent={event => {
      const moved = range && event.lo !== undefined && event.hi !== undefined
        && (event.lo !== range.value[0] || event.hi !== range.value[1]);
      const value: Interval | undefined = moved ? [event.lo!, event.hi!] : undefined;
      if (event.action === 'cancel') onClose();
      else if (event.action === 'preview') {
        if (!disabled && event.lo !== undefined && event.hi !== undefined) onPreviewRange?.([event.lo, event.hi]);
      } else if (event.action === 'field') {
        const field = fields.find(item => item.id === event.field);
        if (!field || field.disabled || disabled || event.value === undefined) return;
        if (value) onRange(value);
        field.onSelect(event.value);
      } else act(event.action, value);
    }} />;
  const prefix = 'timer-' + variant + '-difficulty';
  return <DifficultySurface anchorRef={anchorRef} language={language} onClose={onClose}>
    {rows.map(row => {
      switch (row.kind) {
        case 'fields': return <Fragment key={row.kind}>
          <DifficultyClose label={row.close} onClose={onClose} />
          {row.fields.length > 0 && <div className={prefix + '-options'}>{row.fields.map(field =>
            <Fragment key={field.id}>{field.render ? field.render(disabled || !!field.disabled) : (
              <CompactSelect
                className={prefix + '-select'}
                ariaLabel={field.ariaLabel ?? field.id}
                value={field.value}
                label={field.options.find(option => option.id === field.value)?.label ?? field.value}
                items={field.options.map(option => ({ value: option.id, label: option.label, disabled: option.disabled }))}
                disabled={disabled || field.disabled}
                onChange={field.onSelect}
                mobileSheet
                showArrow
                dataNoTimer
              />
            )}</Fragment>
          )}</div>}
        </Fragment>;
        case 'range': return <div key={row.kind} className={prefix + '-range'}>
          <TimerDifficultySlider {...row} onChange={onRange} disabled={disabled} /></div>;
        case 'notice': return <div key={row.kind} className={prefix + (row.help ? '-hint' : '-warning')} role="status">
          {row.text}{row.help && <TimerDifficultyHelp content={row.help.text} label={row.help.label} />}</div>;
        case 'actions': return <DifficultyFooter key={row.kind} actions={row.actions} select={act} />;
      }
    })}
  </DifficultySurface>;
}
