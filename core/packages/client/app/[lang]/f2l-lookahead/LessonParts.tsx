'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { formatMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { ArrowRight, Check, Lightbulb, RotateCcw, X } from '@app-foundation/icons/lucide';
import { BASIC_F2L } from '@cuberoot/shared/f2l-basics';
import Link from '@/components/AppLink';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { usePracticeTime } from '@/hooks/usePracticeTime';
import { pieceColors, pieceName, place, side, type Translate } from '../dev/solvers/xcross-ranking/explain';
import { joined, slots, type Position, type Slot, type State } from '../dev/solvers/xcross-ranking/geometry';
import { pairStage, stages, standardCase, type PairStage } from './pairs';
import type { Course, Topic } from './plans';
import type { Replay } from './Replay';

export type Question = {
  slot?: string;
  follow?: string;
  prefix?: string;
  /** Earlier insertion boundaries within the prefix, excluding the cross. */
  cuts?: number[];
};
export type CurrentQuestion = { question: Question; leadIn: string };
export type Attempt = Question & {
  correct?: boolean;
  vote?: 'A' | 'B';
  rated?: 'A' | 'B';
  feel?: number;
  complete?: boolean;
};
export type Exercise = {
  course: Course;
  learn: boolean;
  setCurrentQuestion: (current: CurrentQuestion) => void;
  record: (attempt: Attempt, durationMs: number, plan?: string) => void;
  retry: (slot?: Slot) => void;
  follow: (topic: 'track' | 'relay', via: string, slot?: Slot) => void;
  next: () => void;
  nextLabel: string;
  editing: boolean;
  busy: boolean;
  startSlot?: Slot;
  startNext?: Slot;
  prefix?: string;
  cuts?: number[];
};

export function useAnswer(exercise: Exercise, replay: Replay, question: Question = {}) {
  const { setCurrentQuestion } = exercise;
  const { slot, follow, prefix, cuts } = question;
  // The physical cube should reach the question, even while a different
  // move is on screen. Never include the answer in the setup sequence.
  const leadIn = formatMoves(replay.line.moves.slice(0, replay.initial));
  useEffect(() => {
    setCurrentQuestion({ question: { slot, follow, prefix, cuts }, leadIn });
  }, [setCurrentQuestion, slot, follow, prefix, cuts, leadIn]);
  const elapsed = usePracticeTime(exercise.learn || !replay.ready || exercise.editing, slot);
  return (attempt: Attempt, plan?: string) => exercise.record({ ...question, ...attempt }, Math.round(elapsed()), plan);
}

export function chapterName(topic: Topic, t: Translate) {
  return {
    pivot: t('关键一步', 'One top turn'),
    track: t('追踪第一组', 'Track a pair'),
    relay: t('连续控标态', 'Set up the next pair'),
    compare: t('要不要做 XC', 'When to use XC'),
  }[topic];
}

export function Pair({ pos, slot, corner, showName = true }: {
  pos: Position; slot: Slot; corner?: boolean; showName?: boolean;
}) {
  const t = useT();
  const id = corner ? slot.corner : slot.edge;
  return <span className="la-pair">
    <CubeColorChip className="la-chip" colors={pieceColors(pos, id)} title={pieceName(pos, id, t)} />
    {showName && side(slot.name, t)}
  </span>;
}

export function SlotPicker({ pos, value, onChange, options = slots, label, detail }: {
  pos: Position; value: Slot; onChange: (slot: Slot) => void; options?: Slot[]; label: string;
  detail?: (slot: Slot) => ReactNode;
}) {
  return <div className="la-slots" role="group" aria-label={label}>
    {options.map(slot => <button type="button" className="la-option" key={slot.name}
      aria-pressed={value === slot} onClick={() => onChange(slot)}>
      <Pair pos={pos} slot={slot} />
      {detail && <small>{detail(slot)}</small>}
    </button>)}
  </div>;
}

export function stageName(stage: PairStage, t: Translate) {
  return {
    solved: t('已入槽', 'Solved'),
    paired: t('顶层已配对', 'Paired on top'),
    top: t('角三棱三，未配对', 'Both on top, apart'),
    standard: t('其他标态', 'Other standard case'),
    foreign: t('非标态', 'Non-standard case'),
  }[stage];
}

