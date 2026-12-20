'use client';

import { useMemo, useState } from 'react';
import { Check, Play, X } from '@app-foundation/icons/lucide';
import { formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { useT } from '@/hooks/useT';
import { Diagram, sharedView } from '../dev/solvers/xcross-ranking/Diagram';
import { pieceName, place, side, type Translate } from '../dev/solvers/xcross-ranking/explain';
import { cross, crossHome, filled, joined, type Position } from '../dev/solvers/xcross-ranking/geometry';
import { Finish, Hint, Pair, Takeaway, stageName, useAnswer, type Exercise } from './LessonParts';
import { pairStage, pieces } from './pairs';
import { pivot, pivotPieces, type Pivot } from './plans';
import { LessonBoard, Steps } from './Replay';
import { useWalkthrough } from './Walkthrough';
import { pivotStops } from './teaching';

function outcome(q: Pivot, i: number, t: Translate) {
  const c = q.choices[i];
  if (!c.legal) return crossHome(c.end).length !== 4 ? t('十字未好', 'Cross lost') : t('拆了原槽', 'Slot lost');
  if (q.goal === 'keep') return t('保住了', 'Kept');
  return q.goal === 'ready' ? t(`${c.ready.length} 对`, `${c.ready.length} ready`)
    : t(`${c.standard.length} 组`, `${c.standard.length} cases`);
}

function explain(q: Pivot, i: number, pos: Position, t: Translate) {
  const c = q.choices[i];
  const best = q.best.includes(i) ? c : q.choices[q.best[0]];
  const names = q.best.map(index => q.choices[index].action || t('不转', 'Skip')).join(t('、', ', '));
  const moves = formatMoves(q.plan.moves.slice(q.gap));
  const before = q.plan.states[q.gap];
  if (!c.legal) {
    const missing = cross.find(x => !crossHome(c.end).includes(x));
    const lost = q.locked.find(x => !filled(c.end, x));
    return missing ? t(`接完 ${moves}，${pieceName(pos, missing, t)}还在${place(c.end, missing, t)}。试试${names}。`,
      `After ${moves} the ${pieceName(pos, missing, t)} is still at the ${place(c.end, missing, t)}. Try ${names}.`)
      : t(`原来能做好的${side(lost!.name, t)}槽被拆了。试试${names}。`,
        `You lose the ${side(lost!.name, t)} slot. Try ${names}.`);
  }
  const other = q.best.includes(i) ? q.choices.find(r => r.legal && r !== c &&
    q.goal !== 'keep' && r[q.goal].length < c[q.goal].length) : c;
  const x = q.targets.find(x => other && pairStage(best.end, x) !== pairStage(other.end, x)
    && (q.goal === 'keep' || best[q.goal].includes(x)));
  if (x && other) {
    const first = other.action || t('不转', 'Skip');
    const a = best.action || t('不转', 'Skip');
    const good = stageName(pairStage(best.end, x), t);
    const bad = stageName(pairStage(other.end, x), t);
    const broken = other.states.findIndex((s, n) => n > 0 && joined(before, x) && !joined(s, x));
    if (broken > 0 && joined(best.end, x)) {
      const turn = MOVE_NAMES[other.moves[broken - 1]];
      return t(`${first}时，${turn} 会拆开${pieceName(pos, x.edge, t)}和它的角。选${a}，收尾后这组${good}。`,
        `With ${first}, ${turn} splits the ${pieceName(pos, x.edge, t)} from its corner. Choose ${a} to keep them together.`);
    }
    return t(`看${side(x.name, t)}这组。选${first}得到「${bad}」，选${a}得到「${good}」。`,
      `Watch the ${side(x.name, t)} pair. ${first} gives “${bad}”, while ${a} gives “${good}”.`);
  }
  if (q.best.length > 1) return q.best.includes(0)
    ? t(`${names} 都达到目标。不转可以省一步。`, `${names} all meet the goal. Skipping the turn saves a move.`)
    : t(`${names} 都达到目标。任选一个，再看哪种手感更好。`, `${names} all meet the goal. Choose the one that feels best.`);
  if (q.goal !== 'keep') return t(`${names} 的效果最好。对照四张图，看哪些角和棱落到了同一层。`,
    `${names} gives the best outcome. Compare the four diagrams to see which pieces end up on the same layer.`);
  return t(`只有${names}能保住原路线的成果。比较四个落点，先排除会拆十字或原槽的动作。`,
    `Only ${names} keeps what the original plan solves. Compare the four outcomes and rule out turns that lose an edge or slot.`);
}

export default function PivotLesson({ exercise }: { exercise: Exercise }) {
  const q = useMemo(() => pivot(exercise.course), [exercise.course]);
  return q && <Decision q={q} exercise={exercise} />;
}

function Decision({ exercise, q }: { exercise: Exercise; q: Pivot }) {
  const { course, learn } = exercise;
  const { pos } = course;
  const t = useT();
  const [answer, setAnswer] = useState<number>();
  const [selected, select] = useState(0);
  const done = answer !== undefined;
  const c = q.choices[selected];
  const line = useMemo(() => ({
    moves: [...q.plan.moves.slice(0, q.gap), ...c.moves],
    states: [...q.plan.states.slice(0, q.gap), ...c.states],
  }), [c, q]);
  const target = q.targets.slice(0, 2).find(x => joined(q.plan.states[q.gap], x)) ?? q.targets[0];
  const stops = useMemo(() => pivotStops(pos, q, target, t), [pos, q, target, t]);
  const { replay, lesson, moment, open } = useWalkthrough(pos, line, stops, { initial: q.gap, limit: done ? undefined : q.gap });
  const record = useAnswer(exercise, replay);
  const marked = pivotPieces(q);
  const ids = [...new Set([...cross, ...q.locked.flatMap(pieces), ...q.targets.flatMap(pieces)])];
  const focus = target?.corner ?? cross[0];
  const view = sharedView(q.choices[0].end, q.choices[q.best[0]].end, [focus, ...marked]);
  const keep = q.locked.map(s => side(s.name, t)).join(t('、', ', '));
  const aim = keep ? t(`十字和${keep}槽`, `the cross and the ${keep} slot${q.locked.length > 1 ? 's' : ''}`)
    : t('十字', 'the cross');
  const gap = q.plan.states[q.gap];
  const wasPaired = target && joined(gap, target);
  const tail = q.plan.moves.slice(q.gap);
  const indifferent = q.best.length === q.choices.length;
  const right = (i: number) => indifferent ? i === 0 : q.best.includes(i);
  const title = q.goal === 'ready' ? t('怎样多留几对？', 'How can you keep more pairs?')
    : q.goal === 'standard' ? t('怎样多留几组标态？', 'How can you leave more standard cases?')
    : t('这一转会破坏收尾吗？', 'Which turns keep the finish intact?');
  function choose(i: number) {
    if (!done) {
      record({ correct: right(i), complete: true }, course.cross.moves.length ? formatMoves(q.plan.moves) : undefined);
      setAnswer(i);
    }
    select(i);
    replay.go(q.gap, true);
  }
  return <LessonBoard pos={pos} replay={replay} pieces={moment?.watch ?? ids} highlighted={moment?.watch ?? (marked.length ? marked : cross)}
    focusOn={focus} endFocus={done ? focus : undefined} assist={learn} verdict={done ? right(answer) : undefined} cue={done ? 1 : 0}
    markers={done && q.gap ? [q.gap] : undefined}>
    {lesson ?? <>
    <div className="la-eyebrow">
      <span>{course.example ? t('德清冬季赛 4.11 秒', 'Deqing Winter 4.11 s')
        : !course.cross.moves.length ? t('十字已好，接第一组', 'Cross solved. Insert a pair') : t('十字收尾', 'Finish the cross')}</span>
      {learn && !done ? open : q.gap > 0 && <button className="xc-quiet" type="button" onClick={() => replay.go(0, true)}>
        <Play size={14} />{done ? t('从头看', 'From start') : t(`看前 ${q.gap} 步`, `First ${q.gap} moves`)}
      </button>}
    </div>
    <h2>{title}</h2>
    <p className="la-copy">{q.goal === 'ready'
      ? t(`先保证${aim}做好，再数额外配好的组。顶层配对和多做好的槽都算。`, `Keep ${aim}. Count extra pairs connected on top or solved in their slots.`)
      : q.goal === 'standard'
        ? t(`先做好${aim}。其余每组的角和棱都在顶层或自己的槽，就算一组标态。多做好的槽也算。`,
          `Keep ${aim}. For every other pair, count both pieces on top or in their own slot. Extra solved slots count too.`)
        : t(`接下来固定做 ${formatMoves(tail)}。选一个能保住${aim}的动作。`,
          `Finish with ${formatMoves(tail)}. Pick a turn that keeps ${aim}.`)}
      {indifferent && t('效果相同时，选步数最少的走法。', ' If the results are equal, choose the shortest route.')}</p>
    <div className="la-gap">
      <button type="button" className="la-gap-at" onClick={() => replay.go(q.gap)}>
        {q.gap ? t(`第 ${q.gap} 步后`, `After move ${q.gap}`) : t('起手', 'Start')}
      </button>
      <strong>{done ? c.action || t('不转', 'Skip') : '?'}</strong>
      <Steps moves={tail} replay={replay} offset={q.gap + (c.action ? 1 : 0)} />
    </div>
    <div className="la-pivots">
      {q.choices.map((r, i) => <button key={r.action} type="button" className="la-option" onClick={() => choose(i)}
        aria-pressed={done && selected === i} data-good={done && right(i) || undefined}
        data-bad={answer === i && !right(i) || undefined}>
        <b>{r.action || t('不转', 'Skip')}</b>
        {done && <>
          <Diagram pos={pos} state={r.end} focus={focus} pieces={ids} view={view} size={85} />
          <small>{right(i) ? <Check size={14} /> : !r.legal ? <X size={14} /> : null}{outcome(q, i, t)}</small>
        </>}
      </button>)}
    </div>
    {done ? <>
      <Takeaway correct={answer === selected ? right(answer) : undefined}>{explain(q, selected, pos, t)}</Takeaway>
      <Finish exercise={exercise}>
        {c.legal && line.moves.length <= 60 && <button type="button" className="xc-quiet"
          onClick={() => exercise.follow('track', formatMoves(line.moves), target)}>
          {t('沿这条走法追第一组', 'Track a pair on this route')}
        </button>}
      </Finish>
    </> : <>
      {learn && target && <div className="la-guide"><Pair pos={pos} slot={target} />
        {wasPaired ? t('这两块已经连着。先想下一转会不会只带走其中一块。', 'The pieces are connected. Will the next turn carry only one of them?')
          : t('先看这组的角和棱，想象顶层转动后它们和收尾动作的关系。', 'Track both pieces into the layer that will turn next.')}</div>}
      <Hint show={() => replay.go(q.gap)}>
        {target ? t(`${pieceName(pos, target.corner, t)}在${place(gap, target.corner, t)}，${pieceName(pos, target.edge, t)}在${place(gap, target.edge, t)}。先只想 ${MOVE_NAMES[tail[0]]} 会带走哪一块。`,
          `The ${pieceName(pos, target.corner, t)} is at the ${place(gap, target.corner, t)}, the ${pieceName(pos, target.edge, t)} at the ${place(gap, target.edge, t)}. What will ${MOVE_NAMES[tail[0]]} move?`)
          : t('看最后一条十字棱。顶层一动，它还能按原计划落到底面吗？', 'Watch the last cross edge. Can it still drop after the top turns?')}
      </Hint>
    </>}
    </>}
  </LessonBoard>;
}
