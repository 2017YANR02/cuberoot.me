'use client';

import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Redo2, RotateCw, Undo2 } from '@app-foundation/icons/lucide';
import { applyMove, formatMoves, INV_MOVE, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { Board, lookAt, pieceView, usePieceMask, useRevealLanding } from './Board';
import { Diagram } from './Diagram';
import { pieceName, side } from './explain';
import { atHome, complete, cross, slotCombo, slots, stickers, type Position, type Slot, type Stage } from './geometry';
import { backstory, landings, scan, trialResult, type Landing } from './scout';
import { orderPuzzle } from './order';
import { OrderLesson } from './OrderLesson';
import type { Plan } from './planner';

type View = 'edges' | 'slots' | 'back' | 'order';
export type Improvement = { slot: Slot; show: () => void };
type Props = {
  pos: Position; plan: Plan; first: number; close: () => void;
  fixed?: Slot[]; trySlot: (slot: string) => void; practice: (moves: number[]) => void;
  improve?: Improvement;
  edges: (edge: number) => void;
};

export function Inspection(props: Props) {
  const t = useT();
  const { plan, first } = props;
  const [view, setView] = useState<View>(plan.targets.length && (!cross.includes(first) || plan.method === 'block') ? 'slots' : 'edges');
  const [which, setWhich] = useState(0);
  const drops = useMemo(() => landings(plan), [plan]);
  const picks = useMemo(() => scan(props.pos, plan, view === 'slots', t), [props.pos, plan, view, t]);
  const [choice, setChoice] = useState<number>();
  const preferred = picks.findIndex(x => x.used && x.show.includes(first));
  const active = choice ?? (preferred >= 0 ? preferred : Math.max(0, picks.findIndex(x => x.used)));
  const items: { value: View; label: string }[] = [{ value: 'edges', label: t('四条棱', 'Edges') }];
  if (plan.targets.length) items.push({ value: 'slots', label: t('四个槽', 'Slots') });
  if (drops.length) items.push({ value: 'back', label: t('倒着想', 'Work back') });

  const puzzle = useMemo(() => orderPuzzle(plan), [plan]);
  if (puzzle) items.push({ value: 'order', label: puzzle.kind === 'borrow' ? t('借位', 'Keyhole') : t('换顺序', 'Order') });
  const tabs = <LiquidGlassChips items={items} value={view} ariaLabel={t('从哪里开始观察', 'Inspection strategy')}
      onChange={v => {
        if (v === 'back' && view === 'slots') setWhich(Math.max(0, drops.findIndex(d => d.slot === slots[active])));
        setChoice(undefined);
        setView(v);
      }} />;
  if (view === 'order' && puzzle) return <OrderLesson pos={props.pos} plan={plan} puzzle={puzzle} close={props.close} tabs={tabs} />;

  return <Investigation key={view + which} {...props} view={view} drops={drops} which={which}
    changeSlot={setWhich} active={active} focus={setChoice} picks={picks} tabs={tabs} />;
}

function reverseView(drop: Landing) {
  // Keep the turning face in view across the entire forward and backward arc.
  const face = MOVE_NAMES[drop.undo][0];
  const yaw = { L: 1.3, R: -1.3, F: -0.27, B: -2.87 }[face] ?? -0.42;
  return { x: face === 'D' ? -1.15 : -0.27, y: yaw, z: 0 };
}

function Investigation({ pos, plan, close, tabs, active, focus, view, picks, drops, which, changeSlot, fixed, trySlot, improve, practice, edges }: Props & {
  tabs: React.ReactNode; active: number; focus: (id: number) => void; view: View;
  picks: ReturnType<typeof scan>; drops: Landing[]; which: number; changeSlot: (id: number) => void;
}) {
  const t = useT();
  const player = useRef<AlgPlayerHandle>(null);
  const [ready, setReady] = useState(false);
  const [frame, setFrame] = useState(0);
  const [focused, setFocused] = useState(true);
  const reversed = frame === 1;
  const current = picks[active];
  const chosen = slots[active];
  const unlock = !!fixed && plan.targets.length === 1 && current.used;
  const landing = drops.find(d => d.slot === chosen);
  const drop = view === 'back' ? drops[which] : undefined;
  const trial = drop ? undefined : current.trial;
  const tried = trial !== undefined && reversed;
  const pieces = useMemo(() => drop?.show ?? (trial === undefined ? current.show : [...new Set([...current.show, ...cross])]),
    [current, drop, trial]);
  const mask = usePieceMask(pieces, focused);
  const state = useMemo(() => drop ? plan.states[drop.at - Number(reversed)]
    : tried ? applyMove(pos.start, trial) : pos.start, [pos, plan, drop, tried, trial, reversed]);
  useRevealLanding(player, state, tried ? current.borrowed ?? current.piece : undefined);
  const move = drop ? plan.moves[drop.at - 1] : trial === undefined ? 0 : INV_MOVE[trial];
  const alg = drop || trial !== undefined ? formatMoves([INV_MOVE[move], move]) : '';
  const canContinue = tried && !complete(state, plan.targets.length as Stage, fixed);
  const setup = drop ? pos.setup + ' ' + formatMoves(plan.moves.slice(0, drop.at)) : pos.setup;
  const [scene] = useState(() => drop ? reverseView(drop) : pieceView(pos.start, current.borrowed ?? current.piece));
  const outline = useMemo(() => (drop ? [...new Set([...drop.moved, ...drop.edges])] : current.show).flatMap(stickers), [drop, current]);
  function previewMove() {
    if (!player.current?.isUserMovePending?.(false)) player.current?.playMove?.(reversed ? 1 : 0);
  }
  const title = drop ? (drop.slot ? t(`${side(drop.slot.name, t)}槽怎么进？`, `How to fill the ${side(drop.slot.name, t)} slot?`)
    : t('最后一转从哪来？', 'Plan the last turn')) : view === 'slots' ? t('哪两块能连起来？', 'What can connect?') : t('先看底色朝哪', 'Find the bottom stickers');
  return <Board pos={pos} player={player} focused={focused} state={state} pieces={pieces} onFocus={() => setFocused(v => !v)}
    cube={<AlgPlayer ref={player} puzzle="3x3" engine="sim" set="" setup={setup} orientation={pos.orientation}
      alg={alg} sceneRot={scene} stickeringAtStep={mask}
      highlightedStickers={outline} moveDurationMs={760} fillPane controlMode="none" interactionMode="view" hideResetView
      onStepChange={setFrame} onReady={() => setReady(true)} />}
    footer={drop ? <span>{reversed ? t(`做 ${MOVE_NAMES[move]} 之前`, `Before ${MOVE_NAMES[move]}`)
      : t(`做完 ${MOVE_NAMES[move]} 的样子`, `After ${MOVE_NAMES[move]}`)}</span> :
      <span><RotateCw size={15} aria-hidden />{t('拖动魔方看另一面', 'Drag the cube to look around')}</span>}>
    <div className="xc-instruction-top">{tabs}</div>
    <div className="xc-body xc-investigation">
      <h2>{title}</h2>
      {drop ? drops.length > 1 && <div className="xc-scout-options xc-drops">
        {drops.map((d, i) => <button data-xc-control type="button" className="xc-quiet" key={d.slot!.name} onClick={() => changeSlot(i)} aria-pressed={i === which}>
          <Diagram pos={pos} state={plan.states[d.at]} pieces={d.show} focus={d.slot!.corner} size={58} />
          {side(d.slot!.name, t)}
        </button>)}
      </div> : <div className="xc-scout-options">
        {picks.map((pick, i) => <button data-xc-control type="button" className="xc-quiet" key={i} aria-pressed={i === active}
          aria-label={(view === 'slots' ? side(slots[i].name, t) : pieceName(pos, pick.piece, t)) + ' ' + pick.tag}
          onClick={() => {
            player.current?.seekStep?.(0);
            setFrame(0);
            focus(i);
            lookAt(player.current, pos.start, pick.borrowed ?? pick.piece);
          }}>
          <Diagram pos={pos} state={pos.start} pieces={pick.show} focus={pick.piece} size={70} />
          {view === 'slots' && <span>{side(slots[i].name, t)}</span>}
          {pick.tag}
        </button>)}
      </div>}
      <p aria-live="polite">{drop ? backstory(pos, plan, drop, reversed, t)
        : tried ? trialResult(pos, state, current, view === 'slots' ? chosen : undefined, t) : current.why}
      </p>
      {!tried && !drop && view === 'slots' && <p className="xc-small">{landing && landing.edges.length === 1
        ? t(`这个槽能和${pieceName(pos, landing.edges[0], t)}在同一转完成。点「倒着想」看看。`,
          `This slot and the ${pieceName(pos, landing.edges[0], t)} finish in one turn. Try Work back.`)
        : current.used
        ? t('这条路线会用到这个槽。', 'This is a slot used by the lesson.')
        : t('这是另一种起点。可以单独试试这个槽。', 'This is another starting point. Try this slot on its own.')}</p>}
    </div>
    <div className="xc-actions">
      {drop && <button data-xc-control className="xc-primary" disabled={!ready} type="button"
        onClick={previewMove}>
        {reversed ? <><Redo2 size={17} />{t('顺着拧', 'Forward')} {MOVE_NAMES[move]}</>
          : <><Undo2 size={17} />{t('倒着拧', 'Undo')} {MOVE_NAMES[drop.undo]}</>}
      </button>}
      {trial !== undefined && <button data-xc-control className="xc-primary" type="button" disabled={!ready} onClick={previewMove}>
        {tried ? <><Undo2 size={17} />{t('拧回', 'Reverse with')} {MOVE_NAMES[move]}</>
          : <><Redo2 size={17} />{t('试试', 'Try')} {MOVE_NAMES[trial]}</>}
      </button>}
      {canContinue && <button data-xc-control type="button" className="xc-quiet" onClick={() => practice([trial])}>
        {t('接着拧', 'Take over')}
      </button>}
      {!tried && view === 'edges' && !atHome(pos.start, current.piece) && <button data-xc-control type="button" className="xc-quiet"
        onClick={() => edges(current.piece)}>{t('先做这条', 'Start with this edge')}</button>}
      <button data-xc-control type="button" className={alg ? 'xc-quiet' : 'xc-primary'} onClick={close}>
        <ArrowLeft size={17} />{t('回到题目', 'Back to lesson')}
      </button>
      {!tried && view === 'slots' && <button data-xc-control type="button" className="xc-quiet" onClick={() => trySlot(unlock ? '' : slotCombo([chosen]))}>
        {unlock ? t('改为任选槽', 'Any slot') : t('单练这个槽', 'Train this slot')}
      </button>}
      {!tried && view === 'slots' && improve?.slot === chosen && <button data-xc-control type="button" className="xc-quiet" onClick={improve.show}>
        {plan.targets.length === 2 ? t('从 XCross 改起', 'Build on XCross') : t('从十字改起', 'Build on this cross')}
      </button>}
    </div>
  </Board>;
}
