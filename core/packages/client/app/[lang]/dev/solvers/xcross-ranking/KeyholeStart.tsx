'use client';

import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Play, RotateCcw } from '@app-foundation/icons/lucide';
import { formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { useT } from '@/hooks/useT';
import { Board, lookAt, pieceView, usePieceMask, useRevealLanding } from './Board';
import { pieceColors, pieceName, side } from './explain';
import { stickers } from './geometry';
import { OpeningPicker } from './Opening';
import type { OrderPuzzle } from './order';
import type { Lesson } from './planner';

/** Recreate the actual lead-in, so a keyhole is something a learner
 * can spot on a new scramble. They must identify the piece to save
 * before comparing the two insertions. */
export function KeyholeStart({ lesson, puzzle, change, practise, start, full }: {
  lesson: Lesson; puzzle: OrderPuzzle; change?: (index: number) => void;
  practise: (prefix: number[]) => void; start: () => void; full: () => void;
}) {
  const t = useT();
  const { pos, guide, min } = lesson;
  const { slot, from, kept, added } = puzzle;
  const player = useRef<AlgPlayerHandle>(null);
  const [ready, setReady] = useState(false);
  const [focused, focus] = useState(true);
  const [request, setRequest] = useState(0);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [chosen, choose] = useState<number>();
  const prefix = useMemo(() => guide.moves.slice(0, from), [from, guide]);
  const pieces = useMemo(() => [slot.corner, slot.edge], [slot]);
  const mask = usePieceMask(pieces, focused);
  const current = guide.states[frame];
  const shown = frame === from && !playing;
  const found = shown && chosen === kept;
  const name = (piece: number) => pieceName(pos, piece, t);
  const where = side(slot.name, t);
  const view = useMemo(() => pieceView(pos.start, slot.corner), [pos, slot]);
  const total = guide.moves.length;
  const highlight = useMemo(() => chosen === undefined ? pieces.flatMap(stickers) : stickers(chosen), [chosen, pieces]);
  useRevealLanding(player, current, ready && shown ? chosen ?? kept : undefined, true);
  function pick(id: number) {
    if (shown) choose(id);
    lookAt(player.current, current, id);
  }
  function replay() {
    choose(undefined);
    player.current?.seekStep?.(0);
    setFrame(0);
    setPlaying(true);
    setRequest(n => n + 1);
  }
  const heading = found ? t('把它留住', 'Keep that piece')
    : shown ? t('哪一块已经到家？', 'Which piece is home?') : t('留意半个槽', 'Watch for a half-filled slot');
  return <Board pos={pos} ready={ready} player={player} focused={focused} onFocus={() => focus(v => !v)}
    pieces={pieces} state={current}
    cube={<AlgPlayer ref={player} engine="sim" puzzle="3x3" set="" fillPane controlMode="none" hideResetView
      interactionMode="view" setup={pos.setup} orientation={pos.orientation} alg={formatMoves(prefix)}
      highlightedStickers={highlight} stickeringAtStep={mask} sceneRot={view}
      onCubeletTap={s => {
        if (playing) return;
        const piece = pieces.find(id => stickers(id).includes(s.stickerId ?? ''));
        if (piece !== undefined) pick(piece);
      }}
      moveDurationMs={570} waitForTurnBeforeAdvance playRequest={request} onStepChange={setFrame}
      onReady={() => setReady(true)} onPlaybackEnd={() => setPlaying(false)} />}
    footer={!!prefix.length && <div className="xc-playing">{prefix.map((m, i) =>
      <span key={i} aria-current={i + 1 === frame ? 'step' : undefined}>{MOVE_NAMES[m]}</span>)}</div>}>
    <div className="xc-instruction-top">
      <OpeningPicker lesson={lesson} change={change} />
      <button type="button" className="xc-quiet xc-trial" disabled={playing} onClick={() => practise(shown ? prefix : [])}>
        {shown && from ? t('接着拧', 'Take over') : t('自己拧', 'Free solve')}<ArrowRight size={15} />
      </button>
    </div>
    <div className="xc-body" aria-live="polite">
      <h2>{heading}</h2>
      <p>{found ? t(`${name(kept)}已经对上中心。接下来要补${name(added)}。能不能借个空位，插好再还回来？`,
        `The ${name(kept)} matches its centres. How can you borrow a space for the ${name(added)} and put everything back?`)
        : !shown ? t(`做十字时，顺便看${where}槽的角和棱。前 ${from} 步走完，哪一块会对上所有中心？`,
          `Track the ${where} corner and edge as you work on the cross. Which will match all its centres after ${from} ${from === 1 ? 'move' : 'moves'}?`)
        : chosen !== undefined ? t(`看${name(chosen)}的每一面。还有颜色没对上中心，再检查另一块。`,
          `Check each sticker on the ${name(chosen)}. Some colours do not match their centres. Inspect the other piece.`)
        : t(`点一下${where}槽里每种颜色都对上中心的那一块。`,
          `Tap the piece in the ${where} slot whose colours all match their centres.`)}</p>
      <div className="xc-link-pieces">
        {pieces.map(id => <button type="button" key={id} className="xc-quiet" disabled={!ready || playing} aria-pressed={chosen === id}
          onClick={() => pick(id)}><CubeColorChip colors={pieceColors(pos, id)} title="" />{name(id)}</button>)}
      </div>
      <p className="xc-small">{t(`练钥匙孔全程 ${total} 步，最短解 ${min} 步。`,
        `Keyhole practice takes ${total} moves. The minimum is ${min}.`)}</p>
    </div>
    <div className="xc-actions">
      {found ? <button type="button" className="xc-primary" onClick={start}>{t('比较两种插法', 'Compare insertions')}<ArrowRight size={17} /></button>
        : !shown && <button type="button" className="xc-primary" disabled={!ready || playing} onClick={replay}>
          <Play size={16} />{t(`看前 ${from} 步`, from === 1 ? 'Watch the first move' : `Watch the first ${from} moves`)}
        </button>}
      {shown && from > 0 && <button type="button" className="xc-quiet" onClick={replay}><RotateCcw size={16} />{t('再看一遍', 'Replay')}</button>}
      <button type="button" className="xc-quiet" disabled={playing} onClick={full}>{t('从头跟练', 'Start from the scramble')}</button>
    </div>
  </Board>;
}
