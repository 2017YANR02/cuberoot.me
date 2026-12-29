'use client';

import { useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { timerTrainingSolution, type CnMode, type TrainingSolutionEvent,
  type TrainingSolutionLine } from '@cuberoot/shared/timer';
import { SolverTriggerContext } from './solver-trigger-context';
import { SolverLightTrigger } from './SolverLightTrigger';
import { TimerRoomDialog } from './TimerRoomDialog';

// These partial solutions intentionally leave pieces unsolved.
const finishNotes: Partial<Record<TrainingSolutionEvent, { zh: string; en: string }>> = {
  cll: { zh: '复原四个顶角，顶棱不限', en: 'Solve the top corners, leaving edges free' },
  eocp: { zh: '顶棱定向、顶角归位，角块色向不限', en: 'Orient the edges and permute the corners. Corner twists do not matter.' },
};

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
  const note = finishNotes[event];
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
      {note && <div className="timer-training-goal">{note[language]}</div>}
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
