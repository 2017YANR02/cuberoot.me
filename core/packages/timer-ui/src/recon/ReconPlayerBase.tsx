'use client';

/**
 * ReconPlayerBase — the shared read-only WebGL preview for recon flows. It owns
 * the entire cuber-engine lifecycle (lazy three + World import, renderer, resize,
 * drag-to-orbit, RAF render loop, optional back-view window, cleanup) plus the
 * play / step / scrub controls and the imperative handle (ReconPlayerHandle) that
 * lets a caller drive it — recon's caret sync, StageSolver's solution list.
 *
 * Puzzle-specific behavior is supplied by a ReconPlayerAdapter<M>: how to parse
 * the solution into moves, how to build the puzzle, how to snap a prefix instantly,
 * and how to push one move during playback. CuberReconPlayer (NxN) and
 * Sq1ReconPlayer are thin wrappers that only supply an adapter — they were ~85%
 * identical copies of this whole lifecycle before it was extracted here.
 *
 * three + the cuber World are lazy-imported inside the mount effect so the ~1.2MB
 * three bundle stays out of pages that never mount a player.
 */

import {
  useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject,
} from 'react';
import type World from '@cuberoot/puzzle-render-core/engine/world';
import type { BackView } from '@cuberoot/puzzle-render-core/engine/backView';
import { RECON_NOTATION_PLAY_INTERVAL_MS as PLAY_INTERVAL_MS } from '@cuberoot/shared/timer/reconstruct/recap';
import ReconPlayOverlay from './ReconPlayOverlay';
import PlaybackBar, { useBackViewMotion, type PlaybackBarLabels } from '../PlaybackBar';
import './recon-player.css';

/** 播放器的外部控制入口(回填到调用方的 `playerRef`)。
 *  `__kind` 是拼图标签,卸载时用它确认「这个 ref 还是我放的」再清空。 */
export interface ReconPlayerHandle {
  __kind: string;
  /** Current notation step, including play / pause / scrub / single-step changes. */
  subscribeStep(listener: (step: number) => void): () => void;
  /** 跳到「已走 n 步」的那一帧并停下(复盘表单的光标同步、换解法时回到开头)。 */
  jumpToMoveCount(n: number, autoplay?: boolean): void;
  /** 从当前位置自动播下去;已在结尾则先回开头(与画面里那颗播放键同一套语义)。 */
  play(): void;
}

export interface ReconPlayerAdapter<M> {
  /** Stable tag exposed on the imperative handle's `__kind`. */
  kind: string;
  /** Whether an always-on back-view mini window is shown. */
  backView: boolean;
  /** Whether the orientation-letter face hints (U/D/L/R/F/B) are drawn. Defaults to
   *  `backView` — the letters are NxN-shaped, and the puzzles that skip the mini
   *  window (skewb / pyraminx) are exactly the ones they'd misdescribe. Set it
   *  explicitly to keep the letters on a player that has no room for the window. */
  faceHints?: boolean;
  /** Extra reactive values that require rebuilding the puzzle + re-applying the
   *  current step when they change (e.g. NxN order). Length must stay constant. */
  deps?: unknown[];
  /** Split the solution alg into engine moves. */
  parseMoves(alg: string): M[];
  /** Build (or rebuild) the puzzle on the world. Called on mount and whenever
   *  `deps` change; guard on world.puzzleKind so it's idempotent. */
  setupPuzzle(world: World): void;
  /** Restore any module-level puzzle state changed by `setupPuzzle` before the
   *  shared renderer is disposed. */
  cleanupPuzzle?(world: World): void;
  /** Reset to the scramble, then snap the first `n` moves instantly. Returns the
   *  clamped target, or undefined if the world isn't the expected kind yet. */
  applyPrefix(world: World, scramble: string, moves: M[], n: number): number | undefined;
  /** Push one move with animation during playback. Returns false if the world
   *  isn't the expected kind (playback then stops). */
  pushMove(world: World, move: M): boolean;
  /** Optional delay until the next notation step. Grouped notations such as an
   *  FTO macro remain one scrub step while their physical turns finish. */
  playbackDelayMs?(move: M): number;
}

/** An alternative scene drives the same transport and notation listeners. */
export type PlaybackScene = (props: {
  position: number;
  playing: boolean;
  playbackRun: number;
  onReady(ready: boolean): void;
  onAdvance(position: number, playing: boolean): void;
}) => ReactNode;

