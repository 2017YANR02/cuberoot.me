'use client';

import { useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { timerTrainingSolution, TRAINING_GOALS, type CnMode, type TrainingSolutionEvent,
  type TrainingSolutionLine } from '@cuberoot/shared/timer';
import { SolverTriggerContext } from './solver-trigger-context';
import { SolverLightTrigger } from './SolverLightTrigger';
import { TimerRoomDialog } from './TimerRoomDialog';

export function TimerTrainingSolution({ event, scramble, mode, language, onBlockingChange, onDismissChange, onOpen }: {
  event: TrainingSolutionEvent;
  scramble: string;
  mode: CnMode;
  language: 'zh' | 'en';
  onBlockingChange(blocking: boolean): void;
  onDismissChange?(dismiss: (() => boolean) | null): void;
  onOpen?(): void;
}) {
  const slot = useContext(SolverTriggerContext);
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<TrainingSolutionLine[] | null>();
  const title = language === 'zh' ? '解法' : 'Solution';
  useEffect(() => {
    if (!open) return;
    onBlockingChange(true);
    onDismissChange?.(() => { setOpen(false); return true; });
    const timer = setTimeout(() => setLines(timerTrainingSolution(event, scramble, mode)), 0);
    return () => {
      clearTimeout(timer);
      onBlockingChange(false);
      onDismissChange?.(null);
    };
  }, [open, event, scramble, mode, onBlockingChange, onDismissChange]);

  if (!slot) return null;
  return <>
    {createPortal(<SolverLightTrigger label={title} expanded={open} disabled={!scramble}
      onClick={() => { onOpen?.(); setLines(undefined); setOpen(true); }} />, slot)}
    {open && <TimerRoomDialog title={title} language={language} onClose={() => setOpen(false)}
      className="timer-training-solution">
      <div className="timer-training-goal">{TRAINING_GOALS[event][language]}</div>
      <div role="status">
        {lines === undefined ? (language === 'zh' ? '正在求解…' : 'Solving…')
          : !lines ? (language === 'zh' ? '当前打乱没有可用的专项解法' : 'No training solution for this scramble')
          : lines.map(({ stage, moves }) => <div key={stage} className="timer-training-solution-row">
              {lines.length > 1 && <strong>{stage}</strong>}
              <span>{moves}</span>
            </div>)}
      </div>
    </TimerRoomDialog>}
  </>;
}
