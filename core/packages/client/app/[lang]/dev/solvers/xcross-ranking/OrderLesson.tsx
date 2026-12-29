'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Play, RotateCcw, Star } from '@app-foundation/icons/lucide';
import { formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { useT } from '@/hooks/useT';
import { Board, lookAt, pieceView, usePieceMask, useRevealLanding } from './Board';
import { Diagram, sharedView } from './Diagram';
import { landingLabel, pieceColors, pieceName, place, side } from './explain';
import { atHome, cross, stickers, trace, type Position } from './geometry';
import { sameCross, type OrderPuzzle } from './order';
import type { IntactPair } from './challenge';
import type { Plan } from './planner';

interface Quiz {
  index: number; total: number; score: number; next: (fresh: boolean) => void;
}

/** Play the tempting turn too. Compare actual end states so an early
 * D is never called harmful just because the lesson did it later. */
type Props = { pos: Position; close: () => void } & (
  { plan: Plan; puzzle: OrderPuzzle; tabs?: ReactNode; quiz?: never }
  | { plan?: never; puzzle: OrderPuzzle | IntactPair; quiz: Quiz; tabs?: never }
);

export function OrderLesson({ pos, plan, puzzle: q, close, tabs, quiz }: Props) {
  const t = useT();
  const player = useRef<AlgPlayerHandle>(null);
  const [ready, setReady] = useState(false);
  const [focused, setFocus] = useState(true);
  const [choice, choose] = useState<boolean>();
  const [first, setFirst] = useState<boolean>();
  const [playing, setPlaying] = useState(false);
  const [request, setRequest] = useState(0);
  const [step, setStep] = useState(0);
  const { slot, before, after, miss } = q;
  const intact = !('kept' in q);
  const kept = 'kept' in q ? q.kept : slot.corner;
  const added = 'added' in q ? q.added : slot.edge;
  const borrow = q.kind === 'borrow' || q.kind === 'direct', edge = added === slot.edge;
  const keptName = pieceName(pos, kept, t), addedName = pieceName(pos, added, t);
  const turn = MOVE_NAMES[q.bottom];
  const attempted = choice !== undefined && !playing;
  const score = (quiz?.score ?? 0) + Number(attempted && first);
  const sequence = choice === false ? q.plain : q.right;
  const frames = useMemo(() => trace(before, sequence), [before, sequence]);
  const live = frames[Math.min(step, frames.length - 1)];
  const setup = plan ? [pos.setup, formatMoves(plan.moves.slice(0, q.from))].filter(Boolean).join(' ') : pos.setup;
  const ids = useMemo(() => [...cross, slot.edge, slot.corner], [slot]);
  const lost = atHome(miss, kept) ? added : kept;
  const compare = [lost, lost === kept ? added : kept];
  const view = sharedView(miss, after, compare);
  const highlight = useMemo(() => [kept, added].flatMap(stickers), [kept, added]);
  const mask = usePieceMask(ids, focused);
  const angle = useMemo(() => pieceView(before, !plan || edge ? slot.corner : slot.edge), [before, slot, edge, plan]);
  useRevealLanding(player, live, attempted ? choice ? slot.corner : lost : undefined, true);
  function test(right: boolean) {
    if (!ready || playing) return;
    player.current?.seekStep?.(0);
    setStep(0);
    choose(right);
    setFirst(was => was ?? right);
    setPlaying(true);
    setRequest(n => n + 1);
  }
  const ask = quiz
    ? borrow
      ? t(`目标是${side(slot.name, t)}槽。两块已经连着，还是有一块在等？借位就是先转 ${turn}，插好后再转回。`,
        `Look at the ${side(slot.name, t)} slot. Are the two pieces paired, or is one waiting? To borrow, turn ${turn}, insert, then undo ${turn}.`)
      : t(`转 ${turn} 能对齐十字。要把两块送进${side(slot.name, t)}槽，哪一块会跟着底层走？`,
        `${turn} lines up the cross. To fill the ${side(slot.name, t)} slot, check which piece will travel with the bottom layer.`)
    : borrow
    ? t(`${side(slot.name, t)}槽里的${keptName}已经对了。怎样补上${addedName}，还能保住它？`,
      `The ${keptName} is home at the ${side(slot.name, t)}. How would you add the ${addedName} without losing it?`)
    : t(`现在转 ${turn}，就有 ${q.aligned} 条十字棱对准中心。还要让${addedName}和${keptName}在${side(slot.name, t)}槽碰头。先做哪件事？`,
      `${turn} would line up ${q.aligned} cross edges now. The ${addedName} and ${keptName} still need to meet at the ${side(slot.name, t)}. What goes first?`);
  const success = intact
    ? borrow ? t('两块在顶层已经配好，直接一起入槽。现在挪底层，转回来反而会把角带走。', 'The pair is together on top. Insert both at once. Restoring a borrowed bottom turn would pull the corner away.')
      : t(`它们在顶层已经连着。${turn} 只动底层，先对齐十字，再把整对送进槽里。`,
        `They are paired on top. ${turn} leaves both there. Align the cross first, then insert the pair.`)
    : borrow
    ? edge ? t(`先把${keptName}挪开，原位就能插棱了。底层转回来，角正好接住棱。`,
        `Slide the ${keptName} away to make room for the edge. Bring the bottom back and the corner joins the edge.`)
      : t(`${keptName}一直没动。借旁边的槽把角送到底，再转回底层，角就回到棱下方。`,
        `The ${keptName} stayed put. Insert the corner through the neighbouring slot, then bring it home underneath the edge.`)
    : edge ? t(`让${keptName}在${place(before, kept, t)}等着，先把棱放进槽里。最后的 ${turn} 既对齐十字棱，也把角送到棱下方。`,
        `Leave the ${keptName} at the ${place(before, kept, t)} while the edge goes home. ${turn} lines up cross edges and brings the corner underneath.`)
      : t(`先把角放到底层，让它和十字棱都只差 ${turn}。一起转过来，角就接上了${keptName}。`,
        `Bring the corner down so it needs the same ${turn} as the cross edges. Turn them together and it meets the ${keptName}.`);
  const lostName = pieceName(pos, lost, t);
  const actual = landingLabel(pos, miss, after, lost, t);
  const goal = landingLabel(pos, after, miss, lost, t);
  const failure = (sameCross(q) ? t('两条路的十字棱落点一样。', 'Both paths give the same cross. ') : '')
    + (place(miss, lost, t) === place(after, lost, t)
      ? t(`${lostName}位置对了，${actual}，还要让${goal}。`, `The ${lostName} reached its slot with ${actual}. Aim for ${goal}. `)
      : t(`${lostName}去了${actual}，它的家在${goal}。`, `The ${lostName} landed at the ${actual}. Its home is the ${goal}. `))
    + (intact ? borrow
      ? t('顶层有现成的一对，试试直接插。', 'There is a pair ready on top. Try a direct insert.')
      : t('两块都在顶层。先动底层，看看它们会不会分开。', 'They are both on top. See what happens if you align the bottom first.')
      : borrow ? edge ? t('试试先移开角，给棱让路。', 'Move the corner clear to make room for the edge.')
      : t('先把棱下方的角位转过去，插好角再接回来。', 'Move the gap under the edge across first. Insert the corner and bring it back.')
      : t(`把 ${turn} 留到这段的最后，再试一次。`, `Try saving ${turn} for the end of this sequence.`));
  const headline = !attempted ? borrow ? t('要不要借个位？', 'Borrow a slot?') : t('现在就对齐吗？', 'Line up the cross now?')
    : choice ? t('角和棱都到家了', 'Both pieces are home') : t('哪里没接上？', 'What missed?');
  const normalLabel = borrow ? t('直接插入', 'Insert directly') : quiz ? t('先对齐十字', 'Align first') : t(`先转 ${turn}`, `${turn} first`);
  const otherLabel = borrow ? t('借位再插', 'Borrow first') : quiz ? t('先插入', 'Insert first')
    : edge ? t('先放棱', 'Edge first') : t('先放角', 'Corner first');
  // Index by outcome so the diagram and button always describe the same route.
  const labels = intact ? [otherLabel, normalLabel] : [normalLabel, otherLabel];
  const firstRight = quiz ? intact : (q.bottom + q.from + slot.edge) % 2 === 0;
  return <Board pos={pos} ready={ready} state={live} player={player} pieces={ids} focused={focused} onFocus={() => setFocus(v => !v)}
    cube={<AlgPlayer ref={player} puzzle="3x3" set="" engine="sim" setup={setup} alg={formatMoves(sequence)}
      orientation={pos.orientation} fillPane controlMode="none" hideResetView interactionMode="view" sceneRot={angle}
      highlightedStickers={highlight} stickeringAtStep={mask} moveDurationMs={540} waitForTurnBeforeAdvance
      playRequest={request} onReady={() => setReady(true)} onStepChange={setStep} onPlaybackEnd={() => setPlaying(false)} />}
    footer={choice === undefined ? <span>{t('先猜，再试两种走法', 'Predict, then try both paths')}</span>
      : <div className="xc-playing">{sequence.map((m, i) =>
        <span key={i} aria-current={i + 1 === step ? 'step' : undefined}>{MOVE_NAMES[m]}</span>)}</div>}>
    <div className="xc-instruction-top">{quiz ? <>
      <span>{t('选顺序', 'Order')} {quiz.index + 1} / {quiz.total}</span>
      {score > 0 && <span className="xc-star"><Star size={16} fill="currentColor" />{t(`一次成功 ${score}`, `First try ${score}`)}</span>}
      <button type="button" className="xc-quiet xc-trial" onClick={close}><ArrowLeft size={16} />{t('回到课堂', 'Lessons')}</button>
    </> : tabs ?? <span>{borrow ? t('钥匙孔', 'Keyhole') : t('试试换个顺序', 'Try a different order')}</span>}</div>
    <div className="xc-body xc-order" aria-live="polite">
      {quiz && !attempted && <div className="xc-link-pieces">
        {[slot.corner, slot.edge].map(id => <button type="button" key={id} className="xc-quiet" disabled={!ready || playing}
          onClick={() => lookAt(player.current, before, id)}>
          <CubeColorChip colors={pieceColors(pos, id)} title="" />{pieceName(pos, id, t)}
        </button>)}
      </div>}
      <h2>{headline}</h2>
      <p>{attempted ? choice ? success : failure : ask}</p>
      {attempted && <div className="xc-contrast">
        {[miss, after].map((s, i) => <div key={i}>
          <Diagram pos={pos} state={s} pieces={compare} focus={lost} view={view} size={84} />
          <span><b>{labels[i]}</b>{landingLabel(pos, s, i ? miss : after, lost, t)}</span>
        </div>)}
      </div>}
    </div>
    <div className="xc-order-buttons">
      {[firstRight, !firstRight].map(answer => <button key={String(answer)} type="button" className="xc-move"
        aria-pressed={choice === answer} disabled={!ready || playing} onClick={() => test(answer)}
        aria-label={labels[Number(answer)]} aria-description={formatMoves(answer ? q.right : q.plain)}>
        <span>{choice === answer ? <RotateCcw size={15} /> : <Play size={15} />}{labels[Number(answer)]}</span>
        <code>{(answer ? q.right : q.plain).map((m, i) =>
          <span key={i} data-bottom={MOVE_NAMES[m][0] === 'D' || undefined}>{i ? ' ' : ''}{MOVE_NAMES[m]}</span>)}</code>
      </button>)}
    </div>
    <div className="xc-actions">
      {quiz ? attempted && choice && <button type="button" className="xc-primary" onClick={() => quiz.next(!!first)}>
        {quiz.index + 1 === quiz.total ? t('看看结果', 'See results') : t('下一关', 'Next')}<ArrowRight size={17} />
      </button> : <button type="button" className={attempted && choice ? 'xc-primary' : 'xc-quiet'} disabled={playing} onClick={close}>
        {tabs ? t('回到题目', 'Back to lesson') : t('自己来一次', 'Try it yourself')}<ArrowRight size={17} />
      </button>}
    </div>
  </Board>;
}
