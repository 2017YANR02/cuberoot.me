'use client';

/**
 * Inline algorithm preview with the shared `/sim` renderer and controls.
 *
 * Lazy-imports cubing/twisty(~150 KB),所以仅在真正用到时才加载。
 * 接受 (alg, puzzle, set, setup),挂载到一个 div 容器里。
 *
 * 主要入口:
 *  - case 详情页:用户点击公式行展开后播放
 *  - AlgEditor (admin):编辑时显示当前 focused 行的预览,核对公式
 */
import type { FtoEifStickerKey } from '@cuberoot/shared/fto-notation';
import { useEffect, useState, useRef, useImperativeHandle, forwardRef, type CSSProperties, type ReactNode } from 'react';
import { mountTwistyPlayer, type MountedTwistyPlayer } from '@cuberoot/timer-ui/mount-twisty-player';
import { normalizeAlgForTwisty } from '@/lib/alg_normalize';
import type { BlockedLayerTurnHandler, CubeletTap, EmbeddedWholeCubeDrag } from '@/components/sim-embed/attachEmbeddedSimInteraction';
import type { CubeFace } from '@/lib/cube-colors';
import type { SimLogState } from '@cuberoot/shared/timer/sim-log';
import type { Quat } from '@cuberoot/shared/smart-cube/orientation';
import { pickStickering } from './stickering';
import AlgSimPlayer, { type PlaybackInterval } from './AlgSimPlayer';
import FtoEifAlgPlayer from './FtoEifAlgPlayer';
import AlgPlaybackControls from './AlgPlaybackControls';
import {
  DEFAULT_ALG_MOVE_DURATION_MS,
  resolvePlayerSetup,
  resolveTwistyTempoScale,
  type AlgPlayerPuzzle,
  type FtoPieceFocus,
} from './player-setup';
import './alg-sim-player.css';

export type AlgStickerPlacement = { positionIndex: number; face: CubeFace };

export interface AlgPlayerHandle {
  /** Sim: pause playback and jump directly to a position on the progress bar. */
  seekStep?: (step: number) => void;
  /** NxN editor: preview the fractional time of one move without committing a turn. */
  seekTurn?: (index: number, fraction: number) => void;
  /** Sim: restore the preceding state, animate this zero-based move, then pause. */
  playMove?: (index: number) => void;
  /** Sim NxN: freeze/resume this cube at its current turn angle. */
  setAnimationPaused?: (paused: boolean) => void;
  /** Move only the embedded simulator view, without turning any puzzle layers. */
  orbitView?: (dx: number, dy: number) => void;
  /** Set the view for a scripted shot without remounting or changing the puzzle state. */
  setSceneRotation?: (angles: { x: number; y: number; z: number }) => void;
  /** Read the current camera orientation without touching puzzle layers. */
  getSceneRotation?: () => { x: number; y: number; z: number } | undefined;
  /** Projected sticker centre. Facing is the cosine toward the eye, from edge-on (0) to head-on (1). */
  getStickerAnchor?: (stickers: readonly string[], options?: {
    /** Continue projecting a bound sticker even when it faces away. */
    includeBack?: boolean;
    /** Pick the nearest visible centre in client coordinates. */
    near?: { x: number; y: number };
  }) => { x: number; y: number; sticker: string; facing: number } | null;
  /** Settled puzzle coordinates for a simulated NxN sticker, independent of the camera. */
  getStickerPlacement?: (homeIndex: number, homeFace: CubeFace) => AlgStickerPlacement | null;
  subscribeRenderedView?: (callback: () => void) => () => void;
  /** Called between settled turns, before the remaining queued moves start. */
  subscribeSettledCube?: (callback: (queuedMoves: number) => void) => () => void;
  resetView?: (durationMs?: number) => void | Promise<void>;
  /** Manual NxN practice input, available with turn interaction and no playback controls. */
  applyUserMove?: (move: string) => boolean;
  /** Animate an NxN quarter turn from its current state without emitting user input. */
  playSingleTurn?: (move: string, durationMs?: number) => boolean;
  /** Switch a settled NxN case on the same canvas while fading the target cubelet. */
  transitionCubeletCase?: (homeIndex: number, setup: string, signal: AbortSignal) => Promise<boolean>;
  isUserMovePending?: (includeHands?: boolean) => boolean;
  /** Remaining simulated NxN turn work, including the active turn. */
  getRemainingTurnTicks?: () => number;
  /** 拿到底层播放器或兼容 seek adapter,给光标 sync 等高级用法用。 */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getPlayer(): any | null;
}

