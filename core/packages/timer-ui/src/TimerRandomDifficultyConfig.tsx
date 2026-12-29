'use client';
import type { DifficultyHost } from './NativeDifficultyDialog';
import { TimerDifficultyEditor, difficultyColor, difficultyMethod, useDifficultyVisibility } from './TimerDifficultyEditor';
import { TimerMenuPresence } from './TimerMenuSurface';

/**
 * GenDiffConfig — 随机状态来源的「难度」子面板(3×3 族项目)。
 *
 * 与真题来源的难度筛(components/WcaSourceConfig)刻意同一套控件与口径:底色子集 + 方法 + 阶段 +
 * 步数区间。差别在实现 —— 那边是**从真题里筛**,这边是**直接生成**该难度的状态(lib/cross-trainer),
 * 所以真题库里稀有到查无的档(六色十字 0 步、10 步 XCross)这边照样出得来,且不需要网络。
 *
 * 多出来的一维是 F2L 槽位(or18 训练器的口径:定色 + 定槽)。选了多个底色时槽位序号在各色之间指的
 * 不是同一个槽,没有共同含义 → 直接隐掉,按「四槽取最优」算(= /scramble/stats 的 XCross 口径)。
 */

import './compact-select.css';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  EO_AXIS_LABELS,
  TIMER_RANDOM_DIFFICULTY_BEST_SLOT,
  TIMER_RANDOM_DIFFICULTY_COPY as COPY,
  reconcileTimerRandomDifficultySettings,
  timerRandomDifficultyRangePatch,
  timerRandomDifficultySelection,
  timerRandomDifficultyStagesOf,
  timerRandomDifficultyUiModel,
  type TimerRandomDifficultySettings,
} from '@cuberoot/shared/timer/random-difficulty';
import type { TimerUiLanguage } from './TimerColorSubsetPicker';

export interface TimerRandomDifficultyConfigProps {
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
  onChange: persist,
  settings: savedSettings,
  toggleSlot,
}: TimerRandomDifficultyConfigProps) {
  const [draft, setDraft] = useState<Partial<TimerRandomDifficultySettings> | null>(null);
  useDifficultyVisibility(draft !== null, disabled, setDraft, onOpenChange);
  const difficultyTriggerRef = useRef<HTMLButtonElement>(null);
  const settings = { ...savedSettings, ...draft };
  const onChange = (patch: Partial<TimerRandomDifficultySettings>) => {
    if (draft !== null) setDraft(current => current === null ? null : { ...current, ...patch });
    else persist(patch);
  };
  const text = (copy: Readonly<Record<TimerUiLanguage, string>>) => copy[language];
  const model = timerRandomDifficultyUiModel(settings);
  const { body, eoAxis, gapText, hi, lo, method, methods, pureEo, showColors, showSlots, slot, slotNames, stage } = model;
  useEffect(() => {
    const patch = reconcileTimerRandomDifficultySettings(settings, model);
    if (Object.keys(patch).length) onChange(patch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.genDiffOn, model.variant, stage, model.stepMin, model.allowed.at(-1), model.allowed.length]);

  const rangePatch = (value?: [number, number]) => value ? timerRandomDifficultyRangePatch(model, ...value) : {};

  const diffToggle = (
    <button ref={difficultyTriggerRef} type="button" className="timer-difficulty-trigger" aria-haspopup="dialog"
      aria-expanded={draft !== null} data-active={savedSettings.genDiffOn || undefined}
      onClick={() => setDraft(draft ? null : { genDiffOn: true })} disabled={disabled}>
      {text(COPY.difficulty)}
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
          fields={body ? [
            ...(showColors ? [difficultyColor(settings.genDiffColors, language, genDiffColors => onChange({ genDiffColors }))] : []),
            difficultyMethod({ method, stage, methods, stagesOf: timerRandomDifficultyStagesOf, isZh: language === 'zh' },
              (m, s) => onChange(timerRandomDifficultySelection(m, s))),
            ...(pureEo ? [{
              id: 'axis', value: String(eoAxis), ariaLabel: text(COPY.eoAxis),
              options: [{ id: 'best', label: text(COPY.bestAxis) }, ...([2, 1, 0] as const).map(axis => ({
                id: String(axis), label: text(COPY.fixedAxis).replace('{axis}', EO_AXIS_LABELS[axis]),
              }))],
              onSelect: (value: string) => onChange({ genDiffEoAxis: value === 'best' ? 'best' : Number(value) as 0 | 1 | 2 }),
            }] : []),
            ...(showSlots ? [{
              id: 'slot', value: String(slot), ariaLabel: text(stage === 'block222' ? COPY.block : COPY.f2lSlot),
              options: [{ id: String(TIMER_RANDOM_DIFFICULTY_BEST_SLOT), label: text(stage === 'block222' ? COPY.bestBlock : COPY.bestSlot) },
                ...slotNames.map((label, i) => ({ id: String(i), label }))],
              onSelect: (value: string) => onChange({ genDiffSlot: Number(value) }),
            }] : []),
          ] : []}
          range={body ? { min: model.stepMin, max: model.stepMax, allowed: model.allowed, marks: model.marks,
            value: [lo, hi], ariaLabel: text(COPY.steps) } : undefined}
          notice={gapText ? { text: text(COPY.rare).replace('{gaps}', gapText),
            help: { text: text(COPY.answerWhy).replace('{god}', String(model.stepMax)), label: text(COPY.moreInfo) } } : undefined}
          onRange={value => onChange(rangePatch(value))}
          onApply={value => persist({ ...draft, ...rangePatch(value) })}
          onClear={() => persist({ genDiffOn: false })} onClose={() => setDraft(null)} />
      )}</TimerMenuPresence>
    </>
  );
}
