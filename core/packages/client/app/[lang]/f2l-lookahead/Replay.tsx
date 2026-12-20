'use client';

import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Axis } from '@cuberoot/visualcube';
import { useClassDisplay } from '@/components/sim-embed/useClassDisplay';
import { VisualCube } from '@/components/VisualCube';
import { RotateCw } from '@app-foundation/icons/lucide';
import { FACE_NAMES, formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import AlgPlaybackControls from '@/components/AlgPlayer/AlgPlaybackControls';
import { PlaybackSpeedSelect } from '@/components/PlaybackBar';
import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';
import { useT } from '@/hooks/useT';
import { tutorialTurnMs } from '../tutorial/components/course-template/lesson';
import { useStagePlayback } from '../tutorial/components/course-template/studio/useStagePlayback';
import { Board, pieceView, usePieceMask, useRevealLanding } from '../dev/solvers/xcross-ranking/Board';
import { allPieces, diagramFacelets, faceTile, location, stickers, type Position, type State } from '../dev/solvers/xcross-ranking/geometry';

const sceneId = 'lookahead';
type Line = { moves: number[]; states: State[] };
export type Pause = { at: number; side?: 'A' | 'B'; watch: number[] };

/** One tutorial clock drives both players. Once a shorter solution finishes,
 * hold it at its own end. Before prediction the clock stops at the question. */
export function useReplay(line: Line, { limit, initial = 0, other, pause }: {
  limit?: number; initial?: number; other?: Line; pause?: Pause;
} = {}) {
  const left = useRef<AlgPlayerHandle>(null);
  const right = useRef<AlgPlayerHandle>(null);
  const [readyA, setReadyA] = useState<'sim' | 'diagram'>();
  const [readyB, setReadyB] = useState<'sim' | 'diagram'>();
  const [cursor, setCursor] = useState(initial);
  const [request, requestPlay] = useState(false);
  const a = line.moves.length, b = other?.moves.length ?? 0;
  const count = limit ?? Math.max(a, b);
  const step = Math.min(cursor, count);
  const ready = !!readyA && (!other || !!readyB);
  const segments = useMemo(() => Array.from({ length: count }, (_, i) => ({
    sceneId, kind: 'move' as const, move: i, localStep: i,
    start: i * tutorialTurnMs, end: (i + 1) * tutorialTurnMs,
  })), [count]);
  const player = useMemo(() => {
    const players = [[left, a], [right, b]] as const;
    const control: AlgPlayerHandle = {
      getPlayer: () => left.current?.getPlayer(),
      seekStep: i => {
        for (const [ref, end] of players) ref.current?.seekStep?.(Math.min(i, end));
      },
      seekTurn: (i, amount) => {
        for (const [ref, end] of players) {
          if (i < end) ref.current?.seekTurn?.(i, amount);
          else if (i === end) ref.current?.seekStep?.(end);
        }
      },
      setAnimationPaused: value => {
        for (const [ref] of players) ref.current?.setAnimationPaused?.(value);
      },
    };
    return { current: control };
  }, [a, b]);
  const clock = useStagePlayback({ segments, cursor: step * tutorialTurnMs, player, enabled: !!count, ready,
    sceneId, localStep: step, locate: setCursor });
  function go(to: number, play = false) {
    const next = Math.max(0, to);
    clock.stop();
    setCursor(next);
    player.current.seekStep?.(next);
    requestPlay(play);
  }
  // The learner may have changed the selected sequence and pressed play in
  // the same click. Start only after the new AlgPlayer setup has committed.
  useEffect(() => {
    if (!request || !ready || !count || clock.running) return;
    requestPlay(false);
    clock.toggle();
  }, [request, ready, count, clock]);
  return {
    left, right, line, other, ready, initial, count, pause, step, clock, go,
    readyA, readyB, setReadyA, setReadyB,
    state: line.states[Math.min(step, a)],
  };
}
export type Replay = ReturnType<typeof useReplay>;

export function Transport({ replay, markers }: { replay: Replay; markers?: number[] }) {
  const { go, clock, ready, step, count } = replay;
  const t = useT();
  if (!count) return <span className="la-drag"><RotateCw size={15} />{t('拖动魔方，观察背面和底面', 'Drag to see the back and bottom')}</span>;
  return <fieldset className="la-transport" disabled={!ready} aria-label={t('回放控制', 'Playback controls')}>
    <AlgPlaybackControls step={step} count={count} playing={clock.running} stepMarkers={markers?.filter(n => n > 0 && n < count)}
      onScrub={i => go(i)} onStepBack={() => go(step - 1)} onStepForward={() => go(Math.min(count, step + 1))}
      onTogglePlay={clock.toggle} />
    <PlaybackSpeedSelect className="la-speed" options={[0.5, 1, 1.5, 2]} label={t('播放速度', 'Playback speed')}
      value={clock.speed} onChange={clock.setSpeed} />
  </fieldset>;
}

export function Steps({ moves, replay, stop, offset = 0, mark, label, accent }: {
  moves: number[]; replay: Replay; stop?: number; offset?: number;
  mark?: number; label?: ReactNode; accent?: number[];
}) {
  const t = useT();
  return <div className="la-steps">
    {label && <span>{label}</span>}
    {moves.map((m, i) => {
      const n = i + offset + 1;
      const active = replay.clock.running ? replay.step + 1 : replay.step;
      const current = replay.other ? Math.min(active, moves.length + offset) : active;
      return <button className="la-step" type="button" key={i} aria-current={current === n ? 'step' : undefined}
        aria-label={t(`第 ${n} 步 ${MOVE_NAMES[m]}`, `Move ${n} ${MOVE_NAMES[m]}`)}
        disabled={n > (stop ?? replay.count)} data-mark={n === mark || undefined} data-accent={accent?.includes(i) || undefined}
        onClick={() => replay.go(n)}>{MOVE_NAMES[m]}</button>;
    })}
  </div>;
}

// Keep the mask stable while the timeline advances, even when a parent
// computes its piece list inline.
function useIds(ids: number[]) {
  const key = ids.join(',');
  return useMemo(() => key ? key.split(',').map(Number) : [], [key]);
}

type View = { x: number; y: number; z: number };

function ReplayDiagram({ player, pos, state, visible, ids, startView }: {
  player: RefObject<AlgPlayerHandle | null>; pos: Position; state: State;
  visible: number[]; ids: number[]; startView?: View;
}) {
  const t = useT();
  const [view, setView] = useState(startView);
  useImperativeHandle(player, () => ({
    getPlayer: () => null, setSceneRotation: setView, getSceneRotation: () => view,
    resetView: () => setView(startView),
  }), [view, startView]);
  const highlight = ids.flatMap(id => location(state, id).map(face =>
    FACE_NAMES.indexOf(face) * 9 + faceTile(state, id, face)!));
  return <VisualCube local interactive view="iso" size={384} faceletColors={diagramFacelets(pos, state, visible)}
    outlinedFacelets={highlight} alt={t('当前步骤的魔方', 'Cube at this step')}
    viewportRotations={view && [[Axis.Y, -view.y * 180 / Math.PI], [Axis.X, -view.x * 180 / Math.PI]]} />;
}

export function ReplayCube({ pos, replay, pieces, highlighted = pieces, focused, second, startView, endFocus }: {
  pos: Position; replay: Replay; pieces: number[]; highlighted?: number[]; focused: boolean;
  second?: boolean; startView?: { x: number; y: number; z: number }; endFocus?: number;
}) {
  const line = second ? replay.other! : replay.line;
  const player = second ? replay.right : replay.left;
  const stage = useRef<HTMLDivElement>(null);
  const { display, onMountError } = useClassDisplay(stage);
  const onReady = second ? replay.setReadyB : replay.setReadyA;
  useEffect(() => {
    if (display === 'diagram') onReady('diagram');
  }, [display, onReady]);
  const ids = useIds(highlighted);
  const outline = useMemo(() => ids.flatMap(stickers), [ids]);
  const mask = usePieceMask(useIds(pieces), focused);
  // A lesson can pause before the end of the algorithm. Orbit to that
  // intermediate landing only on the board discussed in this segment.
  const state = line.states[Math.min(replay.step, line.moves.length)];
  const pause = replay.pause;
  const landing = pause
    ? replay.step === pause.at && (pause.side === 'B') === !!second ? pause.watch[0] : undefined
    : replay.step >= line.moves.length ? endFocus : undefined;
  useRevealLanding(player, state, replay.ready && !replay.clock.running ? landing : undefined, true);
  return <div className="la-render" ref={stage}>
    {display === 'diagram' && <ReplayDiagram player={player} pos={pos} startView={startView}
      visible={focused ? pieces : allPieces} state={state} ids={ids} />}
    {display === 'sim' && <AlgPlayer ref={player} puzzle="3x3" set="" engine="sim" controlMode="none"
      fillPane hideResetView interactionMode="view" setup={pos.setup} orientation={pos.orientation}
      alg={formatMoves(line.moves)} sceneRot={startView} highlightedStickers={outline} stickeringAtStep={mask}
      onMountError={onMountError} onReady={() => onReady('sim')} />}
  </div>;
}

export function LessonBoard({ pos, replay, pieces, highlighted, focusOn, endFocus, assist, verdict, children, cue, markers }: {
  pos: Position; replay: Replay; pieces: number[]; highlighted?: number[];
  focusOn?: number; endFocus?: number; assist: boolean; verdict?: boolean;
  children: ReactNode; cue?: string | number; markers?: number[];
}) {
  const t = useT();
  const [focused, setFocused] = useState(assist);
  const [startView] = useState(() => focusOn === undefined ? undefined : pieceView(replay.state, focusOn));
  return <Board pos={pos} player={replay.left} state={replay.state} pieces={pieces} focused={focused}
    onFocus={() => setFocused(v => !v)} cue={cue} diagram={replay.readyA === 'diagram'}
    cube={<>
      <ReplayCube pos={pos} replay={replay} pieces={pieces} highlighted={highlighted}
        focused={focused} startView={startView} endFocus={endFocus} />
      {verdict !== undefined && <div className="xc-flash" key={String(verdict)}>
        <TrainingFeedbackOverlay kind={verdict ? 'correct' : 'wrong'}
          correctLabel={t('正确', 'Correct')} wrongLabel={t('再看一遍', 'Review the moves')} />
      </div>}
    </>}
    footer={<Transport replay={replay} markers={markers} />}>
    {children}
  </Board>;
}
