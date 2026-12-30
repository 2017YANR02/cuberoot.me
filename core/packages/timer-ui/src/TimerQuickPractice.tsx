'use client';

import { useEffect, useRef, useState } from 'react';
import { Dumbbell, X } from 'lucide-react';
import { TIMER_QUICK_PRACTICE_GROUPS, TIMER_QUICK_PRACTICE_TITLE } from '@cuberoot/shared/timer/event-catalog';
import {
  TIMER_CROSS_LEVELS, TIMER_CROSS_STAGES, quickCrossChange, quickCrossSelection, timerColorSubsetOption,
  type QuickCrossChange, type TimerScrambleSourceKind,
} from '@cuberoot/shared/timer';
import { SubsetColorPicker } from './TimerColorSubsetPicker';
import { CompactSelect } from './CompactSelect';
import LiquidGlassChips from './LiquidGlassChips';
import { VisualCube } from './recon/VisualCube';
import { TimerMenuPresence } from './TimerMenuSurface';
import { TimerToolbarDialog, difficultyCloseLabel } from './TimerDifficultyDialog';
import { TIMER_OVERLAY_IDS, useTimerOverlayControl, type TimerOverlayControlProps } from './timer-overlay-control';
import './timer-quick-practice.css';

interface QuickDifficultyProps {
  language: 'zh' | 'en';
  source?: TimerScrambleSourceKind;
  settings: Parameters<typeof quickCrossSelection>[1];
  onDifficulty(change: QuickCrossChange): void;
}

function QuickDifficulty({ language, settings, source = 'random', onDifficulty }: QuickDifficultyProps) {
  const [choice, setChoice] = useState(() => quickCrossSelection(source, settings));
  const color = timerColorSubsetOption(choice.colors);
  return <div className="timer-quick-difficulty">
    <SubsetColorPicker language={language} glassOptics="frosted" sel={{
      colorMode: color.mode, selectedColors: [...color.colors], subsetKey: color.key,
      selectByKey: colors => setChoice({ ...choice, colors, level: null }),
    }} />
    <CompactSelect dataNoTimer showArrow ariaLabel={{ zh: '阶段', en: 'Stage' }[language]}
      items={TIMER_CROSS_STAGES.map(item => ({ value: item.id, label: item[language] }))}
      label={TIMER_CROSS_STAGES.find(item => item.id === choice.stage)?.[language]}
      value={choice.stage} onChange={stage => setChoice({ ...choice, stage, level: null })} />
    <LiquidGlassChips ariaLabel={{ zh: '难度', en: 'Difficulty' }[language]}
      items={TIMER_CROSS_LEVELS.map(item => ({ value: item.id, label: item[language] }))}
      value={choice.level} onChange={level => onDifficulty(quickCrossChange(choice, level, source))} />
  </div>;
}

export function TimerQuickPractice({ language, settings, source, onDifficulty, disabled, onSelect, ...control }:
  TimerOverlayControlProps & QuickDifficultyProps & { disabled?: boolean; onSelect(path: string): void }) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, changeOpen] = useTimerOverlayControl({ ...control, id: TIMER_OVERLAY_IDS.quickPractice });
  const title = TIMER_QUICK_PRACTICE_TITLE[language];
  useEffect(() => {
    if (disabled) changeOpen(false, 'disabled');
  }, [disabled, changeOpen]);
  return <>
    <button type="button" className="timer-quick-trigger" data-no-timer
      ref={anchorRef} aria-haspopup="dialog" aria-expanded={open} aria-label={title}
      disabled={disabled} onClick={() => changeOpen(!open, 'trigger')}>
      <Dumbbell size={18} aria-hidden="true" />
      <span>{{ zh: '训练', en: 'Practice' }[language]}</span>
    </button>
    <TimerMenuPresence>{open && !disabled && <TimerToolbarDialog anchorRef={anchorRef} title={title}
      className="timer-quick-panel" placement="above" onClose={() => changeOpen(false, 'outside')}>
      <header className="timer-room-dialog-head">
        <h2>{title}</h2>
        <button type="button" aria-label={difficultyCloseLabel[language]} onClick={() => changeOpen(false, 'clear')}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <QuickDifficulty language={language} settings={settings} source={source}
        onDifficulty={change => {
          changeOpen(false, 'select');
          onDifficulty(change);
        }} />
      {TIMER_QUICK_PRACTICE_GROUPS.map(group => <section key={group.title.en}>
        <h3>{group.title[language]}</h3>
        <div className="timer-quick-grid">
          {group.items.map(item => <button type="button" key={item.id} onClick={() => {
            changeOpen(false, 'select');
            onSelect(item.path);
          }}>
            <span aria-hidden="true"><VisualCube {...item.preview} language={language} size={48}
              apiUrl={path => path} local loading="lazy" /></span>
            <span>{item.title[language]}</span>
          </button>)}
        </div>
      </section>)}
    </TimerToolbarDialog>}</TimerMenuPresence>
  </>;
}
