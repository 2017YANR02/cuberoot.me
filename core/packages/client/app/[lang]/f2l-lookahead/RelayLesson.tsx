'use client';

import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, Play } from '@app-foundation/icons/lucide';
import { applySequence, formatMoves, parseMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgInput, { type AlgInputHandle } from '@/components/AlgInput';
import { ClearButton } from '@/components/ClearButton';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { Diagram, sharedView } from '../dev/solvers/xcross-ranking/Diagram';
import { side } from '../dev/solvers/xcross-ranking/explain';
import { allPieces, cross, filled, slots, slotsHome, type Slot, type State } from '../dev/solvers/xcross-ranking/geometry';
import { CaseLink, Finish, Hint, landing, Pair, StagePicker, stageName, Takeaway, useAnswer, type Exercise } from './LessonParts';
import { comparisonKind, pairStage, pieces, rank, relay, remaining, standardCase, tryInsertion, type Insertion, type PairStage, type Relay } from './pairs';
import { route } from './plans';
import { LessonBoard, Steps, useReplay } from './Replay';
import { useWalkthrough } from './Walkthrough';
import { relayStops, relayTurn } from './teaching';

function PersonalRoute({ start, slot, max, submit }: {
  start: State; slot: Slot; max: number; submit: (path: Insertion) => void;
}) {
  const t = useT();
  const input = useRef<AlgInputHandle>(null);
  const [line, setLine] = useState('');
  const [error, setError] = useState('');
  function check() {
    const result = tryInsertion(start, slot, line, max);
    if (!('error' in result)) { submit(result); return; }
    setError(result.error === 'cross' ? t('检查底面，十字还没恢复。', 'Restore the cross before finishing.')
      : result.error === 'lost' ? t(`这条路线拆开了${side(result.lost.name, t)}槽。`, `This loses the ${side(result.lost.name, t)} slot.`)
      : result.error === 'slot' ? t(`${side(slot.name, t)}槽还没有做好。`, `The ${side(slot.name, t)} slot is still open.`)
      : result.error === 'budget' ? t(`入槽正确，共 ${result.length} 步。这关最多 ${max} 步。`, `Solved in ${result.length} moves. The limit here is ${max}.`)
      : t('请检查走法，最多输入 60 步三阶转动。', 'Check your notation. Use at most 60 moves for a 3×3.'));
    input.current?.focus();
  }
  return <details className="xc-note la-own">
    <MoreToggle as="summary">{t('我有自己的走法', 'Try my own moves')}</MoreToggle>
    <form onSubmit={event => { event.preventDefault(); check(); }}>
      <label htmlFor="la-own">{t(`从本关起点做${side(slot.name, t)}，最多 ${max} 步。`, `Solve the ${side(slot.name, t)} slot from this round’s start in at most ${max} moves.`)}</label>
      <div className="xc-field">
        <AlgInput id="la-own" ref={input} initialText="" inputMode="text" rows={1} autoResize autoSpace={false}
          className="xc-input" ariaInvalid={!!error} spellCheck={false} placeholder="R U R' …"
          onChange={v => { setLine(v); setError(''); }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); check(); } }} />
        {line && <ClearButton onClick={() => { setLine(''); setError(''); input.current?.setText(''); input.current?.focus(); }} />}
      </div>
      {error && <p className="xc-error" role="alert">{error}</p>}
      <button className="xc-custom" type="submit">{t('检查走法', 'Check moves')}</button>
    </form>
  </details>;
}

type Start = { moves: number[]; current?: Slot; next?: Slot };
type Settings = { allowance: number; changeBudget: (steps: number) => void };

function CompleteCross({ exercise }: { exercise: Exercise }) {
  const t = useT();
  const { cross: line, pos } = exercise.course;
  const replay = useReplay(line, { initial: line.moves.length });
  return <LessonBoard pos={pos} replay={replay} pieces={allPieces} highlighted={[]} assist={false} focusOn={cross[0]}>
    <h2>{t('这条路线已经做好四组', 'All four pairs are already solved')}</h2>
    <p className="la-copy">{t('转到下方检查十字和四个槽。没有剩余的组需要预控，这把不计分。', 'Check the cross and all four slots from below. No pairs remain to set up, so this round is ungraded.')}</p>
    <Steps replay={replay} moves={line.moves} />
    <div className="la-actions">
      <button type="button" className="xc-primary" disabled={exercise.busy} onClick={exercise.next}>{exercise.nextLabel}<ArrowRight size={16} /></button>
      <button type="button" className="xc-quiet" onClick={() => replay.go(0, true)}><Play size={14} />{t('从打乱回看', 'Replay from scramble')}</button>
    </div>
  </LessonBoard>;
}

