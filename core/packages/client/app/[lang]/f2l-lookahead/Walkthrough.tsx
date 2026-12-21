'use client';

import { useState } from 'react';
import { ArrowRight, BookOpen, Play, X } from '@app-foundation/icons/lucide';
import { formatMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import TrainingNavButton from '@/components/TrainingNavButton';
import { useT } from '@/hooks/useT';
import { lookAt } from '../dev/solvers/xcross-ranking/Board';
import { Diagram, sharedView } from '../dev/solvers/xcross-ranking/Diagram';
import type { Position } from '../dev/solvers/xcross-ranking/geometry';
import { useReplay, type Pause, type Replay } from './Replay';

export type Moment = Pause & {
  title: string;
  text: string;
  from?: number;
};

export function useWalkthrough(pos: Position, line: Replay['line'], stops: Moment[],
  { limit, initial = 0, other }: { limit?: number; initial?: number; other?: Replay['line'] }) {
  const t = useT();
  const [index, setIndex] = useState<number>();
  const moment = index === undefined ? undefined : stops[index];
  const replay = useReplay(line, { initial, limit: moment?.at ?? limit, other, pause: moment });
  function show(i?: number) {
    const target = i === undefined ? undefined : stops[i];
    setIndex(target ? i : undefined);
    const until = target?.at ?? initial;
    const from = target?.from ?? until;
    const showRight = target?.side === 'B' && !!other;
    const active = showRight ? other : line;
    const player = showRight ? replay.right : replay.left;
    if (target && target.watch.length) {
      lookAt(player.current, active.states[Math.min(from, active.moves.length)], target.watch[0]);
    } else if (other) {
      void replay.left.current?.resetView?.(200);
      void replay.right.current?.resetView?.(200);
    } else if (stops[0]?.watch.length) {
      lookAt(player.current, line.states[initial], stops[0].watch[0]);
    }
    replay.go(from, until > from);
  }
  const open = <button className="xc-quiet la-teach" type="button" onClick={() => show(0)}>
    <BookOpen size={16} />{t('分步讲解', 'Walk me through it')}
  </button>;
  const lesson = moment && index !== undefined &&
    <MomentView pos={pos} replay={replay} point={moment} index={index} count={stops.length} show={show} />;
  return { replay, open, lesson, moment };
}

function MomentView({ pos, replay, point, index, count, show }: {
  pos: Position; replay: Replay; point: Moment; index: number; count: number; show: (index?: number) => void;
}) {
  const t = useT();
  const { title, text, at, from = at, watch } = point;
  const line = point.side === 'B' ? replay.other! : replay.line;
  const first = line.states[Math.min(from, line.moves.length)];
  const last = line.states[Math.min(at, line.moves.length)];
  const view = sharedView(first, last, watch);
  const label = (step: number) => step ? t(`第 ${step} 步后`, `After move ${step}`) : t('起点', 'Start');
  const final = index + 1 === count;
  const alg = formatMoves(line.moves.slice(from, at));
  return <div className="la-walk">
    <div className="la-eyebrow">
      <span>{t(`分步讲解 ${index + 1} / ${count}`, `Walkthrough ${index + 1} / ${count}`)}</span>
      <button type="button" className="xc-quiet" onClick={() => show()}>{t('回到题目', 'Back to question')}<X size={14} /></button>
    </div>
    <h2 aria-live="polite">{title}</h2>
    <p className="la-copy">{text}</p>
    {!replay.other && <div className="la-frames">
      {(at === from ? [at] : [from, at]).map((step, i) => <div key={step}>
        {i > 0 && <ArrowRight size={20} aria-hidden />}
        <button type="button" className="la-snapshot" onClick={() => {
          replay.go(step);
          lookAt(replay.left.current, line.states[step], watch[0]);
        }}>
          <Diagram pos={pos} state={line.states[step]} focus={watch[0]} pieces={watch} size={106} view={view} />
          <span>{label(step)}</span>
        </button>
      </div>)}
    </div>}
    {alg && <button type="button" className="xc-quiet la-repeat" onClick={() => show(index)}>
      <Play size={14} />{t('再看', 'Replay')} {point.side}<code>{alg}</code>
    </button>}
    <div className="la-actions">
      {index > 0 && <TrainingNavButton direction="previous" onClick={() => show(index - 1)}>
        {t('上一段', 'Previous')}
      </TrainingNavButton>}
      <TrainingNavButton direction="next" onClick={() => show(final ? undefined : index + 1)}>
        {final ? t('自己试一次', 'Try it yourself') : t('接着看', 'Continue')}
      </TrainingNavButton>
    </div>
  </div>;
}
