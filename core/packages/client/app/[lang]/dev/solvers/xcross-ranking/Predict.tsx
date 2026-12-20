'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Check, Lightbulb, Play, RotateCcw } from '@app-foundation/icons/lucide';
import { formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { useT } from '@/hooks/useT';
import { Board, lookAt, pieceView, usePieceMask, useRevealLanding } from './Board';
import { Diagram } from './Diagram';
import { pieceColors, pieceName, place } from './explain';
import { isCorner, stickers, type Position } from './geometry';
import { forecastHint, forecastWhy, spaceName, tappedSpace, type Prediction } from './forecast';
import type { Plan } from './planner';

type Props = { plan: Plan; pos: Position; rounds: Prediction[]; close: () => void };

export function Predict(props: Props) {
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [repeat, setRepeat] = useState(0);
  const n = answers.length;
  return <Round key={n + '-' + repeat} {...props} index={n} score={answers.filter(Boolean).length}
    next={ok => setAnswers([...answers, ok])}
    restart={() => { setRepeat(r => r + 1); setAnswers([]); }} />;
}

function Round({ plan, pos, rounds, index, score, next, close, restart }: Props & {
  index: number; score: number; next: (ok: boolean) => void; restart: () => void;
}) {
  const t = useT();
  const round = rounds[index];
  const { piece, answer, options, visible, beat: { from, to, moves } } = round;
  const player = useRef<AlgPlayerHandle>(null);
  const [ready, setReady] = useState(false);
  const [choice, setChoice] = useState<number>();
  const [kindHint, setKindHint] = useState(false);
  const [hint, setHint] = useState(false);
  const [focused, setFocused] = useState(true);
  const [request, setRequest] = useState(0);
  const [frame, setFrame] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const ended = useCallback(() => setRevealed(true), []);
  const start = plan.states[from];
  const states = plan.states.slice(from, to + 1);
  const scene = useMemo(() => pieceView(start, piece), [start, piece]);
  const mark = useMemo(() => stickers(piece), [piece]);
  const mask = usePieceMask(visible, focused);
  const live = states[frame] ?? start;
  useRevealLanding(player, live, revealed ? piece : undefined);
  const name = pieceName(pos, piece, t);
  const alg = formatMoves(moves);
  const last = index === rounds.length - 1;
  const hit = choice === answer;
  const final = score + Number(hit);
  const picking = choice === undefined;
  function guess(spot?: number) {
    if (!ready || !picking) return;
    if (spot === undefined || isCorner(spot) !== isCorner(piece)) { setKindHint(true); return; }
    setChoice(spot);
    setKindHint(false);
    lookAt(player.current, start, piece);
    setRequest(1);
  }
  const select = (i: number) => {
    player.current?.seekStep?.(i);
    lookAt(player.current, states[i], piece);
  };
  return <Board pos={pos} player={player} state={live} pieces={visible} focused={focused} onFocus={() => setFocused(v => !v)}
    cube={<AlgPlayer ref={player} engine="sim" puzzle="3x3" set="" fillPane controlMode="none" hideResetView interactionMode="view"
      setup={[pos.setup, formatMoves(plan.moves.slice(0, from))].filter(Boolean).join(' ')} orientation={pos.orientation} alg={alg}
      sceneRot={scene} highlightedStickers={mark} stickeringAtStep={mask} moveDurationMs={640} waitForTurnBeforeAdvance
      onReady={() => setReady(true)} onStepChange={setFrame} playRequest={request} onPlaybackEnd={ended}
      onCubeletTap={tap => guess(tappedSpace(start, tap.stickerId))} />}
    footer={<div className="xc-playing">{moves.map((m, i) =>
      <span key={i} aria-current={i + 1 === frame ? 'step' : undefined}>{MOVE_NAMES[m]}</span>)}</div>}>
    <div className="xc-instruction-top">
      <CubeColorChip className="xc-piece" title="" colors={pieceColors(pos, piece)} />
      <span>{t('猜落点', 'Predict')} {index + 1} / {rounds.length}</span>
      <button data-xc-control type="button" className="xc-quiet xc-trial" onClick={close}><ArrowLeft size={16} />{t('解法对照', 'Compare')}</button>
    </div>
    <div className="xc-body xc-bridge xc-forecast" aria-live="polite">
      {last && revealed && hit && <Image className="xc-pet" alt="" unoptimized src="/deskpet/rootbeast-3d/happy.webp?v=1" width={64} height={64} />}
      <h2>{revealed ? hit ? t('猜对了！', 'You got it!') : t('再看这一步', 'Follow this turn')
        : t(`${name}会去哪？`, `Where will the ${name} go?`)}</h2>
      {revealed ? <>
        <p>{!hit && t(`你猜的是${spaceName(choice!, t)}。`, `You chose the ${spaceName(choice!, t)}. `)}{forecastWhy(pos, plan, round, t)}</p>
        <div className="xc-sequence" role="group" aria-label={t('按顺序观察这块', 'Trace the piece')}>
          {states.map((s, i) => <button data-xc-control type="button" key={i} onClick={() => select(i)} aria-current={i === frame ? 'step' : undefined}>
            <Diagram pos={pos} state={s} pieces={visible} focus={piece} size={60} />
            <code>{!i ? t('起点', 'Start') : MOVE_NAMES[moves[i - 1]]}</code>
            <span>{place(s, piece, t)}</span>
          </button>)}
        </div>
        {last && <p className="xc-small">{t(`这一轮猜中 ${final} / ${rounds.length}。`, `You predicted ${final} of ${rounds.length} landings.`)}</p>}
      </> : <>
        <p>{picking ? t(`在脑中拧 ${alg}，点一下它最后会到的位置。也可以在下面选。`,
          `Picture ${alg}. Tap where the piece will end up, or choose a position below.`)
          : t(`你选了${spaceName(choice, t)}。跟着这块看。`, `You chose the ${spaceName(choice, t)}. Follow the marked piece.`)}</p>
        {picking && hint && <p className="xc-tip">{forecastHint(pos, plan, round, t)}</p>}
        {kindHint && <p className="xc-notice">{isCorner(piece)
          ? t('找能放下三个颜色的角位。', 'Look for a corner space with three stickers.')
          : t('找两个角中间的棱位。', 'Look for an edge space between two corners.')}</p>}
      </>}
    </div>
    {!revealed && <div className="xc-choices xc-spaces">{options.map(spot => <button data-xc-control type="button" className="xc-move"
      key={spot} disabled={!ready || !picking} aria-pressed={choice === spot} onClick={() => guess(spot)}>{spaceName(spot, t)}</button>)}</div>}
    <div className="xc-actions">
      {revealed ? <>
        {last ? <button data-xc-control type="button" className="xc-primary" onClick={close}><Check size={17} />{t('完成', 'Done')}</button>
          : <button data-xc-control type="button" className="xc-primary" onClick={() => next(hit)}>{t('下一块', 'Next piece')}<ArrowRight size={17} /></button>}
        <button data-xc-control type="button" className="xc-quiet" onClick={() => {
          setRevealed(false);
          lookAt(player.current, start, piece);
          setRequest(n => n + 1);
        }}><Play size={16} />{t('再看一遍', 'Replay')}</button>
        {last && <button data-xc-control type="button" className="xc-quiet" onClick={restart}><RotateCcw size={16} />{t('再来一轮', 'Again')}</button>}
      </> : <button data-xc-control type="button" className="xc-quiet" disabled={!ready || !picking}
        onClick={() => { setHint(true); lookAt(player.current, start, piece); }}>
        <Lightbulb size={16} />{hint ? t('看起点', 'Show start') : t('给个提示', 'Hint')}
      </button>}
    </div>
  </Board>;
}