export function landing(s: State, x: Slot, t: Translate) {
  const stage = pairStage(s, x);
  const name = standardCase(s, x);
  const label = stageName(stage, t) + (name ? ' ' + name : '');
  const positions = t(`角在${place(s, x.corner, t)}，棱在${place(s, x.edge, t)}`,
    `The corner is at the ${place(s, x.corner, t)} and the edge is at the ${place(s, x.edge, t)}`);
  if (stage === 'solved') return t('角和棱都在自己的槽里，朝向也对。', 'Both pieces are home and oriented correctly.');
  if (stage === 'foreign' && joined(s, x)) return t(`${positions}。虽然已经配对，但落在其他槽里，仍算非标态。`,
    `${positions}. They are connected in another slot, so this is a non-standard case.`);
  if (stage === 'foreign') return t(`${positions}。有块在别的槽里，先把它带出来。`,
    `${positions}. Lift the misplaced piece out of the other slot first.`);
  return t(`${positions}，属于${label}。`, `${positions}. This gives you “${label}”.`);
}

/** The four basic inserts have their own step-by-step tutorial. The rest
 * open the formula catalogue directly on the recognised case. */
export function CaseLink({ state, slot }: { state: State; slot: Slot }) {
  const t = useT();
  const name = standardCase(state, slot);
  if (!name && pairStage(state, slot) !== 'foreign') return null;
  const basic = Object.values(BASIC_F2L).find(item => item.name === name);
  const query: Record<string, string> = !name ? { step: 'lesson-4' } : basic ? { step: 'lesson-12', case: basic.id }
    : { step: 'lesson-3', algCase: name };
  return <Link className="la-formula" href={`/tutorial/f2l?${new URLSearchParams(query)}`}>
    {name ? t(`看 ${name} 的入槽讲解`, `Study case ${name}`) : t('看非标取块', 'Study extractions')}
    <ArrowRight size={14} />
  </Link>;
}

export function StagePicker({ choose, answer, expected }: {
  choose: (stage: PairStage) => void; answer?: PairStage; expected: PairStage;
}) {
  const t = useT();
  return <div className="la-stages" role="group" aria-label={t('预测这组的状态', 'Predict the state of this pair')}>
    {[...stages].reverse().map(s => {
      const good = !!answer && s === expected;
      const bad = answer === s && !good;
      return <button className="la-option" key={s} type="button" aria-pressed={answer === s}
        data-good={good || undefined} data-bad={bad || undefined} disabled={!!answer} onClick={() => choose(s)}>
        {good ? <Check size={15} /> : bad ? <X size={15} /> : null}{stageName(s, t)}
      </button>;
    })}
  </div>;
}

export function Hint({ children, show }: { children: ReactNode; show?: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const id = useId();
  return <div className="la-hint">
    <MoreToggle expanded={open} onToggle={() => {
      if (!open) show?.();
      setOpen(!open);
    }} aria-controls={id}><Lightbulb size={15} />{open ? t('收起提示', 'Hide hint') : t('给我提示', 'Hint')}</MoreToggle>
    <MoreTogglePanel id={id} expanded={open}><div className="la-copy">{children}</div></MoreTogglePanel>
  </div>;
}

export function Takeaway({ correct, children }: { correct?: boolean; children: ReactNode }) {
  const t = useT();
  return <div role="status" className="la-feedback">
    {correct !== undefined && <strong data-right={correct}>{correct ? t('判断正确', 'Correct') : t('再看一次', 'Take another look')}</strong>}
    {children}
  </div>;
}

export function Finish({ exercise, children, slot }: { exercise: Exercise; children?: ReactNode; slot?: Slot }) {
  const t = useT();
  const { learn, retry, next, nextLabel, busy } = exercise;
  return <div className="la-actions">
    <button type="button" className="xc-primary" disabled={busy} onClick={next}>{nextLabel}<ArrowRight size={17} /></button>
    {children}
    <button type="button" className="xc-quiet" onClick={() => retry(slot)}>
      <RotateCcw size={15} />{learn ? t('独立练这题', 'Try unassisted') : t('重做', 'Try again')}
    </button>
  </div>;
}