export type AlgPlayerControlMode = 'full' | 'replay' | 'none';
export type AlgPlayerInteractionMode = 'view' | 'turn' | 'none';

/** Map our AlgPuzzle slug to cubing.js's TwistyPlayer puzzle id. */
export const TWISTY_PUZZLE: Partial<Record<AlgPlayerPuzzle, string>> = {
  '2x2': '2x2x2',
  '3x3': '3x3x3',
  '4x4': '4x4x4',
  '5x5': '5x5x5',
  '6x6': '6x6x6',
  'sq1': 'square1',
  'megaminx': 'megaminx',
  'pyraminx': 'pyraminx',
  'skewb': 'skewb',
  'fto': 'fto',
  'clock': 'clock',
  'baby_fto': 'baby_fto',
};

/** 归一化搬去了 `lib/alg_normalize.ts`(校验器要用同一份)。这里转出去,老 import 不用改。 */
export { normalizeAlgForTwisty };

/** 遮罩名表搬去了 `./stickering`(sim 那版播放器也要用,不该经过这个文件把 cubing.js 拖进去)。 */
export { pickStickering };

interface Props {
  alg: string;
  puzzle: AlgPlayerPuzzle;
  /** Named cubing puzzles can use the same playback controls without WebGL. */
  visualization?: '3D' | '2D';
  /** Override the rendered NxN order while retaining the selected notation grammar. */
  puzzleOrder?: number;
  set: string;
  /** Sim NxN: also reveal the pieces covered by this existing stage mask. */
  additionalStickering?: string;
  /** Sim NxN: hide these solved sticker IDs (e.g. U6); the mask follows their pieces. */
  hiddenStickers?: readonly string[];
  /** Home sticker IDs whose original colors remain visible inside an outline. */
  outlinedStickers?: readonly string[];
  /** Sim NxN: outline home stickers without changing their current mask colors. */
  highlightedStickers?: readonly string[];
  /** Sim NxN: arrow between current front-face slots, using row-major indices. */
  frontFaceArrow?: { from: number; to: number };
  /** Briefly marks fixed NxN corner slots. Change request to show the hint again. */
  cornerSlotHint?: { positions: readonly number[]; request: number; color: string; includeBackFacelets?: boolean };
  /** Sim NxN: show arrows for the next guided turn. */
  moveHint?: string;
  moveHintRecovery?: boolean;
  /** Draw a whole-cube hint as an animated orbit through the cube's middle. */
  moveHintStyle?: 'orbit';
  /** Display-only colors by home sticker ID, following the pieces. */
  stickerColorOverrides?: Readonly<Record<string, string>>;
  setup?: string;
  /** Simulator: replace the cube state between runs of moves on the same scrubber. */
  setupCuts?: readonly import('./player-setup').PreviewSetupCut[];
  /** Milliseconds for each half of a masked setup cut. */
  setupCutFadeMs?: number;
  setupCutFadeStickers?: ReadonlySet<string>;
  fadeInStickeringSteps?: readonly number[];
  /** Sim NxN: mirror a verified live position instead of lesson playback. */
  livePosition?: SimLogState;
  /** Sim NxN: live physical orientation relative to the canonical center-color frame. */
  liveOrientation?: { current: Quat | null };
  /** NxN 预览的整体拿方；只重贴颜色，不改公式状态。 */
  orientation?: string;
  /** Initial scene angles in radians for the sim engine; also used by reset view. */
  sceneRot?: { x: number; y: number; z: number };
  /** Sim NxN: float hints for faces hidden by the current view. */
  hintFacelets?: boolean;
  focusXray?: boolean;
  /** Sim only: cap the reference view size without shrinking the canvas. */
  maxFramingEdge?: number;
  /** 从还原态演示输入的转动。记号教学用;公式预览默认仍从公式的逆状态开始。 */
  startSolved?: boolean;
  /** 装好后自动播放;尊重 prefers-reduced-motion。 */
  autoPlay?: boolean;
  /** 数值变化时从头播放一次，不重建播放器。 */
  playRequest?: number;
  /** 自动播放到末尾后从头重播。 */
  loop?: boolean;
  /** Sim only: after playback settles, hold for one second, then return to the setup and stop. */
  resetAfterPlayback?: boolean;
  /** Sim only: overlay inside the puzzle viewport without adding layout height. */
  stageOverlay?: ReactNode;
  ftoPieceFocus?: FtoPieceFocus;
  ftoFocusStickers?: readonly FtoEifStickerKey[];
  /** 完整播放条或仅重播按钮。记号教学使用极简重播模式。 */
  controlMode?: AlgPlayerControlMode;
  /** Sim engine: move counts at teaching stage boundaries on the scrubber. */
  stepMarkers?: readonly number[];
  hideResetView?: boolean;
  /** 拖拽只调整视角，或直接使用 `/sim` 的手拧交互。 */
  interactionMode?: AlgPlayerInteractionMode;
  /** Sim engine: keep the initial camera orientation while allowing layer turns. */
  lockView?: boolean;
  /** Sim NxN practice: commit whole-cube drags as x/y/z moves. */
  wholeCubeDrag?: EmbeddedWholeCubeDrag;
  /** `interactionMode='turn'` 时返回 `/sim` 产生的标准转动记号。 */
  onUserMove?: (move: string) => void;
  /** Sim NxN: switch pointer gestures to view-only and reject manual moves while locked. */
  lockUserTurns?: () => boolean;
  /** Sim NxN: decide whether a dragged layer or manual layer input can commit. */
  allowUserLayerTurn?: (move: string) => boolean;
  onBlockedUserLayerTurn?: BlockedLayerTurnHandler;
  /** Sim NxN in view mode: report the identity and current slot of a tapped piece. */
  onCubeletTap?: (selection: CubeletTap) => void;
  /** Sim NxN: orbit from F up to this angle, then animate a whole-cube turn without losing the tilt. */
  orbitSnapDegrees?: number;
  /** Keep orbit inside the snap angles while preventing whole-cube turns. */
  orbitSnapLocked?: boolean;
  /** Sim 教学预览：在这些完整步数之后暂停；继续播放会越过当前边界。 */
  pauseAfterSteps?: readonly number[];
  /** Also honor a marked step 0 when playback starts from the scramble. */
  pauseAtStart?: boolean;
  pauseAtPlaybackStartSteps?: readonly number[];
  /** Sim only: automatically continue after this many ms at section boundaries.
   * Omitted or non-positive keeps the existing manual-resume behavior. */
  sectionPauseMs?: number | ((step: number) => number);
  /** Sim only: report a settled observation pause, including one at the final step. */
  onSectionPauseChange?: (step: number | null) => void;
  onPlaybackInterval?: (interval: PlaybackInterval | null) => void;
  separatePausesAtSteps?: readonly number[];
  /** Keep the next playback turn from starting before the current cube state settles. */
  waitForTurnBeforeAdvance?: boolean;
  /** Sim 教学预览的动作位置，用于同步逐步说明。 */
  onStepChange?: (step: number) => void;
  /** Sim: the embedded scene is ready to receive scripted moves. */
  onReady?: () => void;
  /** Sim: use an alternative presentation if the scene cannot be mounted. */
  onMountError?: (error: unknown) => void;
  /** Only after continuous playback finishes, never on a manual seek or step. */
  onPlaybackEnd?: () => void;
  /** Sim renderer only: update piece visibility without resetting playback. */
  stickeringAtStep?: (step: number) => import('@cuberoot/puzzle-render-core/engine/nxn/stickering').StickeringMaskFn;
  /** Sim 3x3: frame each daisy petal whose side matches the center below it. */
  highlightDaisyAlignment?: boolean;
  daisyAlignmentFace?: 'F' | 'R';
  /** Sim 2×2/3×3: true loads both hands; the left modes load one model. */
  showHands?: boolean | 'left' | 'left-thumb';
  /** Toggle the loaded rig without replacing the cube. */
  handsVisible?: boolean;
  /** Keep the reference thumb on its target after the last tap. */
  holdReferenceThumb?: boolean;
  /** 每个 STM 的动画时长(ms)，默认 1000。 */
  moveDurationMs?: number;
  /** 自定义尺寸,默认 260px;`fillPane=true` 时忽略 */
  size?: number;
  /** 撑满父容器(用 ResizeObserver 把像素尺寸直接写入 player),否则用 size 固定方形 */
  fillPane?: boolean;
  squareStage?: boolean;
  /**
   * 用哪个引擎画。已具备完整公式预览契约的拼图默认走共享引擎。
   *
   * 显式传 `'twisty'` 可钉死 cubing.js。FTO 例外:EIF 宏不是 cubing.js 文法,
   * 因此始终走自有播放器,并通过兼容 handle 支持 admin 光标同步。
   */
  engine?: 'sim' | 'twisty';
}

