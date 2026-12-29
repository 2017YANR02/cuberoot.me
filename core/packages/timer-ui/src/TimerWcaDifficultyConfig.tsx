import type { DifficultyHost } from './NativeDifficultyDialog';
import { TimerDifficultyEditor, difficultyColor, difficultyMethod, useDifficultyVisibility } from './TimerDifficultyEditor';
import { TimerMenuPresence } from './TimerMenuSurface';
import BoolToggle from './BoolToggle';
import './compact-select.css';
import {
  normalizeTimerWcaDifficultySettings,
  reconcileTimerWcaDifficultySettings,
  timerColorSubsetOption,
  timerInclusiveRange,
  timerWcaDifficultyRangePatch,
  timerWcaDraftQuery,
  timerWcaDifficultyStagesOf,
  timerWcaDifficultyUiModel,
  timerWcaSupportsDifficulty,
  type TimerWcaDifficultyCatalog,
  type TimerWcaDifficultyCoverage,
  type TimerWcaDifficultyDataAdapter,
  type TimerWcaDifficultySettings,
  type TimerWcaSourceSettings,
} from '@cuberoot/shared/timer';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { TimerDifficultyHelp } from './TimerDifficultyHelp';
import type { TimerUiLanguage } from './TimerColorSubsetPicker';

export interface TimerWcaDifficultyLabels {
  colorSubsetAriaLabel: string;
  difficulty: string;
  difficultyAriaLabel: string;
  merge: string;
  mergeAriaLabel: string;
  mergeHelp: string;
  methodAriaLabel: string;
  methodLabel(key: string): string;
  rangeAriaLabel: string;
  scrambleLengthRangeAriaLabel: string;
  stageAriaLabel: string;
  stageLabel(key: string): string;
  unindexedCompetition: string;
}

export interface TimerWcaDifficultyConfigProps {
  nativeDifficulty?: DifficultyHost;
  onOpenChange?(open: boolean): void;
  adapter: TimerWcaDifficultyDataAdapter;
  disabled?: boolean;
  language: TimerUiLanguage;
  labels: TimerWcaDifficultyLabels;
  /** Reports the exact coverage state used by pool identity/filtering. */
  onCoverageChange?(coverage: TimerWcaDifficultyCoverage): void;
  onChange(patch: Partial<TimerWcaDifficultySettings>): void;
  settings: TimerWcaSourceSettings;
  /** Optional source-row destination for Merge + Difficulty controls. */
  topControlsSlot?: HTMLElement | null;
  /** Optional timer-topbar destination for Difficulty only. */
  toggleSlot?: HTMLElement | null;
  /** Settings destination for Merge; null hides it while settings are closed. */
  mergeSlot?: HTMLElement | null;
  wcaEventId: string | null | undefined;
}

const EMPTY_CATALOG: TimerWcaDifficultyCatalog = {
  distribution: null,
  eventLengths: null,
  layout: null,
};

