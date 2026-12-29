'use client';
import type { DifficultyHost } from './NativeDifficultyDialog';
import { TimerDifficultyEditor, difficultyColor, difficultyStage, useDifficultyVisibility } from './TimerDifficultyEditor';
import { TimerMenuPresence } from './TimerMenuSurface';

import './compact-select.css';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  TIMER_RANDOM_DIFFICULTY_COPY as COPY,
  timerRandomDifficultySelection,
  timerRandomDifficultyStagesOf,
  timerRandomDifficultyUiModel,
  type TimerRandomDifficultySettings,
} from '@cuberoot/shared/timer/random-difficulty';
import {
  TIMER_CROSS_WCA_NOTICE, timerCrossStage, timerCrossLevel, timerCrossRange, timerInclusiveRange,
  type TimerCrossLevel,
} from '@cuberoot/shared/timer/wca-difficulty';
import type { TimerWcaSourceSettings } from '@cuberoot/shared/timer';
import type { TimerUiLanguage } from './TimerColorSubsetPicker';

export interface TimerRandomDifficultyConfigProps {
  onWca(patch: Partial<TimerWcaSourceSettings>): void;
  nativeDifficulty?: DifficultyHost;
  onOpenChange?(open: boolean): void;
  disabled?: boolean;
  language: TimerUiLanguage;
  settings: TimerRandomDifficultySettings;
  onChange: (patch: Partial<TimerRandomDifficultySettings>) => void;
  /** 「难度」按钮的落点(计时器顶栏)。同 WcaSourceConfig 的 toggleSlot,不传就留在本组件顶行。 */
  toggleSlot?: HTMLElement | null;
}

export function TimerRandomDifficultyConfig({
  nativeDifficulty, disabled = false, onOpenChange,
  language,
  onWca, onChange: persist,
  settings: savedSettings,
  toggleSlot,
}: TimerRandomDifficultyConfigProps) {
  const [draft, setDraft] = useState<Partial<TimerRandomDifficultySettings> | null>(null);
  useDifficultyVisibility(draft !== null, disabled, setDraft, onOpenChange);
  const difficultyTriggerRef = useRef<HTMLButtonElement>(null);
  const [level, setLevel] = useState<TimerCrossLevel>('medium');
  const settings = { ...savedSettings, ...draft };
  const stage = settings.genDiffStage;
  const wcaOnly = !timerRandomDifficultyStagesOf('std').includes(stage);
  const model = timerRandomDifficultyUiModel(settings);
  const update = (patch: Partial<TimerRandomDifficultySettings>) => setDraft(current => current && { ...current, ...patch });
  const toggle = () => {
    if (draft) return setDraft(null);
    const initial = timerCrossStage(savedSettings.genDiffVariant === 'std' ? savedSettings.genDiffStage : '').id;
    setLevel(initial === stage ? timerCrossLevel(stage, settings.genDiffSteps, model.allowed) : 'medium');
    setDraft({ genDiffOn: true, ...timerRandomDifficultySelection('std', initial) });
  };
  const apply = () => {
    const steps = timerInclusiveRange(...timerCrossRange(stage, level, wcaOnly ? undefined : model.allowed));
    if (wcaOnly) {
      onWca({ wcaScrambleMode: 'date', wcaDifficultyOn: true, wcaDiffVariant: 'std',
        wcaDiffStage: stage, wcaDiffColors: settings.genDiffColors, wcaDiffSteps: steps });
    } else persist({ ...draft, genDiffSteps: steps });
  };

  const diffToggle = (
    <button ref={difficultyTriggerRef} type="button" className="timer-difficulty-trigger" aria-haspopup="dialog"
      aria-expanded={draft !== null} data-active={savedSettings.genDiffOn || undefined}
      onClick={toggle} disabled={disabled}>
      {COPY.difficulty[language]}
    </button>
  );
  return (
    <>
      {/* 设置仅在弹窗中显示，来源条不留空的内联面板。 */}
      {toggleSlot && createPortal(diffToggle, toggleSlot)}
      {!toggleSlot && diffToggle}
      <TimerMenuPresence animate={!nativeDifficulty && !disabled}>{!disabled && draft !== null && (
        <TimerDifficultyEditor variant="random" nativeDifficulty={nativeDifficulty} anchorRef={difficultyTriggerRef}
          language={language} disabled={disabled}
          fields={[
            difficultyColor(settings.genDiffColors, language, genDiffColors => update({ genDiffColors })),
            difficultyStage(stage, language, genDiffStage => update({ genDiffStage })),
          ]}
          level={level} onLevel={setLevel}
          notice={wcaOnly ? { text: TIMER_CROSS_WCA_NOTICE[language] } : undefined}
          onApply={apply}
          onClear={() => persist({ genDiffOn: false })} onClose={() => setDraft(null)} />
      )}</TimerMenuPresence>
    </>
  );
}