/** `/sim` 公式播放器当前支持的全部拼图。 */
const SIM_SUPPORTED = new Set<AlgPlayerPuzzle>([
  '2x2', '3x3', '4x4', '5x5', '6x6', 'sq1', 'megaminx', 'pyraminx', 'skewb', 'clock', 'ivy',
]);

/** EIF macros expand to several physical turns, so the FTO engine uses a shorter beat. */
const DEFAULT_FTO_MOVE_DURATION_MS = 320;

const AlgPlayer = forwardRef<AlgPlayerHandle, Props>(function AlgPlayer(props, ref) {
  const [diagram, setDiagram] = useState(false);
  if (props.puzzle === 'fto') {
    return (
      <FtoEifAlgPlayer
        key={JSON.stringify([props.set, props.sceneRot?.x, props.sceneRot?.y, props.sceneRot?.z])}
        ref={ref}
        set={props.set}
        alg={props.alg}
        setup={props.setup}
        setupCuts={props.setupCuts}
        startSolved={props.startSolved}
        autoPlay={props.autoPlay}
        playRequest={props.playRequest}
        loop={props.loop}
        controlMode={props.controlMode}
        interactionMode={props.interactionMode}
        onUserMove={props.onUserMove}
        stageOverlay={props.stageOverlay}
        pieceFocus={props.ftoPieceFocus}
        focusStickers={props.ftoFocusStickers}
        onStepChange={props.onStepChange}
        onReady={props.onReady}
        onPlaybackEnd={props.onPlaybackEnd}
        stepMarkers={props.stepMarkers}
        pauseAfterSteps={props.pauseAfterSteps}
        pauseAtStart={props.pauseAtStart}
        sectionPauseMs={props.sectionPauseMs}
        sceneRot={props.sceneRot}
        maxFramingEdge={props.maxFramingEdge}
        moveDurationMs={props.moveDurationMs ?? DEFAULT_FTO_MOVE_DURATION_MS}
        size={props.size}
        fillPane={props.fillPane} squareStage={props.squareStage}
      />
    );
  }
  const moveDurationMs = props.moveDurationMs ?? DEFAULT_ALG_MOVE_DURATION_MS;
  const requestedEngine = props.engine ?? (SIM_SUPPORTED.has(props.puzzle) ? 'sim' : 'twisty');
  const useSim = requestedEngine === 'sim' && SIM_SUPPORTED.has(props.puzzle);
  if (diagram && TWISTY_PUZZLE[props.puzzle]) {
    return <TwistyAlgPlayer {...props} visualization="2D" moveDurationMs={moveDurationMs} ref={ref} />;
  }
  if (useSim) {
    const simInstanceKey = JSON.stringify([
      props.puzzle,
      props.puzzleOrder ?? null,
      props.set,
      props.additionalStickering,
      props.hiddenStickers,
      moveDurationMs,
      props.size ?? 260,
      props.fillPane ?? false,
      props.squareStage ?? false,
      props.maxFramingEdge,
      props.showHands,
      props.sceneRot?.x, props.sceneRot?.y, props.sceneRot?.z,
    ]);
    return (
      <AlgSimPlayer
        hideResetView={props.hideResetView}
        key={simInstanceKey}
        ref={ref}
        alg={props.alg} puzzle={props.puzzle} set={props.set} setup={props.setup} setupCuts={props.setupCuts}
        setupCutFadeMs={props.setupCutFadeMs}
        setupCutFadeStickers={props.setupCutFadeStickers}
        fadeInStickeringSteps={props.fadeInStickeringSteps}
        livePosition={props.livePosition}
        liveOrientation={props.liveOrientation}
        puzzleOrder={props.puzzleOrder}
        orientation={props.orientation}
        sceneRot={props.sceneRot}
        hintFacelets={props.hintFacelets}
        focusXray={props.focusXray}
        maxFramingEdge={props.maxFramingEdge}
        additionalStickering={props.additionalStickering}
        hiddenStickers={props.hiddenStickers}
        outlinedStickers={props.outlinedStickers}
        highlightedStickers={props.highlightedStickers}
        frontFaceArrow={props.frontFaceArrow}
        cornerSlotHint={props.cornerSlotHint}
        moveHint={props.moveHint} moveHintRecovery={props.moveHintRecovery} moveHintStyle={props.moveHintStyle}
        stickerColorOverrides={props.stickerColorOverrides}
        onStepChange={props.onStepChange}
        onReady={props.onReady}
        onMountError={props.onMountError ?? (error => {
          if (!(error instanceof Error) || error.message !== 'WebGL2 unavailable' || !TWISTY_PUZZLE[props.puzzle]) throw error;
          setDiagram(true);
        })}
        onPlaybackEnd={props.onPlaybackEnd}
        highlightDaisyAlignment={props.highlightDaisyAlignment}
        daisyAlignmentFace={props.daisyAlignmentFace}
        showHands={props.showHands}
        handsVisible={props.handsVisible}
        holdReferenceThumb={props.holdReferenceThumb}
        startSolved={props.startSolved} autoPlay={props.autoPlay} loop={props.loop}
        resetAfterPlayback={props.resetAfterPlayback}
        stageOverlay={props.stageOverlay}
        playRequest={props.playRequest}
        controlMode={props.controlMode}
        interactionMode={props.interactionMode}
        lockView={props.lockView}
        wholeCubeDrag={props.wholeCubeDrag}
        onUserMove={props.onUserMove}
        onCubeletTap={props.onCubeletTap}
        lockUserTurns={props.lockUserTurns}
        allowUserLayerTurn={props.allowUserLayerTurn}
        onBlockedUserLayerTurn={props.onBlockedUserLayerTurn}
        orbitSnapDegrees={props.orbitSnapDegrees}
        orbitSnapLocked={props.orbitSnapLocked}
        moveDurationMs={moveDurationMs} size={props.size ?? 260} fillPane={props.fillPane} squareStage={props.squareStage}
        pauseAfterSteps={props.pauseAfterSteps}
        pauseAtStart={props.pauseAtStart}
        waitForTurnBeforeAdvance={props.waitForTurnBeforeAdvance}
        sectionPauseMs={props.sectionPauseMs}
        onSectionPauseChange={props.onSectionPauseChange}
        onPlaybackInterval={props.onPlaybackInterval}
        separatePausesAtSteps={props.separatePausesAtSteps}
        stickeringAtStep={props.stickeringAtStep}
        pauseAtPlaybackStartSteps={props.pauseAtPlaybackStartSteps}
        stepMarkers={props.stepMarkers}
      />
    );
  }
  return <TwistyAlgPlayer {...props} moveDurationMs={moveDurationMs} ref={ref} />;
});

