'use client';

import { useEffect, useMemo, useState, type RefObject, type ReactNode } from 'react';
import { Alg } from 'cubing/alg';
import type { AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import CaseFlowGraph from './CaseFlowGraph';
import { f2lDiagramFacelets } from '../lib/cube-preview';
import type { f2lTeachingPaths } from '../lib/curriculum';

const stageSpacing = 180;
const nodeMidpoint = 53;
const labelHeight = 116;

type Lesson = Pick<ReturnType<typeof f2lTeachingPaths>[number], 'alg' | 'setup' | 'sections' | 'chain'>;

/** The selected teaching algorithm only; practice retains its branching graph. */
export default function TeachingFlowGraph({ lesson, orientation, step, player, stageButtons }: {
  lesson: Lesson; orientation: string; step: number; player: RefObject<AlgPlayerHandle | null>; stageButtons: ReactNode[];
}) {
  const [moving, setMoving] = useState(false);
  const [position, setPosition] = useState(step);
  const points = useMemo(() => {
    const moves = Array.from(new Alg(lesson.alg).expand().childAlgNodes(), move => move.toString());
    return [0, ...lesson.sections.map(section => section.end)].map((end, index) => ({
      name: index === lesson.sections.length ? 'solved' : lesson.chain[index],
      step: end,
      facelets: f2lDiagramFacelets(`${lesson.setup} ${moves.slice(0, end).join(' ')}`, orientation),
    }));
  }, [lesson, orientation]);
  useEffect(() => {
    let frame = 0;
    let arrivalTimer = 0;
    let turnTicks = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sectionEnd = lesson.sections.some(section => section.end === step);
    const observe = () => {
      const remaining = player.current?.getRemainingTurnTicks?.() ?? 0;
      if (!reducedMotion && step > 0 && remaining > 0) {
        turnTicks ||= remaining;
        setMoving(true);
        setPosition(step - Math.min(1, remaining / turnTicks));
        frame = requestAnimationFrame(observe);
        return;
      }
      setPosition(step);
      // Leave the dot visible at the edge of the destination card briefly after landing.
      if (turnTicks && sectionEnd) arrivalTimer = window.setTimeout(() => setMoving(false), 160);
      else setMoving(false);
    };
    frame = requestAnimationFrame(observe);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(arrivalTimer);
    };
  }, [step, lesson, player]);
  return <div className="f2l-flow-graph f2l-teaching-flow">
    <CaseFlowGraph viewBox={`0 -8 560 ${lesson.sections.length * stageSpacing + 134}`}
      nodes={points.map((point, index) => ({
        ...point, x: 280, y: index * stageSpacing,
        selected: true, current: position === point.step, visited: position > point.step,
        onSelect: () => { const instance = player.current?.getPlayer(); if (instance) instance.timestamp = point.step; },
      }))}
      edges={points.slice(1).flatMap((point, index) => {
        const start = points[index].step;
        const progress = Math.max(0, Math.min(1, (position - start) / (point.step - start)));
        const current = position > start && (position < point.step
          || (moving && step === point.step && position === point.step));
        const edge = { from: points[index].name, to: point.name,
          selected: progress > 0, complete: progress === 1, current, moving: current && moving, progress };
        const y = index * stageSpacing;
        return [{ ...edge, d: index % 2 === 0
          ? `M 325 ${y + 53} H 510 Q 542 ${y + 53} 542 ${y + 85} V ${y + 201} Q 542 ${y + 233} 510 ${y + 233} H 325`
          : `M 235 ${y + 53} H 50 Q 18 ${y + 53} 18 ${y + 85} V ${y + 201} Q 18 ${y + 233} 50 ${y + 233} H 235` }];
      })}>
      {stageButtons.map((button, index) => <foreignObject key={lesson.sections[index].start}
        x={index % 2 === 0 ? 340 : 40}
        y={index * stageSpacing + nodeMidpoint + (stageSpacing - labelHeight) / 2}
        width="180" height={labelHeight}>
        {button}
      </foreignObject>)}
    </CaseFlowGraph>
  </div>;
}
