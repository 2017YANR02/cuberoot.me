'use client';

import { useEffect, useRef } from 'react';
import { Dumbbell, X } from 'lucide-react';
import { TIMER_QUICK_PRACTICE_GROUPS, TIMER_QUICK_PRACTICE_TITLE } from '@cuberoot/shared/timer/event-catalog';
import { VisualCube } from './recon/VisualCube';
import { TimerMenuPresence } from './TimerMenuSurface';
import { TimerToolbarDialog, difficultyCloseLabel } from './TimerDifficultyDialog';
import { TIMER_OVERLAY_IDS, useTimerOverlayControl, type TimerOverlayControlProps } from './timer-overlay-control';
import './timer-quick-practice.css';

export function TimerQuickPractice({ language, disabled, onSelect, ...control }: TimerOverlayControlProps & {
  language: 'zh' | 'en';
  disabled?: boolean;
  onSelect(path: string): void;
}) {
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
      className="timer-quick-panel" onClose={() => changeOpen(false, 'outside')}>
      <header className="timer-room-dialog-head">
        <h2>{title}</h2>
        <button type="button" aria-label={difficultyCloseLabel[language]} onClick={() => changeOpen(false, 'clear')}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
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
