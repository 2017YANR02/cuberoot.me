import type { DifficultyHost } from './NativeDifficultyDialog';
import { TimerDifficultyEditor, difficultyColor, difficultyStage, useDifficultyVisibility } from './TimerDifficultyEditor';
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
  timerCrossStage, timerCrossRange, timerCrossLevel, type TimerCrossLevel,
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
  const [level, setLevel] = useState<TimerCrossLevel>('medium');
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

  useEffect(() => {
    if (draft) return;
    const patch = reconcileTimerWcaDifficultySettings(normalized, model);
    if (Object.keys(patch).length) persist(patch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelSignature, settingsSignature, draft]);

  const canPreview = draft !== null && !disabled && model.canDifficulty && !model.locked;
  const depths = timerInclusiveRange(model.stepMin, model.stepMax);
  const selection = () => ({
    ...draft,
    ...timerWcaDifficultyRangePatch(settings, model, timerCrossRange(model.dataStage, level, depths)),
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

  const toggle = () => {
    if (draft) return setDraft(null);
    const stage = timerCrossStage(normalized.wcaDiffVariant === 'std' ? normalized.wcaDiffStage : '').id;
    setLevel(stage === normalized.wcaDiffStage ? timerCrossLevel(stage, normalized.wcaDiffSteps, depths) : 'medium');
    setDraft({ wcaDifficultyOn: true, wcaDiffVariant: 'std', wcaDiffStage: stage });
  };

  const difficultyToggle = (
    <button ref={difficultyTriggerRef} type="button" className="timer-difficulty-trigger" aria-haspopup="dialog"
      aria-expanded={draft !== null} data-active={(!model.locked && savedSettings.wcaDifficultyOn) || undefined}
      onClick={toggle} disabled={disabled}>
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
            difficultyStage(model.dataStage, language, wcaDiffStage => onChange({ wcaDiffStage })),
          ] : []}
          level={level} onLevel={setLevel}
          notice={model.locked ? { text: labels.unindexedCompetition } : undefined}
          onApply={() => persist(selection())}
          onClear={() => persist({ wcaDifficultyOn: false })} onClose={() => setDraft(null)} />
      )}</TimerMenuPresence>
    </>
  );
}