const TwistyAlgPlayer = forwardRef<AlgPlayerHandle, Props>(function TwistyAlgPlayer({ alg, puzzle, set, setup, visualization, startSolved = false, autoPlay = false, playRequest = 0, loop = false, controlMode = 'full', moveDurationMs, size = 260, fillPane = false }, ref) {
  const hostRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const playerRef = useRef<any>(null);
  useImperativeHandle(ref, () => ({ getPlayer: () => playerRef.current }), []);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let player: any = null;
    const abort = new AbortController();
    let mount: MountedTwistyPlayer | undefined;
    let replayTimer: ReturnType<typeof setInterval> | null = null;
    const normalized = puzzle === 'clock' || puzzle === 'ivy' || puzzle === 'baby_fto' ? alg : normalizeAlgForTwisty(puzzle, alg);
    const stickering = puzzle === 'clock' || puzzle === 'ivy' || puzzle === 'baby_fto' ? undefined : pickStickering(puzzle, set);
    const twistyPuzzle = TWISTY_PUZZLE[puzzle];
    if (!twistyPuzzle) return;
    const setupForTwisty = resolvePlayerSetup(puzzle, alg, setup, startSolved);
    const tempoScale = resolveTwistyTempoScale(moveDurationMs, normalized);
    const replayDelayMs = tempoScale !== undefined && moveDurationMs ? moveDurationMs + 900 : 1800;
    // NOTE: 播的是库里的完整公式(含收尾 AUF),动画才停在还原态。前端只在**显示/复制**时
    // 用 displayAlg() 剥掉那个 AUF —— 别把 displayAlg 的结果传进来。
    void (async () => {
      if (cancelled || !host) return;
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const opts: any = {
          puzzle: twistyPuzzle,
          experimentalSetupAlg: setupForTwisty,
          alg: normalized,
          controlPanel: controlMode === 'full' ? 'bottom-row' : 'none',
          background: 'none',
          hintFacelets: 'none',
          backView: 'none',
        };
        if (visualization) opts.visualization = visualization;
        if (stickering) opts.experimentalStickering = stickering;
        mount = await mountTwistyPlayer(host, opts, { signal: abort.signal, size: fillPane ? undefined : size });
        if (cancelled) { mount.dispose(); return; }
        player = mount.player;
        if (tempoScale !== undefined) player.tempoScale = tempoScale;
        player.style.colorScheme = 'light';
        playerRef.current = player;
        if (startSolved) player.timestamp = 0;
        const canAutoPlay = autoPlay && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (canAutoPlay) {
          player.play?.();
          if (loop) {
            replayTimer = setInterval(() => {
              try { player.timestamp = 0; player.play?.(); } catch { /* player may be between frames */ }
            }, replayDelayMs);
          }
        }
      } catch (err) {
        if (cancelled) return;
        console.warn(`[AlgPlayer] ${puzzle} alg failed: ${alg}`, err);
        host.innerHTML = `<div style="font-size:12px;color:#888;padding:8px">player unavailable</div>`;
      }
    })();
    return () => {
      cancelled = true;
      abort.abort();
      if (replayTimer) clearInterval(replayTimer);
      mount?.dispose();
      if (playerRef.current === player) playerRef.current = null;
    };
  }, [alg, puzzle, set, setup, visualization, startSolved, autoPlay, loop, controlMode, moveDurationMs, size, fillPane]);

  const handledPlayRequestRef = useRef(playRequest);
  useEffect(() => {
    if (handledPlayRequestRef.current === playRequest) return;
    handledPlayRequestRef.current = playRequest;
    const player = playerRef.current;
    if (!player) return;
    try {
      player.pause?.();
      player.timestamp = 0;
      player.play?.();
    } catch { /* player may still be initializing */ }
  }, [playRequest]);

  // NOTE: 固定 host 尺寸,player 重 mount 时容器占位不丢,父布局不抖
  const hostStyle: CSSProperties = fillPane
    ? { width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }
    : { width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' };
  const host = <div ref={hostRef} className="alg-twisty-host" style={hostStyle} />;
  if (controlMode !== 'replay') return host;

  return (
    <div className={`alg-sim-player${fillPane ? ' is-fill' : ''}`}>
      {host}
      <AlgPlaybackControls
        mode="replay"
        count={alg.trim() ? 1 : 0}
        onReplay={() => {
          const player = playerRef.current;
          if (!player) return;
          try {
            player.pause?.();
            player.timestamp = 0;
            player.play?.();
          } catch { /* player may still be initializing */ }
        }}
      />
    </div>
  );
});

export default AlgPlayer;