export default function ReconPlayerBase<M>({
  scramble, alg, adapter, backViewAnchorRef, fillPane = false, hideControls = false, playerRef, fullscreenButton, ariaLabel, leadingControls, trailingControls, controlLabels, segmentEnds, segmentCounts, onPlaybackStart, renderScene, sceneStart = 0, durationMs,
}: {
  scramble: string;
  alg: string;
  segmentEnds?: readonly number[];
  segmentCounts?: readonly number[];
  /** User-initiated playback only; hosts own optional product instrumentation. */
  onPlaybackStart?: () => void;
  adapter: ReconPlayerAdapter<M>;
  renderScene?: PlaybackScene;
  sceneStart?: number;
  durationMs?: number;
  backViewAnchorRef?: RefObject<HTMLElement | null>;
  fillPane?: boolean;
  /** 隐藏底部完整控制条,改用画面内居中播放/暂停浮层(嵌成绩弹窗预览时用)。 */
  hideControls?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  playerRef?: RefObject<any>;
  /** 全屏/退出全屏按钮(调用方持有 fullscreen 状态),渲染在播放条按钮排最左
   *  (与 /sim 的 <PlaybackBar> 同款位置)。 */
  fullscreenButton?: ReactNode;
  ariaLabel?: string;
  leadingControls?: ReactNode;
  trailingControls?: ReactNode;
  controlLabels?: Partial<PlaybackBarLabels>;
}) {
  // Latest adapter — the mount effect / loops run once but must always call the
  // current puzzle closures (which close over the latest order / props).
  const adapterRef = useRef(adapter);
  adapterRef.current = adapter;

  const hostRef = useRef<HTMLDivElement>(null);
  const backFrameRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<World | null>(null);
  const backViewRef = useRef<BackView | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rendererRef = useRef<any>(null);
  const scrambleRef = useRef(scramble);
  const movesRef = useRef<M[]>(adapter.parseMoves(alg));
  const stepRef = useRef(0);
  const stepListeners = useRef(new Set<(step: number) => void>());

  const [ready, setReady] = useState(false);
  const backViewAnimation = useBackViewMotion(backFrameRef, backViewAnchorRef, adapter.backView, ready && !!backViewAnchorRef);
  useLayoutEffect(() => {
    if (adapter.backView && worldRef.current) worldRef.current.dirty = true;
  }, [adapter.backView]);
  const customScene = !!renderScene;
  const [sceneReady, setSceneReady] = useState(false);
  useEffect(() => { setSceneReady(false); }, [alg, scramble, customScene]);
  const [position, setStepState] = useState(0);
  // The notation highlights the active move. Keep the precise playhead for
  // resuming a paused animation, including partway through the final move.
  // External text/caret positions include the inspection prefix. The scene
  // and scrubber share zero at the first solve move.
  const step = position <= sceneStart ? 0 : Math.ceil(position);
  const scenePosition = Math.max(0, position - sceneStart);
  const [total, setTotal] = useState(movesRef.current.length);
  const [playing, setPlaying] = useState(false);
  const [playbackRun, setPlaybackRun] = useState(0);
  // A user pause persists across text/caret seeks; reaching the end does not
  // disable the default text-driven autoplay. Explicit Play enables it again.
  const userPausedRef = useRef(false);

  const setStep = useCallback((n: number) => {
    stepRef.current = n;
    setStepState(n);
  }, []);

  useEffect(() => {
    for (const listener of stepListeners.current) listener(step);
  }, [step]);

  /** Reset to the scramble, then snap the first `n` solution moves on top. */
  const applyStep = useCallback((n: number) => {
    const world = worldRef.current;
    if (!world) return;
    return adapterRef.current.applyPrefix(world, scrambleRef.current, movesRef.current, n);
  }, []);

  const jumpToStep = useCallback((n: number) => {
    setPlaying(false);
    const target = customScene ? Math.max(0, Math.min(n, movesRef.current.length)) : applyStep(Math.max(sceneStart, n));
    if (target != null) setStep(target);
  }, [applyStep, setStep, customScene, sceneStart]);

  const play = useCallback(() => {
    userPausedRef.current = false;
    if (stepRef.current >= movesRef.current.length) jumpToStep(0);
    setPlaying(true);
  }, [jumpToStep]);

  const togglePlay = useCallback(() => {
    if (playing) {
      userPausedRef.current = true;
      if (customScene) setPlaying(false);
      else jumpToStep(stepRef.current);
    } else {
      play();
      if (movesRef.current.length > 0) onPlaybackStart?.();
    }
  }, [playing, jumpToStep, play, onPlaybackStart, customScene]);

  // ── Mount: 共享的 /sim 嵌入生命周期(mountSimWorld:渲染器 / 尺寸 / 只在脏时渲染的
  //    rAF / 卸载)+ 共享的拖拽手势(attachOrbitTap,钳 pitch 的看图档),本文件只留
  //    「拼图怎么建」「小窗怎么摆」这两件自己的事 ──
  useEffect(() => {
    if (customScene) {
      setReady(false);
      return;
    }
    setStep(Math.ceil(stepRef.current));
    let cancelled = false;
    let cleanup: (() => void) | null = null;

    void (async () => {
      const [embed, gesture, three, defineMod, backMod] = await Promise.all([
        import('@cuberoot/puzzle-render-core/sim/mountSimWorld'),
        import('./orbitTapGesture'),
        import('@cuberoot/puzzle-render-core/support/three'),
        import('@cuberoot/puzzle-render-core/engine/define'),
        import('@cuberoot/puzzle-render-core/engine/backView'),
      ]);
      if (cancelled) return;
      const host = hostRef.current;
      if (!host) return;

      // Orientation letters (U/D/L/R/F/B) — default to following the back view
      // (recon submit forces both), overridable for players too small for the window.
      const wantBackView = adapterRef.current.backView;
      const mount = embed.mountSimWorld({
        host,
        interactive: true,
        faceHints: adapterRef.current.faceHints ?? wantBackView,
        // 看图页要满像素比(贴纸边界 / 方位字母都要清楚),不吃默认的 2× 上限。
        pixelRatioCap: Number.POSITIVE_INFINITY,
        // 右下角小窗跟着主视图一起画(只在真渲染了那一帧)。
        onRendered: (w) => {
          if (adapterRef.current.backView || backViewAnimation.current?.playState === 'running') {
            backViewRef.current?.render(w);
          }
        },
      });
      const world = mount.world;
      adapterRef.current.setupPuzzle(world);
      worldRef.current = world;
      rendererRef.current = mount.renderer;

      if (adapterRef.current.faceHints ?? wantBackView) {
        const bv = backMod.createBackView(three, defineMod.SIZE, 120);
        backViewRef.current = bv;
        backFrameRef.current?.appendChild(bv.domElement);
      }

      // 小窗边长跟主画布走(主画布自己的尺寸由 mountSimWorld 的 ResizeObserver 管)。
      const sizeBackView = () => {
        const bv = backViewRef.current;
        const frame = backFrameRef.current;
        if (!bv || !frame) return;
        const edge = Math.min(host.clientWidth, host.clientHeight);
        const bs = Math.round(Math.min(132, Math.max(72, edge * 0.3)));
        frame.style.width = `${bs}px`;
        frame.style.height = `${bs}px`;
        bv.setSize(bs);
        mount.invalidate();
      };
      sizeBackView();
      const ro = new ResizeObserver(sizeBackView);
      ro.observe(host);

      // 只读预览:拖动一律转视角(钳 pitch,永远正着看),不碰魔方。右键菜单照常
      // (这里没有右键交互,拦了反而怪)。
      const detach = gesture.attachOrbitTap({
        world,
        canvas: mount.renderer.domElement,
        preventContextMenu: false,
      });

      // Initial state — scramble applied, solution at step 0.
      applyStep(stepRef.current);
      setReady(true);

      cleanup = () => {
        detach();
        ro.disconnect();
        backViewRef.current?.dispose();
        backViewRef.current = null;
        adapterRef.current.cleanupPuzzle?.(world);
        mount.dispose();
        worldRef.current = null;
        rendererRef.current = null;
      };
      if (cancelled) cleanup();
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customScene, setStep]);

  // ── deps change (e.g. NxN order) → rebuild the puzzle, re-apply baseline ──
  useEffect(() => {
    if (!ready) return;
    const world = worldRef.current;
    if (!world) return;
    adapterRef.current.setupPuzzle(world);
    const target = applyStep(stepRef.current);
    if (target != null) setStep(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, applyStep, setStep, ...(adapter.deps ?? [])]);

  // ── Scramble change → re-apply baseline, clamp step ──
  useEffect(() => {
    scrambleRef.current = scramble;
    if (!ready) return;
    const target = applyStep(stepRef.current);
    if (target != null) setStep(target);
  }, [scramble, ready, applyStep, setStep]);

  // ── Solution change → reparse moves, clamp step ──
  useEffect(() => {
    const moves = adapterRef.current.parseMoves(alg);
    movesRef.current = moves;
    setTotal(moves.length);
    if (customScene) {
      setStep(Math.min(stepRef.current, moves.length));
      return;
    }
    if (!ready) return;
    const target = applyStep(Math.min(stepRef.current, moves.length));
    if (target != null) setStep(target);
  }, [alg, ready, applyStep, setStep, customScene]);

  // Run from elapsed time, never add a frame delay per move. The scene
  // receives absolute positions so dropped frames cannot stretch a solve.
  const canRun = customScene ? sceneReady : ready;
  useEffect(() => {
    if (!durationMs || !playing || !canRun) return;
    const count = movesRef.current.length - sceneStart;
    if (count <= 0) return;
    const msPerMove = durationMs / count;
    const origin = performance.now() - Math.max(0, stepRef.current - sceneStart) * msPerMove;
    let frame: number;
    function tick(now: number) {
      const progress = Math.min(count, Math.max(0, now - origin) / msPerMove);
      const next = sceneStart + progress;
      if (!customScene) applyStep(next);
      setStep(next);
      if (progress >= count) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [durationMs, playing, playbackRun, canRun, customScene, sceneStart, applyStep, setStep]);

  // ── Animated playback (push one notation step at a time) ──
  useEffect(() => {
    if (!playing || customScene || durationMs || !ready) return;
    let cancelled = false;
    let timer: number | null = null;
    const advance = () => {
      if (cancelled) return;
      const world = worldRef.current;
      const moves = movesRef.current;
      const s = stepRef.current;
      if (!world || s >= moves.length) {
        setPlaying(false);
        return;
      }
      const move = moves[s];
      if (!adapterRef.current.pushMove(world, move)) {
        setPlaying(false);
        return;
      }
      setStep(s + 1);
      const delay = adapterRef.current.playbackDelayMs?.(move) ?? PLAY_INTERVAL_MS;
      timer = window.setTimeout(advance, Math.max(16, delay));
    };
    timer = window.setTimeout(advance, PLAY_INTERVAL_MS);
    return () => {
      cancelled = true;
      if (timer != null) window.clearTimeout(timer);
    };
  }, [playing, playbackRun, setStep, customScene, ready, durationMs]);

  // ── Expose imperative handle for caret-driven scrubbing / list-driven playback ──
  useEffect(() => {
    if (!playerRef) return;
    const { kind } = adapterRef.current;
    const handle: ReconPlayerHandle = {
      __kind: kind,
      subscribeStep: listener => {
        stepListeners.current.add(listener);
        listener(stepRef.current <= sceneStart ? 0 : Math.ceil(stepRef.current));
        return () => { stepListeners.current.delete(listener); };
      },
      jumpToMoveCount: (n: number, autoplay = false) => {
        jumpToStep(n);
        if (autoplay && !userPausedRef.current) {
          setPlaybackRun(run => run + 1);
          setPlaying(n < movesRef.current.length);
        }
      },
      play,
    };
    playerRef.current = handle;
    return () => { if (playerRef.current?.__kind === kind) playerRef.current = null; };
  }, [playerRef, jumpToStep, play, sceneStart]);

  return (
    <div className={`recon-player${fillPane ? ' recon-player--fill' : ''}`}>
      {renderScene ? <div className="recon-player-canvas">
        {renderScene({ position: scenePosition, playing: playing && !durationMs, playbackRun, onReady: setSceneReady, onAdvance: (pos, running) => {
          setStep(pos + sceneStart);
          setPlaying(running);
        } })}
      </div> : <div ref={hostRef} className="recon-player-canvas" role={ariaLabel ? 'img' : undefined} aria-label={ariaLabel}>
        {(adapter.faceHints ?? adapter.backView) && <div ref={backFrameRef} className="recon-player-backview"
          style={backViewAnchorRef
            ? { visibility: adapter.backView ? undefined : 'hidden' }
            : { display: adapter.backView ? undefined : 'none' }}
          aria-hidden />}
        {hideControls && total > 0 && (
          <ReconPlayOverlay
            playing={playing}
            onToggle={togglePlay}
          />
        )}
      </div>}
      {!hideControls && (
      <div className="recon-player-controls">
        <PlaybackBar layout={fillPane ? 'wide' : 'compact'}
          step={scenePosition}
          continuous={customScene || !!durationMs}
          segmentEnds={sceneStart ? segmentEnds?.map(end => end - sceneStart) : segmentEnds}
          segmentCounts={segmentCounts}
          total={Math.max(0, total - sceneStart)}
          playing={playing}
          onScrub={n => jumpToStep(n + sceneStart)}
          onSkipStart={() => jumpToStep(sceneStart)}
          onStepBack={() => jumpToStep(Math.ceil(scenePosition) - 1 + sceneStart)}
          onTogglePlay={togglePlay}
          onStepForward={() => jumpToStep(Math.floor(scenePosition) + 1 + sceneStart)}
          onSkipEnd={() => jumpToStep(total)}
          leading={<>{fullscreenButton}{leadingControls}</>}
          trailing={trailingControls}
          labels={{ scrub: 'Scrub solution', ...controlLabels }}
        />
      </div>
      )}
    </div>
  );
}