/** Complete WCA difficulty UI/normalization shared verbatim by every timer host. */
export function TimerWcaDifficultyConfig({
  adapter,
  nativeDifficulty, disabled = false, onOpenChange,
  language,
  labels,
  onChange: persist,
  onCoverageChange,
  settings: savedSettings,
  topControlsSlot,
  toggleSlot,
  mergeSlot,
  wcaEventId,
}: TimerWcaDifficultyConfigProps) {
  const [catalog, setCatalog] = useState<TimerWcaDifficultyCatalog>(EMPTY_CATALOG);
  const [coverage, setCoverage] = useState<TimerWcaDifficultyCoverage>('idle');
  const [draft, setDraft] = useState<Partial<TimerWcaDifficultySettings> | null>(null);
  const difficultyTriggerRef = useRef<HTMLButtonElement>(null);
  const settings = { ...savedSettings, ...draft };
  const onChange = (patch: Partial<TimerWcaDifficultySettings>) => {
    if (draft !== null) setDraft(current => current === null ? null : { ...current, ...patch });
    else persist(patch);
  };
  const normalized = normalizeTimerWcaDifficultySettings(settings);

  useEffect(() => {
    let current = true;
    setCatalog(EMPTY_CATALOG);
    void adapter.loadCatalog().then((value) => {
      if (current) setCatalog(value);
    });
    return () => { current = false; };
  }, [adapter]);

  useEffect(() => {
    let current = true;
    if (settings.wcaScrambleMode !== 'comp'
      || !settings.wcaComp
      || !wcaEventId
      || !timerWcaSupportsDifficulty(wcaEventId)) {
      setCoverage('idle');
      return () => { current = false; };
    }
    const cached = adapter.getCompetitionCoverage(settings.wcaComp, wcaEventId);
    if (cached !== null) {
      setCoverage(cached ? 'indexed' : 'unindexed');
      return () => { current = false; };
    }
    setCoverage('loading');
    void adapter.probeCompetitionCoverage(
      settings.wcaComp,
      settings.wcaCompName,
      wcaEventId,
    ).then((value) => {
      if (!current) return;
      setCoverage(value === true ? 'indexed' : value === false ? 'unindexed' : 'unknown');
    });
    return () => { current = false; };
  }, [adapter, settings.wcaComp, settings.wcaCompName, settings.wcaScrambleMode, wcaEventId]);

  useEffect(() => { onCoverageChange?.(coverage); }, [coverage, onCoverageChange]);

  const model = useMemo(() => timerWcaDifficultyUiModel(
    wcaEventId,
    normalized,
    catalog,
    coverage,
  ), [catalog, coverage, normalized, wcaEventId]);
  const modelSignature = JSON.stringify([
    model.canDifficulty,
    model.dataVariant,
    model.dataStage,
    model.selectedRange,
    model.stepMin,
    model.stepMax,
  ]);
  const settingsSignature = JSON.stringify([
    normalized.wcaDifficultyOn,
    normalized.wcaDiffVariant,
    normalized.wcaDiffStage,
    normalized.wcaDiffColors,
    normalized.wcaDiffSteps,
    normalized.wcaDiffMerged,
  ]);

  // While editing, reuse the same correction for preview, native thumb moves
  // and Apply. A closed dialog only needs it when the signatures change.
  const draftPatch = draft && reconcileTimerWcaDifficultySettings(normalized, model);
  useEffect(() => {
    const patch = draftPatch ?? reconcileTimerWcaDifficultySettings(normalized, model);
    if (Object.keys(patch).length) onChange(patch);
    // Primitive signatures prevent a host-created settings object from
    // retriggering normalization with no semantic change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelSignature, settingsSignature]);

  const canPreview = draft !== null && !disabled && model.canDifficulty && !model.locked;
  const selection = (value?: [number, number]) => ({
    ...draft,
    ...draftPatch,
    ...timerWcaDifficultyRangePatch(settings, model, value),
  });
  const preview = canPreview ? timerWcaDraftQuery(wcaEventId, { ...settings, ...selection() }, savedSettings) : '';
  const cancelPreview = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    if (preview) cancelPreview.current = adapter.prepareRandom?.(preview);
    return () => { cancelPreview.current?.(); cancelPreview.current = undefined; };
  }, [adapter, preview]);

  useDifficultyVisibility(draft !== null, disabled || !model.canDifficulty, setDraft, onOpenChange);
  if (!model.canDifficulty) return null;

  const colorOption = timerColorSubsetOption(normalized.wcaDiffColors);

  const variantModel = (variant: string, stage?: string) => timerWcaDifficultyUiModel(wcaEventId, {
    ...normalized, wcaDiffVariant: variant, ...(stage && { wcaDiffStage: stage }),
  }, catalog, coverage);

  const difficultyToggle = (
    <button ref={difficultyTriggerRef} type="button" className="timer-difficulty-trigger" aria-haspopup="dialog"
      aria-expanded={draft !== null} data-active={(!model.locked && savedSettings.wcaDifficultyOn) || undefined}
      onClick={() => setDraft(current => current ? null : { wcaDifficultyOn: true })} disabled={disabled}>
      {labels.difficulty}
    </button>
  );
  const mergeControl = model.canMerge && savedSettings.wcaDifficultyOn && !model.locked ? (
    <span className={mergeSlot !== undefined ? 'settings-row settings-row-boolean' : 'timer-wca-difficulty-control settings-row-tight-group'}>
      <span className="timer-wca-difficulty-label settings-row-label">
        {labels.merge}
        <TimerDifficultyHelp content={labels.mergeHelp} hover label={labels.merge} question />
      </span>
      <span className="settings-row-control">
        <BoolToggle label="" value={savedSettings.wcaDiffMerged} onChange={wcaDiffMerged => persist({ wcaDiffMerged })} ariaLabel={labels.mergeAriaLabel} disabled={disabled} />
      </span>
    </span>
  ) : null;
  const localControls: ReactNode = (!toggleSlot || (mergeSlot === undefined && mergeControl)) ? (
    <div className="timer-wca-difficulty-top-row">
      {mergeSlot === undefined && mergeControl}
      {!toggleSlot && difficultyToggle}
    </div>
  ) : null;

  return (
    <>
      {topControlsSlot ? createPortal(<>{mergeSlot === undefined && mergeControl}{!toggleSlot && difficultyToggle}</>, topControlsSlot) : localControls}
      {toggleSlot && createPortal(difficultyToggle, toggleSlot)}
      {mergeSlot && createPortal(mergeControl, mergeSlot)}
      <TimerMenuPresence animate={!nativeDifficulty && !disabled}>{!disabled && draft !== null && (
        <TimerDifficultyEditor variant="wca" nativeDifficulty={nativeDifficulty} anchorRef={difficultyTriggerRef}
          language={language} disabled={disabled} canApply={!model.locked}
          fields={normalized.wcaDifficultyOn ? [
            ...(model.showColors ? [{ ...difficultyColor(colorOption.key, language, wcaDiffColors => onChange({ wcaDiffColors }),
              labels.colorSubsetAriaLabel), disabled: model.locked }] : []),
            difficultyMethod({ method: model.uiVariant, stage: model.dataStage, methods: model.variantOptions,
              isZh: language === 'zh', stagesDisabled: model.locked, stagesOf: timerWcaDifficultyStagesOf }, (variant, stage) => {
                const next = variantModel(variant, stage);
                onChange({ wcaDiffVariant: next.dataVariant, wcaDiffStage: next.dataStage });
              }),
          ] : []}
          range={normalized.wcaDifficultyOn && !model.locked ? { min: model.stepMin, max: model.stepMax,
            marks: model.marks, value: [...model.selectedRange],
            ariaLabel: model.isLength ? labels.scrambleLengthRangeAriaLabel : labels.rangeAriaLabel } : undefined}
          notice={model.locked ? { text: labels.unindexedCompetition } : undefined}
          onRange={value => onChange({ wcaDiffSteps: timerInclusiveRange(...value) })}
          onPreviewRange={nativeDifficulty && canPreview ? value => {
            // UIKit owns the moving thumb. Updating the dialog mid-drag would
            // replace its native view, so just pass the pending range to HTTP.
            cancelPreview.current?.();
            const query = timerWcaDraftQuery(wcaEventId, { ...settings, ...selection(value) }, savedSettings);
            if (query) cancelPreview.current = adapter.prepareRandom?.(query);
          } : undefined}
          onApply={value => persist(selection(value))}
          onClear={() => persist({ wcaDifficultyOn: false })} onClose={() => setDraft(null)} />
      )}</TimerMenuPresence>
    </>
  );
}
