'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { ArrowRight, Play, Undo2 } from '@app-foundation/icons/lucide';
import { formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import { useT } from '@/hooks/useT';
import { Board, lookAt, pieceView, useMask, useRevealLanding } from './Board';
import { Diagram } from './Diagram';
import { direction, outcome, pieceName, place } from './explain';
import { joined, location, stickers, type Position } from './geometry';
import type { Plan } from './planner';
import type { HalfTurns } from './bridge';

/** The student sees their ordinary cross first. A half turn is not yet an
 * instruction: select a face, then test the two ways of reaching halfway. */
export function HalfTurn({ pos, guide, base, question, next, back }: {
  pos: Position; guide: Plan; base: Plan; question: HalfTurns; next: (at?: number) => void; back: () => void;
}) {
  const t = useT();
  const { halves, start, ids, extra } = question;
  const [at, setAt] = useState<number>();
  const [turn, setTurn] = useState<number>();
  const [step, setStep] = useState(0);
  const [ended, setEnded] = useState(false);
  const [request, setRequest] = useState(0);
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(true);
  const finish = useCallback(() => setEnded(true), []);
  const player = useRef<AlgPlayerHandle>(null);
  const half = halves.find(h => h.at === at);
  const selected = half?.turns.find(o => o.move === turn);
  const aside = !!selected && ended;
  const lifted = aside && selected.lifted;
  const busy = !!selected && !ended;
  const before = half?.before ?? base.states[start];
  const prefix = formatMoves(base.moves.slice(0, at ?? start));
  const state = step && selected ? selected.after : before;
  const played = step && selected ? [prefix, MOVE_NAMES[selected.move]].filter(Boolean).join(' ') : prefix;
  const scene = useMemo(() => pieceView(base.states[start], extra.corner), [base, start, extra]);
  const mark = useMemo(() => ids.flatMap(stickers), [ids]);
  const mask = useMask(guide, focused);
  const side = half ? MOVE_NAMES[half.move][0] : '';
  const face = side ? direction(side, t) : '';
  const layer = side === 'U' ? t('顶层', 'top layer') : side === 'D' ? t('底层', 'bottom layer') : t(`${face}面`, `${face} face`);
  const name = pieceName(pos, extra.edge, t);
  const corner = pieceName(pos, extra.corner, t);
  useRevealLanding(player, state, aside ? extra.corner : undefined, true);
  function test(index: number, quarter?: number) {
    player.current?.seekStep?.(0);
    setAt(index);
    setTurn(quarter);
    setStep(0);
    setEnded(false);
    lookAt(player.current, base.states[index], extra.corner);
    if (quarter !== undefined) setRequest(n => n + 1);
  }
  const heading = !half ? t('拆哪个半圈？', 'Which half turn?')
    : !selected ? t('先往哪边转？', 'Which way first?')
    : busy ? t('只转一半', 'Pause halfway')
    : lifted ? t('就在这里停一下', 'Pause right here')
    : half.still ? t('这对没跟着走', 'The pair stayed still')
    : t('再试另一个方向', 'Try the other direction');
  const prompt = !half
    ? t(`${name}和${corner}已经连好。要借顶层送走它们，先得让两块一起上去。点原解里的半圈试试。`,
      `The ${name} and ${corner} are paired. To carry them across the top, lift them together first. Try one of the half turns below.`)
    : !aside ? t(`${name}在${place(before, extra.edge, t)}。先把${layer}转四分之一圈，看看能不能把整对抬上去。`,
      `The ${name} is at the ${place(before, extra.edge, t)}. Turn the ${layer} just a quarter turn. Can you lift the pair?`)
    : lifted ? t(`${MOVE_NAMES[selected.move]} 把两块一起送到了顶层。现在可以插入一次顶层转动，再补完半圈。`,
      `${MOVE_NAMES[selected.move]} lifted both pieces to the top. Now you can make a top turn before finishing the half turn.`)
    : half.still ? t(`角在${place(before, extra.corner, t)}，棱在${place(before, extra.edge, t)}。转${layer}碰不到它们，换个半圈试试。`,
      `The corner is at the ${place(before, extra.corner, t)} and the edge at the ${place(before, extra.edge, t)}. Turning the ${layer} moves neither piece. Try another half turn.`)
    : !joined(state, extra) ? t('这一转把角和棱分开了。找能带走整对的面。', 'This split the pair. Find a face that carries both pieces.')
    : t(`${corner}去了${place(state, extra.corner, t)}。两块还连着，但顶层带不走它们。`,
      `The ${corner} went to the ${place(state, extra.corner, t)}. The pair is together, but the top cannot carry it.`);
  return <Board pos={pos} state={state} player={player} plan={guide} focused={focused} onFocus={() => setFocused(v => !v)}
    cube={<AlgPlayer ref={player} engine="sim" puzzle="3x3" set="" fillPane hideResetView controlMode="none" interactionMode="view"
      setup={[pos.setup, prefix].filter(Boolean).join(' ')} orientation={pos.orientation} sceneRot={scene}
      alg={selected ? MOVE_NAMES[selected.move] : ''} highlightedStickers={mark} stickeringAtStep={mask}
      moveDurationMs={670} waitForTurnBeforeAdvance onReady={() => setReady(true)}
      onStepChange={setStep} playRequest={request} onPlaybackEnd={finish} />}
    footer={<span>{played ? t(`已走完 ${played}`, `After ${played}`) : t('从打乱开始', 'From the scramble')}</span>}>
    <div className="xc-instruction-top">{outcome(base, t)}<ArrowRight size={16} />{outcome(guide, t)}
      <button type="button" className="xc-quiet xc-trial xc-think" onClick={back}><Undo2 size={16} />{t('倒推落点', 'Work back')}</button>
    </div>
    <div className="xc-body xc-bridge">
      <h2>{heading}</h2>
      <div className="xc-track xc-halves" role="group" aria-label={t('试试原解中的半圈', 'Explore the half turns')}>
        {base.moves.map((m, i) => {
          const choice = halves.find(h => h.at === i);
          return choice ? <button key={i} type="button" className="xc-move"
            aria-label={t(`第 ${i + 1} 步 ${MOVE_NAMES[m]}`, `Move ${i + 1} ${MOVE_NAMES[m]}`)} aria-pressed={i === at}
            disabled={busy || !ready} onClick={() => test(i, choice.still ? choice.turns[0].move : undefined)}>
            {MOVE_NAMES[m]}</button> : <code key={i}>{MOVE_NAMES[m]}</code>;
        })}
      </div>
      <p aria-live="polite">{prompt}</p>
      {half && !half.still && <div className="xc-moments xc-quarters">
        {half.turns.map(o => <button key={o.move} type="button" className="xc-quiet" disabled={busy}
          aria-label={t(`试 ${MOVE_NAMES[o.move]}`, `Try ${MOVE_NAMES[o.move]}`)}
          aria-pressed={selected === o} onClick={() => test(half.at, o.move)}>
          {aside ? <Diagram pos={pos} state={o.after} pieces={ids} size={62} focus={extra.corner} /> : <Play size={18} />}
          <span><b>{MOVE_NAMES[o.move]}</b>{aside && (o.lifted ? t('整对在顶层', 'Both on top')
            : location(o.after, extra.corner).includes('U') ? t('只有角上去', 'Corner on top') : place(o.after, extra.corner, t))}</span>
        </button>)}
      </div>}
    </div>
    <div className="xc-actions">
      {lifted ? <button type="button" className="xc-primary" onClick={() => next(at)}>{t('接着想', 'Continue')}<ArrowRight size={17} /></button>
        : <button type="button" className="xc-quiet" onClick={() => next()}>{t('直接看改法', 'Show the change')}<ArrowRight size={16} /></button>}
    </div>
  </Board>;
}
