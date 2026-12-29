'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Lightbulb, Play, RotateCcw, Star, Undo2 } from '@app-foundation/icons/lucide';
import { applyMove, formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import { VisualCube } from '@/components/VisualCube';
import { useT } from '@/hooks/useT';
import { Board, lookAt, MovePad, pieceView, usePieceMask, useRevealLanding } from './Board';
import { Diagram, sharedView } from './Diagram';
import { colorName, pieceName, place } from './explain';
import { complete, coordinate, cross, diagramFacelets, stickers, type Position, type Slot, type Stage } from './geometry';
import { afterTurn, compareClue, compareTurns, turningHint, wrongPick, type Opportunity, type Pick } from './opportunities';
import type { Plan } from './planner';

type Props = {
  pos: Position;
  plan: Plan;
  rounds: Opportunity[];
  fixed?: Slot[];
  close: () => void;
  practice: (moves: number[], goal?: Slot) => void;
};

export function Spot(props: Props) {
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [run, setRun] = useState(0);
  return <SpotRound key={run + '-' + answers.length} {...props} q={props.rounds[answers.length]}
    index={answers.length} total={props.rounds.length} stars={answers.filter(Boolean).length}
    next={ok => setAnswers([...answers, ok])} retry={() => { setRun(n => n + 1); setAnswers([]); }} />;
}

export function SpotRound({ pos, plan, fixed, q, index, total, stars, close, practice, next, retry }: Omit<Props, 'plan' | 'rounds'> & {
  plan?: Plan; q: Opportunity; index: number; total: number; stars: number;
  next: (ok: boolean) => void; retry: () => void;
}) {
  const t = useT();
  const { aim, guard, picks, at } = q;
  const player = useRef<AlgPlayerHandle>(null);
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(true);
  const [selected, select] = useState<Pick>();
  const [turn, setTurn] = useState<number>();
  const [comparison, setComparison] = useState<ReturnType<typeof compareTurns>>();
  const [warning, warn] = useState('');
  const [hint, setHint] = useState(false);
  const [fresh, setFresh] = useState(true);
  const [ended, setEnded] = useState(false);
  const [request, setRequest] = useState(0);
  const [step, setStep] = useState(0);
  const finish = useCallback(() => setEnded(true), []);
  const settled = ended && turn !== undefined;
  const start = plan?.states[at] ?? pos.start;
  const prefix = plan?.moves.slice(0, at) ?? [];
  const before = formatMoves(prefix);
  const after = useMemo(() => turn === undefined ? start : applyMove(start, turn), [start, turn]);
  const moving = turn !== undefined && !settled;
  const picked = selected?.moves.length ? selected : undefined;
  const right = picked?.moves.find(m => m.turn === turn);
  const won = !!right && settled;
  const last = index + 1 === total;
  const score = stars + Number(won && fresh);
  const sample = picks.find(p => p.moves.length)!;
  const name = (id: number) => pieceName(pos, id, t);
  const bottom = colorName(pos, 'D', t);
  const keep = useMemo(() => guard ? [guard.edge, guard.slot.corner] : [], [guard]);
  const scene = useMemo(() => guard ? pieceView(start, guard.slot.corner) : undefined, [guard, start]);
  const active = selected ?? (hint ? sample : undefined);
  const show = useMemo(() => {
    const ids = active ? [active] : picks;
    return [...new Set([...keep, ...(comparison ? cross : []), ...ids.flatMap(p => [p.piece, ...(right?.partner !== undefined ? [right.partner] : p.partners)])])];
  }, [active, keep, picks, right, comparison]);
  const mark = useMemo(() => (active ? [active.piece] : keep).flatMap(stickers), [active, keep]);
  const mask = usePieceMask(show, focused);
  const state = step ? after : start;
  useRevealLanding(player, state, settled ? picked?.piece : undefined, won);

  function pick(value?: Pick) {
    if (!ready || picked) return;
    warn(value ? '' : aim === 'edge' ? t(`找一条带${bottom}色的棱。`, `Find an edge with a ${bottom} sticker.`)
      : guard ? t(`找另一个带${bottom}色的角，留下原来的连接。`, `Find another corner with ${bottom}. Keep the first connection.`)
      : t(`找一个带${bottom}色的角。`, `Find a corner with a ${bottom} sticker.`));
    select(value);
    setHint(false);
    if (!value?.moves.length) setFresh(false);
    if (value) lookAt(player.current, start, value.piece);
  }
  function tryMove(m: number, alternative?: Pick) {
    if ((turn !== undefined && !alternative) || !picked) return;
    if (alternative) {
      player.current?.seekStep?.(0);
      setStep(0);
      select(alternative);
      lookAt(player.current, start, alternative.piece);
    } else if (!picked.moves.some(o => o.turn === m)) setFresh(false);
    else setComparison(compareTurns(start, q, picked, m));
    setHint(false);
    setEnded(false);
    setTurn(m);
    setRequest(n => n + 1);
  }
  function undo() {
    player.current?.seekStep?.(0);
    setStep(0);
    setTurn(undefined);
    setEnded(false);
    lookAt(player.current, start, picked!.piece);
  }
  function help() {
    setFresh(false);
    warn('');
    if (!picked) select(undefined);
    setHint(true);
    lookAt(player.current, start, (picked ?? sample).piece);
  }

  const title = won ? t('找到了！', 'You found it!') : settled ? t('差在哪里？', 'What happened?')
    : picked ? t(`${name(picked.piece)}，怎么转？`, `Which turn for the ${name(picked.piece)}?`)
    : aim === 'edge' ? t('哪条棱能一步到家？', 'One turn from home?')
    : aim === 'pair' ? t('哪个角能一步成对？', 'Pair up in one turn?')
    : t('哪个角能一步成柱？', 'Build a block in one?');
  const ask = aim === 'edge' ? t(`找一条带${bottom}色的棱，让它的两种颜色都对上中心。`,
    `Find a ${bottom} edge that can match both centres.`)
    : aim === 'pair' ? t(`找一个带${bottom}色的角，一转就能和对应的中层棱接成新的一对。`,
      `Choose a ${bottom} corner that can join its matching middle edge in one turn.`)
    : t(`找一个带${bottom}色的角，一转就能和一条十字棱相接，两面颜色都要对上。`,
      `Choose a ${bottom} corner that can join a cross edge in one turn, matching both colours.`);
  const protect = guard ? t('还要保住描边的那一组。', ' Keep the outlined pieces together.') : '';
  const target = picked?.partners.map(name).join(t('或', ' or '));
  const question = picked && target
    ? t(`让${target}留在原地。看角上多出的那种颜色，转它朝着的面。`,
      `Keep the ${target} still. Turn the face of the corner's extra sticker.`)
    : t('只转一面，让底色朝下，侧面对准中心。', 'Use one face to point the bottom sticker down and match the side centre.');
  const reason = picked && settled && turn !== undefined ? afterTurn(pos, q, picked, turn, start, after, t) : '';
  const piece = picked?.piece ?? sample.piece;
  const tracked = picked && coordinate(start, piece) === coordinate(after, piece)
    ? right?.partner ?? picked.partners.find(e => coordinate(start, e) !== coordinate(after, e)) ?? piece : piece;
  const shared = settled ? sharedView(start, after, [tracked, ...show]) : undefined;

  return <Board pos={pos} ready={ready} player={player} focused={focused} state={state} pieces={show}
    onFocus={() => setFocused(v => !v)} cue={picked ? 'turn' : 'find'}
    cube={<AlgPlayer ref={player} engine="sim" puzzle="3x3" set="" fillPane controlMode="none" hideResetView interactionMode="view"
      setup={[pos.setup, before].filter(Boolean).join(' ')} orientation={pos.orientation}
      alg={turn === undefined ? '' : MOVE_NAMES[turn]} highlightedStickers={mark} stickeringAtStep={mask} sceneRot={scene}
      moveDurationMs={660} waitForTurnBeforeAdvance onReady={() => setReady(true)}
      onStepChange={setStep} playRequest={request} onPlaybackEnd={finish}
      onCubeletTap={!picked ? tap => pick(picks.find(p => stickers(p.piece).includes(tap.stickerId ?? ''))) : undefined} />}
    footer={<span>{before ? t(`本关从打乱做 ${before}`, `Start with ${before} after scrambling`) : t('从打乱开始', 'From the scramble')}</span>}>
    <div className="xc-instruction-top">
      <span>{plan ? t('练眼力', 'Spot it') : t('找一转', 'One turn')} {index + 1} / {total}</span>
      {score > 0 && <span className="xc-star"><Star size={16} fill="currentColor" />{t(`一次成功 ${score}`, `First try ${score}`)}</span>}
      <button data-xc-control type="button" className="xc-quiet xc-trial" onClick={close}><ArrowLeft size={16} />{plan ? t('回到原题', 'Back') : t('回到课堂', 'Lessons')}</button>
    </div>
    <div className="xc-body xc-investigation xc-spot" aria-live="polite">
      {last && won && <Image className="xc-pet" unoptimized src="/deskpet/rootbeast-3d/catch-star.webp?v=1" width={70} height={70} alt="" />}
      <h2>{title}</h2>
      <p>{settled ? reason : picked ? question + (guard ? t('原来那一组也要保持相连。', ' Keep the first connection.') : '') : ask + protect}</p>
      {!picked && <>
        <div className="xc-scout-options" data-size={picks.length}>
          {picks.map(p => <button data-xc-control className="xc-quiet" type="button" key={p.piece} disabled={!ready} onClick={() => pick(p)}
            aria-pressed={p === selected} aria-label={name(p.piece)}>
            <Diagram pos={pos} state={start} pieces={[p.piece, ...p.partners]} focus={p.piece} size={74} />
            {name(p.piece)}
          </button>)}
        </div>
        {!hint && !selected && !warning && <p className="xc-small">{t('点魔方或小图来选。找到一种就算对。', 'Tap the cube or a diagram. Any working choice counts.')}</p>}
        {(selected || warning) && <p className="xc-notice">{selected ? wrongPick(pos, start, selected, t) : warning}</p>}
      </>}
      {hint && <p className="xc-tip"><Lightbulb size={16} />{picked ? turningHint(pos, start, picked, t)
        : t(`看看${place(start, piece, t)}的${name(piece)}，它有机会。`, `Look at the ${name(piece)} at the ${place(start, piece, t)}.`)}</p>}
      {won && comparison && <>
        <div className="xc-moments" role="group" aria-label={t('比较两种都正确的转法', 'Compare two valid turns')}>
          {comparison.map(o => <button data-xc-control type="button" className="xc-quiet" key={o.turn} aria-pressed={turn === o.turn}
            onClick={() => { if (turn !== o.turn) tryMove(o.turn, o.pick); }}>
            <VisualCube local view="plan" faceletAlg="x2" size={62} faceletColors={diagramFacelets(pos, o.state, cross)} alt="" />
            <span><b>{MOVE_NAMES[o.turn]}</b>{t(`十字 ${o.home}/4`, `Cross ${o.home}/4`)}</span>
          </button>)}
        </div>
        <p className="xc-small">{compareClue(plan, q, after, fixed, t)}</p>
      </>}
      {settled && !comparison && <div className="xc-contrast">
        {[start, after].map((s, i) => <div key={i}>
          <Diagram pos={pos} state={s} pieces={show} focus={tracked} view={shared} size={74} />
          <span><b>{i ? MOVE_NAMES[turn!] : name(tracked)}</b>{place(s, tracked, t)}</span>
        </div>)}
      </div>}
    </div>
    {picked && turn === undefined && <MovePad ready={ready} turn={m => tryMove(MOVE_NAMES.indexOf(m))} />}
    <div className="xc-actions">
      {moving ? <code>{MOVE_NAMES[turn]}</code> : won ? <>
        <button data-xc-control type="button" className="xc-primary" onClick={last ? close : () => next(fresh)}>
          {last ? t('完成练习', 'Finish') : t('下一关', 'Next')}<ArrowRight size={17} />
        </button>
        {!complete(after, (plan?.targets.length ?? 1) as Stage, !plan && picked?.slot ? [picked.slot] : fixed) && <button data-xc-control type="button" className="xc-quiet"
          onClick={() => practice([...prefix, turn!], plan ? undefined : picked?.slot)}>{plan ? t('接着拧', 'Take over') : t('从这里跟练', 'Learn from here')}</button>}
        {last && <button data-xc-control type="button" className="xc-quiet" onClick={retry}><RotateCcw size={16} />{t('再来一轮', 'Play again')}</button>}
      </> : settled ? <button data-xc-control type="button" className="xc-primary" onClick={undo}><Undo2 size={17} />{t('退回去再试', 'Undo and retry')}</button>
        : <>
          {!hint && <button data-xc-control className="xc-quiet" type="button" onClick={help} disabled={!ready}><Lightbulb size={16} />{t('给个提示', 'Hint')}</button>}
          {hint && <button data-xc-control className="xc-quiet" type="button" onClick={() => picked ? tryMove(picked.moves[0].turn) : pick(sample)}>
            <Play size={16} />{picked ? t('看示范', 'Show the move') : t('就选这块', 'Choose it')}</button>}
          {picked && <button data-xc-control type="button" className="xc-quiet" onClick={() => { select(undefined); setHint(false); }}>
            <Undo2 size={16} />{t('换一块', 'Change piece')}</button>}
        </>}
    </div>
  </Board>;
}