export default function RelayLesson({ exercise, allowance, changeBudget }: { exercise: Exercise } & Settings) {
  const { course, prefix, startSlot, startNext } = exercise;
  const t = useT();
  const [chain, setChain] = useState<Start[]>(() => [{
    moves: prefix ? parseMoves(prefix) : [],
    current: startSlot ?? (course.example ? slots[0] : undefined),
    next: startNext ?? (course.example ? slots[1] : undefined),
  }]);
  const round = chain.at(-1)!;
  const start = useMemo(() => applySequence(course.cross.states.at(-1)!, round.moves), [course, round.moves]);
  const open = remaining(start);
  const q = useMemo(() => relay(start, allowance, round.current, round.next), [start, allowance, round]);
  const alternate = useMemo(() => {
    if (!exercise.learn || !q?.next) return;
    const kind = comparisonKind(q);
    if (kind !== 'extra' && allowance) {
      const extra = relay(start, allowance, undefined, undefined, 'extra');
      if (extra) return extra;
    }
    if (kind !== 'same') return relay(start, allowance, undefined, undefined, 'same');
  }, [exercise.learn, start, q, allowance]);
  const prefixMoves = useMemo(() => [...course.cross.moves, ...round.moves], [course, round.moves]);
  const cuts = useMemo(() => [...(exercise.cuts ?? []), ...chain.slice(0, -1).map(item => item.moves.length).filter(Boolean)],
    [exercise.cuts, chain]);
  const update = (current: Slot, next?: Slot) => setChain([...chain.slice(0, -1), { ...round, current, next }]);
  if (!open.length) return <CompleteCross exercise={exercise} />;
  if (!q) return <div className="xc-loading">
    <p>{t('没有找到能保住已完成槽的候选。', 'No candidate kept the solved slots.')}</p>
    <Finish exercise={exercise} />
  </div>;
  const { current, next } = q;
  return <>
    <div className="la-relay-tools">
      <label>{t('当前组', 'Insert')}<Pair pos={course.pos} slot={current} showName={false} />
        <select className="la-relay-select" aria-label={t('当前组', 'Insert')} value={current.name} onChange={e => {
          const slot = open.find(s => s.name === e.target.value)!;
          update(slot, slot === next ? current : next);
        }}>
          {open.map(x => <option key={x.name} value={x.name}>{side(x.name, t)}</option>)}
        </select>
      </label>
      {next && <label>{t('预控下一组', 'Watch')}<Pair pos={course.pos} slot={next} showName={false} />
        <select className="la-relay-select" aria-label={t('预控下一组', 'Watch')} value={next.name}
          onChange={e => update(current, open.find(s => s.name === e.target.value))}>
          {open.filter(x => x !== current).map(x => <option key={x.name} value={x.name}>{side(x.name, t)}</option>)}
        </select>
      </label>}
      <label>{t('最多多走', 'Extra moves')}
        <select className="la-relay-select" aria-label={t('最多多走', 'Extra moves')} value={allowance} onChange={e => changeBudget(Number(e.target.value))}>
          {[0, 1, 2, 3].map(n => <option key={n} value={n}>{t(`${n} 步`, String(n))}</option>)}
        </select>
      </label>
      {alternate && <button type="button" className="xc-quiet la-swap-pairs" onClick={() => update(alternate.current, alternate.next)}>
        {comparisonKind(alternate) === 'extra' ? t('试试多走几步', 'Try a longer setup') : t('比较相同步数的走法', 'Try equal lengths')}
        <ArrowRight size={15} />
      </button>}
      {chain.length > 1 && <button type="button" className="xc-quiet" onClick={() => setChain(chain.slice(0, -1))}>
        <ChevronLeft size={16} />{t('退回上一组', 'Previous pair')}
      </button>}
    </div>
    <RelayRound key={`${formatMoves(round.moves)}/${current.name}/${next?.name}/${allowance}`}
      exercise={exercise} q={q} start={start} prefix={prefixMoves} cuts={cuts} allowance={allowance}
      advance={choice => {
        const preferred = next && !filled(choice.end, next) ? next : undefined;
        setChain([...chain, { moves: [...round.moves, ...choice.moves], current: preferred }]);
      }} />
  </>;
}

