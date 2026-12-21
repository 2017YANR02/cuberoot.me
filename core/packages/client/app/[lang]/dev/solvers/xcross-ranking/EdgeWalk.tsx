'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Check, Lightbulb, Play, RotateCcw, Undo2 } from '@app-foundation/icons/lucide';
import { applyMove, FACE_NAMES, formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { useT } from '@/hooks/useT';
import { Board, lookAt, pieceView, usePieceMask, useRevealLanding } from './Board';
import { Diagram, FacePath, TurnArc } from './Diagram';
import { edgeCue, placeEdge, simplerOrder, swapClue, type Leg, type Swap } from './oneEdge';
import { colorName, describeMove, direction, pieceColors, pieceName, place } from './explain';
import { atHome, complete, cross, crossHome, faces, faceTile, location, stickers, type Position, type State } from './geometry';
import { fold } from './insertions';
import type { Lesson } from './planner';

type Props = {
  lesson: Lesson;
  first?: number;
  close: () => void;
  solved: () => void;
  compare: (moves: number[]) => void;
  build: (moves: number[]) => void;
  practice: (moves: number[]) => void;
};

/** The learner chooses the order. Only recommend the next edge after
 * committing the last one, since that can shorten the next route. */
export function EdgeWalk(props: Props) {
  const { lesson: { pos }, first } = props;
  const [path, setPath] = useState<Leg[]>([]);
  const [which, setWhich] = useState(first);
  const [step, setStep] = useState(0);
  const [retry, setRetry] = useState<Swap>();
  const start = path.at(-1)?.states.at(-1) ?? pos.start;
  const leg = useMemo(() => which === undefined ? undefined : placeEdge(start, which), [start, which]);
  const prefix = path.flatMap(x => x.moves);
  const suggested = retry?.route[path.length - retry.from]?.edge;
  if (!leg?.moves.length) return <ChooseEdge {...props} start={start} path={path} retry={retry}
    pick={edge => { if (edge !== suggested) setRetry(undefined); setWhich(edge); }}
    swap={change => {
      setPath(path.slice(0, change.from));
      setRetry(change);
      setWhich(change.route[0].edge);
    }}
    undo={() => { setPath(path.slice(0, -1)); if (retry && path.length <= retry.from) setRetry(undefined); }} />;
  return <TeachTurn key={step} pos={pos} leg={leg} step={step} prefix={prefix}
    cancel={() => { setWhich(undefined); setStep(0); }}
    back={() => setStep(step - 1)}
    advance={() => {
      if (step + 1 < leg.moves.length) setStep(step + 1);
      else { setPath([...path, leg]); setStep(0); setWhich(undefined); }
    }} />;
}

function ChooseEdge({ lesson, close, compare, practice, build, path, start, pick, undo, solved, retry, swap }: Props & {
  path: Leg[]; start: State; pick: (edge: number) => void; undo: () => void; retry?: Swap; swap: (change: Swap) => void;
}) {
  const { pos, stage, fixed } = lesson;
  const t = useT();
  const player = useRef<AlgPlayerHandle>(null);
  const [focused, setFocused] = useState(true);
  const mask = usePieceMask(cross, focused);
  const choices = useMemo(() => cross.map(e => placeEdge(start, e)), [start]);
  const count = crossHome(start).length;
  const done = count === 4;
  const goal = complete(start, stage, fixed);
  useEffect(() => { if (goal) solved(); }, [goal, solved]);
  const moves = path.flatMap(x => x.moves);
  const folds: string[] = [];
  const compact = fold(moves, (a, b, result) => {
    const both = formatMoves([a, b]);
    folds.push(result === undefined ? t(`${both} 抵消`, `${both} cancels`) : `${both} = ${MOVE_NAMES[result]}`);
  });
  const suggested = choices.filter(l => l.moves.length).sort((a, b) => a.moves.length - b.moves.length)[0];
  const follow = retry?.route[path.length - retry.from]?.edge;
  const change = useMemo(() => done ? simplerOrder(path) : undefined, [done, path]);
  const focus = follow ?? suggested?.edge ?? path.at(-1)?.edge ?? cross[0];
  const scene = useMemo(() => pieceView(start, focus), [start, focus]);
  const saved = path.at(-1);
  const extra = saved ? crossHome(start).filter(id => id !== saved.edge && !atHome(saved.states[0], id)) : [];
  const bonus = extra.length ? t(`还顺便做好了${extra.map(e => pieceName(pos, e, t)).join('、')}。`,
    `You also solved the ${extra.map(e => pieceName(pos, e, t)).join(' and ')}. `) : '';
  const title = done ? t('十字做好了！', 'Cross complete!') : path.length
    ? t('再选一条棱', 'Pick the next edge') : t('想先做哪一条？', 'Which edge first?');
  const total = retry ? t(`这次 ${compact.length} 步，比上次少 ${retry.saved} 步。`,
    `This time you used ${compact.length} moves, saving ${retry.saved}.`)
    : !stage && compact.length === lesson.min ? t(`${compact.length} 步，已经是最短十字。`, `${compact.length} moves, a shortest possible cross.`)
    : t(`共 ${compact.length} 步。`, `${compact.length} ${compact.length === 1 ? 'move' : 'moves'} in total.`);
  const why = done ? t(`${bonus}四条棱都对上了侧面中心。${total}`, `${bonus}All four edges match their side centres. ${total}`)
    : follow !== undefined ? t(`${bonus}照新顺序，接下来做${pieceName(pos, follow, t)}。找找它现在在哪儿。`,
      `${bonus}The ${pieceName(pos, follow, t)} comes next in the new order. Where is it now?`)
    : t(`${bonus}点魔方上的棱或下面的小图。可以先选步数少的，每做好一条就停下来再看。`,
      `${bonus}Tap an edge or a diagram. Try a short route first. Stop and look again after each edge.`);
  function choose(sid?: string) {
    if (!sid) return;
    const leg = choices.find(x => x.moves.length && stickers(x.edge).includes(sid));
    if (leg) pick(leg.edge);
  }
  return <Board pos={pos} player={player} state={start} pieces={cross} focused={focused} onFocus={() => setFocused(v => !v)}
    cube={<AlgPlayer ref={player} puzzle="3x3" engine="sim" set="" fillPane controlMode="none" hideResetView
      alg="" setup={[pos.setup, formatMoves(moves)].filter(Boolean).join(' ')} orientation={pos.orientation}
      sceneRot={scene} stickeringAtStep={mask} interactionMode="view" onCubeletTap={tap => choose(tap.stickerId)} />}
    footer={<span>{t('十字', 'Cross')} {count}/4</span>}>
    <div className="xc-instruction-top">
      <span>{retry ? t('换个顺序', 'A new order') : t('一条条做', 'Edge by edge')}</span>
      <button data-xc-control type="button" className="xc-quiet xc-trial" onClick={close}><ArrowLeft size={16} />{t('回到题目', 'Back to lesson')}</button>
    </div>
    <div className="xc-body xc-investigation xc-bridge xc-edge-pick">
      {done && <Image className="xc-pet" alt="" src="/deskpet/rootbeast-3d/happy.webp?v=1" unoptimized width={64} height={64} />}
      <h2>{title}</h2>
      <p aria-live="polite">{why}</p>
      {done ? <div className="xc-sequence">
        {path.map(l => <button data-xc-control key={l.edge} type="button" onClick={() => lookAt(player.current, start, l.edge)}>
          <CubeColorChip colors={pieceColors(pos, l.edge)} title={pieceName(pos, l.edge, t)} />
          <code>{formatMoves(l.moves)}</code>
        </button>)}
      </div> : <div className="xc-scout-options">
        {choices.map(({ edge, moves }) => {
          const label = !moves.length ? t('已归位', 'Home') : t(`${moves.length} 步`, `${moves.length} ${moves.length === 1 ? 'turn' : 'turns'}`);
          return <button data-xc-control type="button" className="xc-quiet" key={edge} onClick={() => pick(edge)}
            aria-current={edge === follow ? 'step' : undefined} aria-label={pieceName(pos, edge, t) + ' ' + label} disabled={!moves.length}>
            <Diagram pos={pos} state={start} pieces={[edge]} focus={edge} size={70} />
            <span className="xc-edge-name"><CubeColorChip colors={pieceColors(pos, edge)} title="" />{colorName(pos, faces(edge)[1], t)}</span>
            {moves.length ? label : <Check size={18} />}
          </button>;
        })}
      </div>}
      {done && !!folds.length && <div className="xc-inline xc-edge-fold">
        <span>{t(`刚才拧了 ${moves.length} 下，同面合并`, `${moves.length} turns before combining`)}</span>
        {folds.map((line, i) => <code key={i}>{line}</code>)}
      </div>}
      {change && <p className="xc-tip">{swapClue(pos, change, t)}</p>}
    </div>
    <div className="xc-actions">
      {goal && <button data-xc-control type="button" className="xc-primary" onClick={() => compare(compact)}>
        {t('对照短解', 'Compare routes')}<ArrowRight size={17} />
      </button>}
      {done && !goal && <button data-xc-control type="button" className="xc-primary" onClick={() => build(compact)}>
        {t('用它做 XCross', 'Build an XCross')}<ArrowRight size={17} />
      </button>}
      {change && <button data-xc-control type="button" className="xc-quiet xc-trial" onClick={() => swap(change)}>
        <RotateCcw size={16} />{t(`换序少 ${change.saved} 步`, `Try saving ${change.saved} ${change.saved === 1 ? 'move' : 'moves'}`)}
      </button>}
      {!!path.length && !goal && <button data-xc-control type="button" className="xc-quiet" onClick={() => practice(moves)}>{t('自己接着拧', 'Take over')}</button>}
      {!!path.length && <button data-xc-control type="button" className="xc-quiet" onClick={undo}><Undo2 size={16} />{t('退回上一条', 'Undo last edge')}</button>}
    </div>
  </Board>;
}

function TeachTurn({ pos, leg, prefix, step, back, cancel, advance }: {
  pos: Position; leg: Leg; prefix: number[]; step: number;
  back: () => void; cancel: () => void; advance: () => void;
}) {
  const t = useT();
  const player = useRef<AlgPlayerHandle>(null);
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(true);
  const [chosen, setChosen] = useState<number>();
  const [hint, setHint] = useState(false);
  const [frame, setFrame] = useState(0);
  const [request, setRequest] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const ended = useCallback(() => setRevealed(true), []);
  const { id, move, borrowed, title, ask, why } = edgeCue(pos, leg, step, t);
  const start = leg.states[step], goal = leg.states[step + 1];
  const live = useMemo(() => frame && chosen !== undefined ? applyMove(start, chosen) : start, [frame, start, chosen]);
  const scene = useMemo(() => pieceView(start, id), [start, id]);
  const mask = usePieceMask(cross, focused);
  const outline = useMemo(() => stickers(id).concat(borrowed !== undefined && frame ? stickers(borrowed) : []), [id, frame, borrowed]);
  const playing = chosen !== undefined && !revealed;
  const correct = revealed && chosen === move;
  const nextEdge = step + 1 === leg.moves.length;
  const done = nextEdge && crossHome(goal).length === 4;
  useRevealLanding(player, live, revealed ? id : undefined);
  function tryMove(n?: number) {
    setRevealed(false);
    setHint(false);
    setChosen(n);
    setFrame(0);
    player.current?.seekStep?.(0);
    lookAt(player.current, start, id);
    if (n !== undefined) setRequest(r => r + 1);
  }
  const next = !nextEdge ? t('下一转', 'Next turn') : done ? t('看看十字', 'Check the cross') : t('选下一条', 'Next edge');
  const name = pieceName(pos, id, t);
  const colour = colorName(pos, 'D', t);
  const target = direction(location(goal, id)[0], t);
  const lost = crossHome(start).find(e => !atHome(live, e) && atHome(goal, e));
  const wrong = lost !== undefined
    ? t(`${pieceName(pos, lost, t)}也被带走了。让它留在原位，试试把${name}送到${place(goal, id, t)}。`,
      `That moved the ${pieceName(pos, lost, t)} too. Leave it at home and take the ${name} to the ${place(goal, id, t)}.`)
    : t(`${name}到了${place(live, id, t)}。这一步想去${place(goal, id, t)}，再看看要转多远。`,
      `The ${name} went to the ${place(live, id, t)}. Aim for the ${place(goal, id, t)}. How far should you turn?`);
  const show = revealed && chosen !== undefined;
  const face = FACE_NAMES[Math.floor(move / 3)];
  const cell = faceTile(start, id, face);
  const path = cell !== undefined && (move < 3 || hint || (show && !correct));
  return <Board pos={pos} player={player} state={live} pieces={cross} focused={focused} onFocus={() => setFocused(v => !v)} cue={hint ? 'hint' : 'turn'}
    cube={<AlgPlayer ref={player} puzzle="3x3" engine="sim" set="" fillPane controlMode="none" hideResetView
      setup={[pos.setup, formatMoves([...prefix, ...leg.moves.slice(0, step)])].filter(Boolean).join(' ')} orientation={pos.orientation}
      alg={MOVE_NAMES[chosen ?? move]} sceneRot={scene} interactionMode="view" highlightedStickers={outline}
      stickeringAtStep={mask} waitForTurnBeforeAdvance moveDurationMs={640} playRequest={request}
      onReady={() => setReady(true)} onStepChange={setFrame} onPlaybackEnd={ended} />}
    footer={<span>{t('十字', 'Cross')} {crossHome(live).length}/4</span>}>
    <div className="xc-instruction-top">
      <CubeColorChip className="xc-piece" colors={pieceColors(pos, id)} title={name} />
      <span>{step + 1} / {leg.moves.length}</span>
      <button data-xc-control type="button" className="xc-quiet xc-trial" onClick={cancel} disabled={playing}><ArrowLeft size={16} />{t('重新选棱', 'Pick another')}</button>
    </div>
    <div className="xc-body xc-bridge">
      <h2>{show ? correct ? nextEdge ? t('这条好了！', 'Edge solved!') : t('这一步对了', 'That works')
        : t('看看落点', 'Where did it go?') : title}</h2>
      <p aria-live="polite">{show ? correct ? why : wrong : ask}</p>
      {path && <FacePath pos={pos} face={face} pieces={[id]} goal={goal} before={show && !correct ? live : start}
        miss={show && !correct ? MOVE_NAMES[chosen] : undefined} />}
      {hint && <div className={path ? 'xc-tip' : 'xc-target'}>
        {path ? <Lightbulb size={17} /> : <div>
          <Diagram pos={pos} state={goal} pieces={[id]} focus={id} size={74} />
          <strong>{t('目标位置', 'Aim for this')}</strong>
        </div>}
        <span>{t(`看${name}的${colour}色贴纸。它要到${place(goal, id, t)}，朝${target}。`,
          `Follow the ${colour} sticker on the ${name}. It needs to reach the ${place(goal, id, t)} facing the ${target}.`)}</span>
      </div>}
    </div>
    <div className="xc-answer-space">
      {show ? <div className="xc-chosen">
        <strong data-good={correct}>{correct && <Check size={21} />}{MOVE_NAMES[chosen]}</strong>
        <button data-xc-control type="button" className="xc-quiet" onClick={() => tryMove(chosen)}><Play size={15} />{t('再看一遍', 'Replay')}</button>
      </div> : <div className="xc-choices" role="group" aria-label={t('选一个方向', 'Choose a turn')}>
        {[0, 1, 2].map(i => {
          const n = move - move % 3 + i;
          return <button data-xc-control type="button" key={n} className="xc-move" aria-pressed={chosen === n}
            disabled={playing || !ready} onClick={() => tryMove(n)} aria-description={describeMove(n, t)}>
            {path && <TurnArc cell={cell} move={n} />}{MOVE_NAMES[n]}
          </button>;
        })}
      </div>}
    </div>
    <div className="xc-actions">
      {show ? <button data-xc-control className="xc-primary" type="button" onClick={correct ? advance : () => tryMove()}>
        {correct ? <>{next}<ArrowRight size={17} /></> : <><Undo2 size={16} />{t('退回去再试', 'Undo and retry')}</>}
      </button> : <>
        {!!step && <button data-xc-control type="button" className="xc-quiet" disabled={playing} onClick={back}><Undo2 size={16} />{t('上一转', 'Previous turn')}</button>}
        {!hint && <button data-xc-control type="button" className="xc-quiet" disabled={!ready || playing}
          onClick={() => { lookAt(player.current, start, id); setHint(true); }}><Lightbulb size={16} />{t('给个提示', 'Hint')}</button>}
        <button data-xc-control type="button" className="xc-quiet" disabled={!ready || playing} onClick={() => tryMove(move)}><Play size={16} />{t('看示范', 'Show the move')}</button>
      </>}
      {correct && <button data-xc-control type="button" className="xc-quiet" onClick={() => tryMove()}><RotateCcw size={15} />{t('重试', 'Retry')}</button>}
    </div>
  </Board>;
}
