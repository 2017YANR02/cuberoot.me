'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Check, Lightbulb, RotateCcw, Star, Undo2 } from '@app-foundation/icons/lucide';
import { formatMoves, INV_MOVE, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import { useT } from '@/hooks/useT';
import { side } from './explain';
import { Board, MovePad } from './Board';
import { complete, crossHome, slotProgress, trace } from './geometry';
import { fold, remainingScramble } from './insertions';
import type { Lesson } from './planner';

export function Practice({ lesson, resume, startFromHere, solved, next, compare, prefix, inCourse, vary }: {
  lesson: Lesson;
  resume: () => void;
  startFromHere: (scramble: string) => void;
  solved: (moves: number[], independent: boolean) => void;
  inCourse: boolean;
  vary?: () => void;
  next: () => void;
  compare: () => void;
  prefix: number[];
}) {
  const t = useT();
  const { pos, stage } = lesson;
  const player = useRef<AlgPlayerHandle>(null);
  const [moves, setMoves] = useState(prefix);
  const [reset, setReset] = useState(0);
  const [ready, setReady] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const undo = useRef(false);
  const log = useRef(prefix);
  const locked = useRef(false);
  const now = useMemo(() => trace(pos.start, moves).at(-1)!, [moves, pos]);
  const done = complete(now, stage, lesson.fixed);
  const count = crossHome(now).length;
  const filled = slotProgress(now, stage, lesson.fixed);
  const independent = !prefix.length || !!reset;
  const fixed = lesson.fixed?.map(s => side(s.name, t)).join(t('、', ', '));
  const compact = useMemo(() => fold(moves), [moves]);
  const setup = useMemo(() => remainingScramble(pos, compact), [pos, compact]);
  const tooLong = setup.split(' ').length > 60;

  function handleMove(move: string) {
    const m = MOVE_NAMES.indexOf(move.replace("2'", '2'));
    if (m < 0 || locked.current) return;
    const updated = undo.current ? log.current.slice(0, -1) : [...log.current, m];
    undo.current = false;
    log.current = updated;
    setBlocked(false);
    setMoves(updated);
    if (complete(trace(pos.start, updated).at(-1)!, stage, lesson.fixed)) {
      locked.current = true;
      solved(fold(updated), independent);
    }
  }
  function restart() {
    log.current = [];
    locked.current = false;
    undo.current = false;
    setMoves([]);
    setReady(false);
    setReset(n => n + 1);
    setBlocked(false);
  }
  function undoTurn() {
    if (!moves.length || done) return;
    undo.current = true;
    if (!player.current?.applyUserMove?.(MOVE_NAMES[INV_MOVE[moves.at(-1)!]])) undo.current = false;
  }
  return <Board pos={pos} player={player} state={now}
    cube={<AlgPlayer key={reset} ref={player} puzzle="3x3" set="" setup={reset || !prefix.length ? pos.setup : pos.setup + ' ' + formatMoves(prefix)} orientation={pos.orientation}
      alg="" engine="sim" fillPane controlMode="none" hideResetView interactionMode="turn"
      onReady={() => setReady(true)} onUserMove={handleMove}
      allowUserLayerTurn={move => /^[URFDLB]2?'?$/.test(move)}
      onBlockedUserLayerTurn={() => setBlocked(true)} lockUserTurns={() => locked.current} />}
    footer={<div className="xc-progress" aria-live="polite">
      <span data-ok={count === 4}>{count === 4 && <Check size={16} />}{t('十字', 'Cross')} {count}/4</span>
      {stage > 0 && <span data-ok={filled >= stage}>{filled >= stage && <Check size={16} />}{t('整槽', 'Slots')} {filled}/{stage}</span>}
    </div>}>
    <div className="xc-instruction-top">
      {done && inCourse && independent
        ? <span className="xc-star"><Star size={18} fill="currentColor" />{t('独立完成', 'Solved on your own')}</span>
        : <span>{!independent ? t(`接着前 ${prefix.length} 步`, `After ${prefix.length} moves`) : t('自主练习', 'Free solve')}</span>}
      <button type="button" className="xc-quiet xc-trial" onClick={resume}>{t('回到引导', 'Back to lesson')}<ArrowRight size={15} /></button>
    </div>
    <div className="xc-body">
      {done && <Image unoptimized src="/deskpet/rootbeast-3d/catch-star.webp?v=1" alt="" width={82} height={82} className="xc-pet" />}
      <h2>{done ? t(`${compact.length} 步完成！`, `Solved in ${compact.length} moves!`) : t('轮到你了', 'Your turn')}</h2>
      <p>{done && !independent ? t('你自己走完了后半段。点「重来」，试着从头做一次。', 'You finished the rest yourself. Reset and try the whole route.')
        : done ? t('这是你自己找到的解法。可以和课堂里的路线对照，看看从哪一步开始不同。', 'You found your own solution. Compare it with the lesson and spot where the routes diverge.')
        : t('拖动贴纸拧魔方，拖空白转视角。也可以点下面的记号。', 'Drag a sticker to turn a layer, or drag empty space to orbit. The buttons work too.')}</p>
      {stage > 0 && !done && <p className="xc-small">{fixed ? t(`完成十字和${fixed}槽。`, `Solve the cross and fill ${fixed}.`)
        : stage === 1 ? t('十字加任意一槽都算完成。', 'Solve the cross and any one slot.') : t('十字加任意两个完整槽都算完成。', 'Solve the cross and any two complete slots.')}</p>}
      {blocked && <p role="status" className="xc-notice">{t('这道题只转外层。', 'Use outer turns for this exercise.')}</p>}
    </div>
    {!done && <MovePad ready={ready} turn={m => player.current?.applyUserMove?.(m)} />}
    <div className="xc-log" aria-label={t('我的转动', 'My moves')}>
      {compact.length > 0 && <code>{!done && compact.length > 17 ? '… ' : ''}{formatMoves(done ? compact : compact.slice(-17))}</code>}
    </div>
    {tooLong && !done && <p className="xc-notice">{t('当前打乱超过 60 步，请撤销几步或重来。', 'The current scramble exceeds 60 turns. Undo a few turns or restart.')}</p>}
    <div className="xc-actions">
      {done ? <>
        <button type="button" className="xc-primary" onClick={compare}>{t('比较我的解法', 'Compare my solution')}<ArrowRight size={16} /></button>
        <button type="button" className="xc-quiet" onClick={next}>{t('下一题', 'Next')}</button>
        {vary && <button type="button" className="xc-quiet" onClick={vary}>{t('换个方向练', 'Try a variation')}</button>}
      </>
        : <>
          <button type="button" className="xc-quiet" onClick={undoTurn} disabled={!moves.length}><Undo2 size={16} />{t('撤销', 'Undo')}</button>
          <button type="button" className="xc-quiet" disabled={!moves.length || tooLong || !setup} onClick={() => startFromHere(setup)}><Lightbulb size={16} />{t('从这里教我', 'Help from here')}</button>
        </>}
      <button type="button" className="xc-quiet" onClick={restart} disabled={!moves.length}><RotateCcw size={16} />{t('重来', 'Reset')}</button>
    </div>
  </Board>;
}