function RelayRound({ exercise, start, q, prefix, cuts, allowance, advance }: {
  exercise: Exercise; start: State; q: Relay; prefix: number[]; cuts: number[]; allowance: number; advance: (choice: Insertion) => void;
}) {
  const { course, learn } = exercise;
  const { pos } = course;
  const { current, next } = q;
  const t = useT();
  const [selection, select] = useState<Insertion>();
  const [personal, setPersonal] = useState<Insertion>();
  const [first, setFirst] = useState<{ path: Insertion; correct?: boolean }>();
  const [guess, setGuess] = useState<PairStage>();
  const active = selection ?? q.choices[0];
  const verdict = first?.path === active ? first.correct : undefined;
  const choices = personal && !q.choices.includes(personal) ? [...q.choices, personal] : q.choices;
  const tied = next && q.best.length === q.choices.length;
  const line = useMemo(() => route(pos.start, [...prefix, ...active.moves]), [pos, prefix, active]);
  const stops = useMemo(() => relayStops(start, q, prefix.length, t), [start, q, prefix, t]);
  const { replay, lesson, moment, open } = useWalkthrough(pos, line, stops, { initial: prefix.length, limit: selection ? undefined : prefix.length });
  const opening = course.cross.moves.length;
  const record = useAnswer(exercise, replay, {
    slot: current.name, follow: next?.name, prefix: formatMoves(prefix.slice(opening)), cuts,
  });
  const finished = !!selection && !remaining(selection.end).length;
  const markers = [...new Set([opening, ...cuts.map(n => opening + n), prefix.length].filter(Boolean))];
  // Each label reflects the slots actually solved on this branch, even
  // when a personal insertion finishes more than one slot at a time.
  const sections = finished ? [...markers, line.moves.length].map((to, i) => {
    const from = markers[i - 1] ?? 0;
    const solved = slotsHome(line.states[to]).filter(x => !filled(line.states[from], x));
    return { from, to, solved };
  }) : [];
  const following = sections.find(part => replay.step >= part.from && replay.step < part.to);
  const ids = [...pieces(current), ...(next ? pieces(next) : [])];
  const result = (path: Insertion) => next ? rank(path.end, next) : 4;
  const high = Math.max(...choices.map(result));
  const view = sharedView(q.choices[0].end, q.choices.at(-1)!.end, next ? pieces(next) : ids);
  const count = slotsHome(start).length;
  const code = standardCase(start, current);
  const startStage = next && pairStage(start, next);
  const few = q.choices.length === 1;
  const turning = useMemo(() => selection && next && relayTurn(start, selection, next, t), [start, selection, next, t]);
  function choose(choice: Insertion, prediction?: PairStage, mine = false) {
    if (!selection) {
      const correct = !next ? undefined : prediction ? prediction === pairStage(choice.end, next) : result(choice) >= high;
      setFirst({ path: choice, correct });
      setGuess(prediction);
      if (mine) setPersonal(choice);
      record({ correct, complete: !remaining(choice.end).length });
    }
    select(choice);
    replay.go(prefix.length, true);
  }
  const nextState = next && pairStage(active.end, next);
  return <LessonBoard pos={pos} replay={replay} pieces={finished ? allPieces : moment?.watch ?? [...cross, ...ids]}
    highlighted={finished ? following?.solved.flatMap(pieces) ?? [] : moment?.watch ?? (next ? pieces(next) : pieces(current))}
    focusOn={next?.corner ?? current.corner} endFocus={finished || !selection ? undefined : next?.corner}
    assist={learn} verdict={first?.correct} cue={selection ? 1 : 0} markers={markers}>
    {lesson ?? <>
    <div className="la-eyebrow">
      <span>{t(`已入槽 ${selection ? slotsHome(active.end).length : count} / 4`, `${selection ? slotsHome(active.end).length : count} of 4 slots solved`)}</span>
      {learn && !selection ? open : prefix.length > 0 && <button className="xc-quiet" type="button" onClick={() => replay.go(0, true)}>
        <Play size={14} />{t('从打乱回看', 'Replay from scramble')}
      </button>}
    </div>
    <h2>{finished ? t('前两层完成', 'First two layers complete')
      : !next ? t('收好最后一组', 'Finish the last pair')
      : tied ? t('下一组会落在哪？', 'Where will the next pair land?')
      : learn && comparisonKind(q) === 'extra' ? t('多走几步，能换来什么？', 'What do the extra moves buy?')
      : t('哪条路线更利于下一组？', 'Which route sets up the next pair?')}</h2>
    {!finished && <p className="la-copy">
      {t(`做${side(current.name, t)}${code ? ' ' + code : ''}`, `Insert the ${side(current.name, t)} pair${code ? ' ' + code : ''}`)}
      {next && startStage ? t(`，盯住${side(next.name, t)}这组。它现在是「${stageName(startStage, t)}」。`,
        ` and watch the ${side(next.name, t)} pair. It starts as “${stageName(startStage, t)}”.`)
        : t('，保住十字和其他三个槽。', ', preserving the cross and three completed slots.')}
    </p>}
    {!selection && tied && next && <>
      <Steps moves={q.choices[0].moves} offset={prefix.length} replay={replay} />
      <p className="la-guide">{few ? t('预算内只列出一条候选。想象走完它，再判断下一组。', 'One candidate fits the budget. Predict what it leaves.')
        : t('候选对下一组的效果同级，先猜这条走法的结果。', 'The candidates score equally. Predict the outcome of this route.')}</p>
      <StagePicker choose={stage => choose(q.choices[0], stage)} answer={guess} expected={pairStage(q.choices[0].end, next)} />
    </>}
    {!next && !selection && <Steps moves={active.moves} offset={prefix.length} replay={replay} />}
    {next && (selection || !tied) && <div className="la-paths">
      {choices.map((item, i) => <button type="button" className="la-option" key={i} onClick={() => choose(item)}
        aria-pressed={selection === item} data-good={!!selection && result(item) === high || undefined}>
        {next && selection && <Diagram pos={pos} state={item.end} pieces={pieces(next)} focus={next.corner} size={68} view={view} />}
        <span>
          <b>{item === personal ? t('我的走法', 'Mine') : i === 0 ? 'A' : 'B'}</b>
          <code>{formatMoves(item.moves)}</code>
          {next && selection && <small>{stageName(pairStage(item.end, next), t)}</small>}
        </span>
        <small>
          <span>{selection && result(item) === high && <Check size={14} />}{t(`${item.moves.length} 步`, `${item.moves.length} moves`)}</span>
          {item.moves.length > q.min && <span>{t(`多 ${item.moves.length - q.min} 步`, `${item.moves.length - q.min} extra`)}</span>}
        </small>
      </button>)}
    </div>}
    {selection ? <>
      {finished ? <Takeaway correct={verdict}>{t(`从打乱开始共 ${line.moves.length} 步。点左侧从该段重播，点走法停在那一步。`,
        `${line.moves.length} moves from the scramble. Replay from a section or select any move to stop there.`)}</Takeaway>
        : next && nextState && <Takeaway correct={verdict}>
          {guess && first?.path === active && t(`你猜的是「${stageName(guess, t)}」。`, `Your prediction was “${stageName(guess, t)}”. `)}
          {landing(active.end, next, t)} <CaseLink state={active.end} slot={next} />
        </Takeaway>}
      {!finished && turning && <div className="la-guide la-turn">
        {turning.step > 0 && <button className="xc-quiet" type="button" onClick={() => replay.go(prefix.length + turning.step)}>
          {t(`看第 ${turning.step} 步`, `Move ${turning.step}`)}
        </button>}
        {turning.text}
      </div>}
      {finished ? <div className="la-sections">
        {sections.map(({ from, to, solved }) => <div key={from}>
          <button type="button" className="xc-quiet" onClick={() => replay.go(from, true)}
            aria-label={t(`从第 ${from + 1} 步重播`, `Replay from move ${from + 1}`)}>
            <Play size={14} />
            {to === opening ? t('开局', 'Opening') : solved.length
              ? <span>{solved.map(slot => <Pair key={slot.name} pos={pos} slot={slot} />)}</span>
              : t('前段', 'Earlier')}
          </button>
          <Steps replay={replay} moves={line.moves.slice(from, to)} offset={from} />
        </div>)}
      </div> : <Steps replay={replay} moves={active.moves} offset={prefix.length}
        accent={turning ? [turning.step - 1] : undefined} />}
      {finished ? <Finish exercise={exercise} /> : <div className="la-actions">
        <button className="xc-primary" type="button" onClick={() => advance(active)}>
          {t('沿这条路线继续', 'Continue this route')}<ArrowRight size={17} />
        </button>
        <button className="xc-quiet" type="button" onClick={() => replay.go(prefix.length, true)}>{t('重播本组', 'Replay pair')}</button>
      </div>}
    </> : <>
      {!next && <button className="xc-primary la-do" type="button" onClick={() => choose(active)}>{t('完成入槽', 'Finish insertion')}<Play size={16} /></button>}
      {next && !tied && <p className="la-guide">{t(`本关最短候选 ${q.min} 步，最多 ${q.min + allowance} 步。优先看下一组能否入槽、配好、留在三楼，再看能否留成其他标态。`,
        `The shortest candidate takes ${q.min} moves. You can use up to ${q.min + allowance}. Prefer a solved pair, then a matched top pair, both pieces on top, then another standard case.`)}</p>}
      <div className="la-relay-foot">
        {learn && next && <Hint show={() => replay.go(prefix.length)}>
          {startStage === 'top' || startStage === 'paired'
            ? t('下一组的角棱都在三楼。看当前组下压或上提时，哪块会被带到下面。', 'Both pieces are on top. Which one would be carried down by the opening or closing move?')
            : t('先找下一组卡在下方的块，观察当前组打开哪一面能把它带出来。', 'Locate a piece below the top layer. Which opening can bring it up?')}
        </Hint>}
        <PersonalRoute start={start} slot={current} max={q.min + allowance} submit={path => {
          const same = q.choices.find(c => formatMoves(c.moves) === formatMoves(path.moves));
          choose(same ?? path, undefined, true);
        }} />
      </div>
    </>}
    </>}
  </LessonBoard>;
}
