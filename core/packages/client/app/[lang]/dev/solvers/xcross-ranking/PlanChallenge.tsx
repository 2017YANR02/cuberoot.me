'use client';

import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Play, RotateCcw, Undo2 } from '@app-foundation/icons/lucide';
import { formatMoves, invertSequence, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import { useT } from '@/hooks/useT';
import { Board, lookAt, pieceView, useMask } from './Board';
import { Diagram, sharedView } from './Diagram';
import { editBetween, findHalfTurns } from './bridge';
import { HalfTurn } from './HalfTurn';
import { landingLabel, outcome, pieceName, place, side } from './explain';
import { complete, coordinate, filled, joined, stickers, type Position, type Slot, type State } from './geometry';
import type { Plan } from './planner';
import type { Contents } from './useLesson';

/** Stop just before a familiar turn. Show the two destinations, withholding
 * the new moves. Guided takes over at the same physical checkpoint. */
type Props = { contents: Contents; start: (part: number, offset?: number) => void };

export function PlanChallenge(props: Props) {
  const [rewind, setRewind] = useState(false);
  const [found, setFound] = useState(false);
  const { guide, pos, bridge } = props.contents.lesson;
  const question = useMemo(() => bridge?.result === 'edit' ? findHalfTurns(bridge.base, guide) : undefined, [bridge, guide]);
  if (rewind && bridge?.result === 'edit') {
    const edit = editBetween(bridge.base, guide)!;
    return <WorkBack pos={pos} plan={guide} to={edit.to} extra={edit.extra} before={bridge.base.states[edit.oldTo]} close={() => setRewind(false)} />;
  }
  if (question && bridge && !found) return <HalfTurn pos={pos} guide={guide} base={bridge.base} question={question}
    next={at => {
      // The learner already lifted the pair. Resume at the top turn in
      // the same position. Keep the comparison available when skipping.
      const part = props.contents.beats.findIndex(b => b.from === at && b.aim === 'split');
      if (part >= 0) props.start(part, 1);
      else setFound(true);
    }} back={() => setRewind(true)} />;
  return <Change {...props} rewind={() => setRewind(true)} />;
}

function Change({ contents, start, rewind }: Props & { rewind: () => void }) {
  const t = useT();
  const { guide, pos, stage, bridge, fixed } = contents.lesson;
  const { base, result } = bridge!;
  const edit = result === 'edit' ? editBetween(base, guide)! : undefined;
  const extra = edit?.extra ?? guide.targets.find(s => !base.targets.includes(s))!;
  const from = edit?.from ?? 0;
  const to = edit?.oldTo ?? base.moves.length;
  const insert = !!edit && from === to;
  const append = insert && to === base.moves.length;
  const free = result === 'free';
  const already = result === 'other' && complete(base.states.at(-1)!, stage, fixed);
  const part = edit ? contents.beats.findIndex(b => b.from === from) : -1;
  const old = base.states[to], goal = guide.states[edit?.to ?? guide.moves.length];
  const piece = edit?.moved.includes(extra.corner) ? extra.corner : edit?.moved[0] ?? extra.edge;
  const ids = useMemo(() => [piece, piece === extra.edge ? extra.corner : extra.edge], [extra, piece]);
  const outline = useMemo(() => ids.flatMap(stickers), [ids]);
  const name = pieceName(pos, piece, t);
  const slot = side(extra.name, t);
  const prefix = formatMoves(base.moves.slice(0, from));
  const suffix = formatMoves(base.moves.slice(to));
  const partMoves = formatMoves(base.moves.slice(from, to));
  const player = useRef<AlgPlayerHandle>(null);
  const [focused, setFocused] = useState(true);
  const [ready, setReady] = useState(false);
  const [request, setRequest] = useState(0);
  const [step, setStep] = useState(0);
  const current = base.states[Math.min(from + step, to)];
  const scene = useMemo(() => pieceView(base.states[from], piece), [base, from, piece]);
  const mask = useMask(guide, focused);
  const angle = sharedView(old, goal, ids);
  const stepNumber = from + 1;
  const paired = joined(base.states[from], extra);
  const end = !suffix;
  const arrive = edit && !end && !filled(goal, extra);
  const reorient = arrive && place(old, piece, t) === place(goal, piece, t);
  const keep = stage === 2 && edit?.moved.length === 1
    ? t('能让另外七块都按原计划落位吗？', 'Can the other seven pieces land exactly as planned?')
    : t('能保住十字棱的落点吗？', 'Can the cross edges still land as planned?');
  const oldName = outcome(base, t);
  const newName = guide.crossAt ? outcome(guide, t) : t('补全槽位', 'Fill the slots');
  const heading = free ? t('已经多做了一对', 'You got a free pair')
    : already ? t('原解已经达标', 'Your plan works')
    : !edit ? t('换个起点试试', 'Try another approach')
    : append ? t('接着补一对', 'Add a pair at the end')
    : insert ? t(`在第 ${stepNumber} 步前加一段`, `Before move ${stepNumber}`)
    : to === stepNumber ? t(`只改第 ${stepNumber} 步`, `Change move ${stepNumber}`)
    : t(`改第 ${stepNumber} 到 ${to} 步`, `Change moves ${stepNumber}–${to}`);
  const explanation = free
    ? t(`原来的走法已经做好了${slot}槽。留意${pieceName(pos, extra.corner, t)}从哪里开始和${pieceName(pos, extra.edge, t)}一起走。`,
      `Your route already solves the ${slot} slot. Spot where the ${pieceName(pos, extra.corner, t)} and ${pieceName(pos, extra.edge, t)} start travelling together.`)
    : already
    ? t(`你用 ${base.moves.length} 步做到了。再试试这条 ${guide.moves.length} 步的走法，留意哪一步能同时带动两块。`,
      `You solved it in ${base.moves.length} moves. Try this ${guide.moves.length}-move plan and spot where two pieces can travel together.`)
    : !edit
    ? t(`保留原走法、只改一处，这次没找到足够短的解。换条思路，从打乱里找${pieceName(pos, extra.edge, t)}和${pieceName(pos, extra.corner, t)}。`,
      `We could not find a short, single change to this plan. Start fresh and look for the ${pieceName(pos, extra.edge, t)} and ${pieceName(pos, extra.corner, t)}.`)
    : reorient
    ? t(`后面的 ${suffix} 照旧。${name}的位置对了，但要让${landingLabel(pos, goal, old, piece, t)}，才能进${slot}槽。${keep}`,
      `Keep ${suffix}. The ${name} is in the right spot, but it needs ${landingLabel(pos, goal, old, piece, t)} to reach the ${slot} slot. ${keep}`)
    : arrive
    ? t(`后面的 ${suffix} 照旧。要让${slot}槽跟着完成，${name}得先到${place(goal, piece, t)}。${keep}`,
      `Keep ${suffix}. For the ${slot} slot to work, the ${name} needs to reach the ${place(goal, piece, t)} first. ${keep}`)
    : t(`${paired ? '角和棱已经连好了。' : '先看' + name + '。'}把这一对送进${slot}槽，${stage === 2 ? '原来那一对和十字棱都' : '十字棱都'}要回到原计划的位置。`,
      `${paired ? 'The pair is ready.' : 'Watch the ' + name + '.'} Fill the ${slot} slot, keeping ${stage === 2 ? 'the first pair and ' : ''}the cross edges on their original path.`);
  const change = edit && contents.beats[part]?.from === from;
  const view = !step && prefix ? t(`已走完 ${prefix}`, `After ${prefix}`)
    : step ? t(`原解第 ${from + step} 步 ${MOVE_NAMES[base.moves[from + step - 1]]}`, `Original move ${from + step}  ${MOVE_NAMES[base.moves[from + step - 1]]}`)
    : t('从打乱开始', 'Start from the scramble');
  return <Board pos={pos} player={player} state={current} plan={guide} focused={focused} onFocus={() => setFocused(f => !f)}
    cube={<AlgPlayer ref={player} puzzle="3x3" set="" engine="sim" controlMode="none" fillPane hideResetView interactionMode="view"
      setup={[pos.setup, prefix].filter(Boolean).join(' ')} orientation={pos.orientation} alg={partMoves}
      highlightedStickers={outline} stickeringAtStep={mask} sceneRot={scene} moveDurationMs={630} waitForTurnBeforeAdvance
      playRequest={request} onReady={() => setReady(true)} onStepChange={setStep} />}
    footer={<span>{view}</span>}>
    <div className="xc-instruction-top">{oldName}<ArrowRight size={16} />{newName}
      {arrive && <button type="button" className="xc-quiet xc-trial xc-think" onClick={rewind}>
        <Undo2 size={16} />{t('倒推落点', 'Work back')}
      </button>}
    </div>
    <div className="xc-body xc-bridge">
      <h2>{heading}</h2>
      <div className="xc-track" aria-label={t('原来的走法', 'Original plan')}>
        {prefix && <code>{prefix}</code>}
        {edit ? <strong>{insert ? '?' : partMoves}</strong> : <code>{partMoves}</code>}
        {suffix && <code>{suffix}</code>}
      </div>
      <p>{explanation}</p>
      {edit && <div className="xc-contrast">
        {[old, goal].map((state, i) => <div key={i}>
          <Diagram pos={pos} state={state} pieces={ids} focus={piece} view={angle} size={76} />
          <span><b>{i ? t('目标', 'Target') : insert ? t('现在', 'Now') : t(partMoves + ' 后', 'After ' + partMoves)}</b>{landingLabel(pos, state, i ? old : goal, piece, t)}</span>
        </div>)}
      </div>}
    </div>
    <div className="xc-actions">
      <button type="button" className="xc-primary" onClick={() => start(change ? part : -1)}>
        {change ? t('我来试试', 'Try the change') : t('从头跟练', 'Start lesson')}<ArrowRight size={17} />
      </button>
      {partMoves && <button type="button" className="xc-quiet" disabled={!ready} onClick={() => {
        if (step) player.current?.seekStep?.(0);
        else setRequest(n => n + 1);
      }}>
        {step ? <><RotateCcw size={16} />{t('退回', 'Rewind')}</> : <><Play size={16} />{t('看原走法', 'Play original')}</>}
      </button>}
      {change && from > 0 && <button type="button" className="xc-quiet" onClick={() => start(-1)}>{t('从头跟练', 'Start over')}</button>}
    </div>
  </Board>;
}

/** The old and new routes have the same suffix. Rewind it from a solved
 * slot to prove where both pieces have to be, without revealing the edit. */
function WorkBack({ pos, plan, to, extra, before, close }: {
  pos: Position; plan: Plan; to: number; extra: Slot; before: State; close: () => void;
}) {
  const t = useT();
  const player = useRef<AlgPlayerHandle>(null);
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(true);
  const mask = useMask(plan, focused);
  const turns = useMemo(() => invertSequence(plan.moves.slice(to)), [plan, to]);
  const ids = useMemo(() => [extra.corner, extra.edge], [extra]);
  const at = plan.moves.length - step;
  const s = plan.states[at];
  const moved = step ? ids.filter(id => coordinate(plan.states[at + 1], id) !== coordinate(s, id)) : [];
  const last = step === turns.length;
  const tilted = last ? ids.find(id => coordinate(before, id) !== coordinate(s, id) && place(s, id, t) === place(before, id, t)) : undefined;
  const piece = tilted ?? moved[0] ?? extra.corner;
  const scene = useMemo(() => pieceView(plan.states.at(-1)!, extra.corner), [plan, extra]);
  const where = side(extra.name, t);
  const original = MOVE_NAMES[plan.moves[at - 1]];
  const undo = MOVE_NAMES[turns[step]];
  const prior = MOVE_NAMES[turns[step - 1]];
  const message = !step
    ? t(`假设${where}槽已经跟十字一起做好了。原来最后一转是 ${original}，往回拧 ${undo}，看看角和棱会去哪里。`,
      `Start with the ${where} slot and the cross solved. The last turn is ${original}. Undo it with ${undo}. Where will the two pieces go?`)
    : tilted !== undefined
    ? t(`${pieceName(pos, piece, t)}还在${place(s, piece, t)}。原来${landingLabel(pos, before, s, piece, t)}，倒推后发现要让${landingLabel(pos, s, before, piece, t)}。`,
      `The ${pieceName(pos, piece, t)} belongs at the same spot, the ${place(s, piece, t)}. Change from ${landingLabel(pos, before, s, piece, t)} to ${landingLabel(pos, s, before, piece, t)}.`)
    : !moved.length
    ? t(`${prior} 没有碰到这两块。记住它们在这一面的位置。`, `${prior} leaves both pieces where they are. Remember their positions.`)
    : t(`倒转 ${prior} 后，${moved.map(id => pieceName(pos, id, t) + '在' + place(s, id, t)).join('，')}。`,
      `After ${prior}, ${moved.map(id => 'the ' + pieceName(pos, id, t) + ' is at the ' + place(s, id, t)).join(' and ')}.`);
  const caption = !last ? t(`接下来撤销 ${original}`, `Undo ${original} next`)
    : t('这就是要先到的位置', 'This is where to aim');
  return <Board pos={pos} player={player} state={s} plan={plan} focused={focused} onFocus={() => setFocused(f => !f)}
    cube={<AlgPlayer ref={player} puzzle="3x3" set="" engine="sim" controlMode="none" fillPane hideResetView interactionMode="view"
      setup={pos.setup + ' ' + formatMoves(plan.moves)} alg={formatMoves(turns)} orientation={pos.orientation}
      highlightedStickers={ids.flatMap(stickers)} stickeringAtStep={mask} sceneRot={scene} moveDurationMs={660}
      waitForTurnBeforeAdvance onReady={() => setReady(true)} onStepChange={setStep} />}
    footer={<span>{caption}</span>}>
    <div className="xc-instruction-top">
      <span>{t('倒推落点', 'Work back')} {step} / {turns.length}</span>
      {!last && <button type="button" className="xc-quiet xc-trial" onClick={close}>{t('回到题目', 'Back to lesson')}</button>}
    </div>
    <div className="xc-body xc-bridge" aria-live="polite">
      <h2>{last ? t('记住这两块', 'Remember these pieces') : t('从终点往回走', 'Start at the finish')}</h2>
      <div className="xc-track">{turns.map((m, i) => i === step ? <strong key={i}>{MOVE_NAMES[m]}</strong> : <code key={i}>{MOVE_NAMES[m]}</code>)}</div>
      <p>{message}</p>
      {last && <div className="xc-contrast">
        {ids.map(id => <div key={id}>
          <Diagram pos={pos} state={s} pieces={[id]} focus={id} size={66} />
          <span><b>{pieceName(pos, id, t)}</b>{landingLabel(pos, s, before, id, t)}</span>
        </div>)}
      </div>}
    </div>
    <div className="xc-actions">
      {last ? <button type="button" className="xc-primary" onClick={close}><ArrowLeft size={16} />{t('回到题目', 'Back to lesson')}</button>
        : <button type="button" className="xc-primary" disabled={!ready} onClick={() => {
          if (!player.current?.isUserMovePending?.(false)) player.current?.playMove?.(step);
        }}><Undo2 size={17} />{t('倒着拧', 'Undo')} {undo}</button>}
      {step > 0 && <button type="button" className="xc-quiet" onClick={() => {
        player.current?.seekStep?.(0);
        lookAt(player.current, plan.states.at(-1)!, extra.corner);
      }}><RotateCcw size={16} />{t('再来一次', 'Start again')}</button>}
      {last && <button type="button" className="xc-quiet" onClick={() => lookAt(player.current, s, piece)}>{t('看落点', 'Show landing')}</button>}
    </div>
  </Board>;
}
