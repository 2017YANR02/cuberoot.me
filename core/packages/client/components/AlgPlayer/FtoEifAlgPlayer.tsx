'use client';

import { PlaybackSuspended } from './PlaybackSuspended';
import { forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Mesh, MeshPhongMaterial, type Material } from 'three';
import { FTO_EIF_FACE_KEYS, ftoEifPieceMask, type FtoEifStickerKey } from '@cuberoot/shared/fto-notation';
import { FM_FIXED_COLOR, FM_IGNORED } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import type FtoCube from '@cuberoot/puzzle-render-core/engine/fto/FtoCube';
import type { SimMount } from '@/components/sim-embed/mountSimWorld';
import SimStage from '@/components/sim-embed/SimStage';
import { useT } from '@/hooks/useT';
import { FTO_TOP_VIEW, ftoStagePalette, invertFtoEifAlgorithm } from '@/lib/fto-eif-image';
import type FtoTwister from '@/app/[lang]/sim/engine/fto/FtoTwister';
import { invertFtoAnimationMoves } from '@/app/[lang]/sim/engine/fto/ftoAnimation';
import { EIF_TO_ENGINE_FACE, parseFtoEifMoveGroups } from '@/app/[lang]/sim/engine/fto/ftoEifMoves';
import type { AlgPlayerControlMode, AlgPlayerHandle, AlgPlayerInteractionMode } from './AlgPlayer';
import AlgPlaybackControls from './AlgPlaybackControls';
import { insertPreviewSetupCuts, resolvePreviewStepTransition, resolvePreviewTiming, type FtoPieceFocus, type PreviewSetupCut } from './player-setup';
import { createStepSeekPlayer } from './step-seek-player';
import './alg-sim-player.css';

type PlayerMount = Pick<SimMount, 'world' | 'invalidate' | 'dispose'> & { renderer?: SimMount['renderer'] };
const LOOP_PAUSE_MS = 900;

// The front normals in engine space are F = (0, -1, 0) and L =
// (-sqrt(2/3), -1/3, -sqrt(2)/3). Align them to the flat recognition diagrams.
// L2C looks along the bisector of F and D to show both centres.
const stageViews: Record<string, typeof FTO_TOP_VIEW> = {
  lbt: { x: -Math.acos(-Math.sqrt(8) / 3), y: -Math.PI / 3, z: 0 },
  l2c: { x: -Math.PI / 2 - Math.acos(1 / Math.sqrt(3)), y: 0, z: 0 },
  '1lp': FTO_TOP_VIEW, tcp: FTO_TOP_VIEW, '1l3t': FTO_TOP_VIEW,
};
const stickersByPieceType = { corners: 4, edges: 2, centers: 1 };
const eifCapFaces = (['U', 'F', 'R', 'L', 'D', 'Bl', 'Br', 'B'] as const).map(face => EIF_TO_ENGINE_FACE[face]);

function engineCapMask(sticker: FtoEifStickerKey) {
  const eifMask = ftoEifPieceMask(sticker);
  return eifCapFaces.reduce<number>((mask, face, index) => (eifMask & (1 << index)) ? mask | (1 << face) : mask, 0);
}

export const createFtoSeekPlayer = createStepSeekPlayer;

async function preloadFtoPlayerEngine() {
  const [embed, interaction, timingMod, viewControls] = await Promise.all([
    import('@/components/sim-embed/mountSimWorld'),
    import('@/components/sim-embed/attachEmbeddedSimInteraction'),
    import('@/app/[lang]/sim/engine/tweenTiming'),
    import('@/app/[lang]/sim/engine/viewControls'),
  ]);
  return {
    mountSimWorld: embed.mountSimWorld,
    attachEmbeddedSimInteraction: interaction.attachEmbeddedSimInteraction,
    timing: timingMod.timing,
    resetSceneView: viewControls.resetSceneView,
  };
}

const FtoEifAlgPlayer = forwardRef<AlgPlayerHandle, {
  set?: string;
  alg: string;
  setup?: string;
  setupCuts?: readonly PreviewSetupCut[];
  startSolved?: boolean;
  autoPlay?: boolean;
  playRequest?: number;
  loop?: boolean;
  controlMode?: AlgPlayerControlMode;
  interactionMode?: AlgPlayerInteractionMode;
  onUserMove?: (move: string) => void;
  onStepChange?: (step: number) => void;
  onReady?: () => void;
  /** Only after continuous playback finishes, never on a manual seek or step. */
  onPlaybackEnd?: () => void;
  stepMarkers?: readonly number[];
  pauseAfterSteps?: readonly number[];
  pauseAtStart?: boolean;
  sectionPauseMs?: number | ((step: number) => number);
  sceneRot?: { x: number; y: number; z: number };
  maxFramingEdge?: number;
  moveDurationMs?: number;
  size?: number;
  fillPane?: boolean;
  squareStage?: boolean;
  stageOverlay?: ReactNode;
  pieceFocus?: FtoPieceFocus;
  focusStickers?: readonly FtoEifStickerKey[];
}>(function FtoEifAlgPlayer({
  set,
  alg,
  setup,
  setupCuts,
  startSolved = false,
  autoPlay = false,
  playRequest = 0,
  loop = false,
  controlMode = 'full',
  interactionMode = 'view',
  onUserMove,
  onStepChange,
  onPlaybackEnd,
  onReady,
  stepMarkers,
  pauseAfterSteps,
  pauseAtStart,
  sectionPauseMs,
  sceneRot = set ? stageViews[set] : undefined,
  maxFramingEdge,
  moveDurationMs = 320,
  size = 260,
  fillPane = false, squareStage,
  stageOverlay,
  pieceFocus,
  focusStickers,
}, ref) {
  const t = useT();
  const setupAlg = useMemo(
    () => startSolved ? '' : setup?.trim() || invertFtoEifAlgorithm(alg),
    [alg, setup, startSolved],
  );
  const parsedAlg = useMemo(() => parseFtoEifMoveGroups(alg), [alg]);
  const { moves, scenes } = useMemo(() => {
    const initial = { start: 0, setup: setupAlg };
    const timeline = insertPreviewSetupCuts(parsedAlg.groups, setupCuts ?? [], []);
    return {
      moves: timeline.moves,
      scenes: [initial, ...timeline.scenes].map(scene => ({
        ...scene, parsed: parseFtoEifMoveGroups(scene.setup),
      })),
    };
  }, [parsedAlg.groups, setupCuts, setupAlg]);
  const invalid = useMemo(
    () => [...new Set([...scenes.flatMap(scene => scene.parsed.invalid), ...parsedAlg.invalid])],
    [parsedAlg.invalid, scenes],
  );
  const previewTiming = resolvePreviewTiming(moveDurationMs);
  const [step, setStep] = useState(0);
  const suspended = useContext(PlaybackSuspended);
  const [playRequested, setPlaying] = useState(false);
  const playing = playRequested && !suspended;
  const [replayRequest, setReplayRequest] = useState(0);
  const [readyMount, setReadyMount] = useState<PlayerMount | null>(null);
  const ready = readyMount !== null;
  const stepRef = useRef(step);
  stepRef.current = step;
  const onStepChangeRef = useRef(onStepChange);
  onStepChangeRef.current = onStepChange;
  useEffect(() => { onStepChangeRef.current?.(step); }, [step]);
  const [moveRequest, setMoveRequest] = useState<{ index: number } | null>(null);
  const instantStepRef = useRef<number | null>(null);
  const mountRef = useRef<PlayerMount | null>(null);
  const resetViewRef = useRef<(() => void) | null>(null);
  const onUserMoveRef = useRef(onUserMove);
  onUserMoveRef.current = onUserMove;
  const lastRef = useRef<{ setupAlg: string; step: number; sceneStart: number } | null>(null);

  const jumpToStep = useCallback((next: number) => {
    const target = Math.max(0, Math.min(moves.length, next));
    if (target === stepRef.current) return;
    instantStepRef.current = target;
    stepRef.current = target;
    setStep(target);
  }, [moves.length]);
  const stepBack = useCallback(() => {
    instantStepRef.current = null;
    setStep(current => {
      const next = Math.max(0, current - 1);
      stepRef.current = next;
      return next;
    });
  }, []);
  const stepForward = useCallback(() => {
    instantStepRef.current = null;
    setStep(current => {
      const next = Math.min(moves.length, current + 1);
      stepRef.current = next;
      return next;
    });
  }, [moves.length]);
  const seekPlayer = useMemo(
    () => createFtoSeekPlayer(moves.length, jumpToStep),
    [moves.length, jumpToStep],
  );
  useImperativeHandle(ref, () => ({
    getPlayer: () => seekPlayer,
    seekStep: next => {
      setPlaying(false);
      jumpToStep(next);
    },
    playMove: index => {
      if (!ready || !moves[index]?.length) return;
      setPlaying(false);
      instantStepRef.current = null;
      stepRef.current = index + 1;
      setStep(index + 1);
      setMoveRequest({ index });
    },
    getSceneRotation: () => {
      const rotation = mountRef.current?.world.scene.rotation;
      return rotation && { x: rotation.x, y: rotation.y, z: rotation.z };
    },
  }), [seekPlayer, jumpToStep, ready, moves]);

  useEffect(() => {
    jumpToStep(0);
    setPlaying(false);
  }, [setupAlg, alg, setupCuts, jumpToStep]);

  useEffect(() => {
    if (!ready || !autoPlay || moves.length === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    jumpToStep(0);
    setPlaying(true);
    setReplayRequest(request => request + 1);
  }, [ready, alg, autoPlay, playRequest, setupAlg, setupCuts, moves.length, jumpToStep]);

  const mount = useCallback(async (host: HTMLElement) => {
    const {
      mountSimWorld, attachEmbeddedSimInteraction, timing, resetSceneView,
    } = await preloadFtoPlayerEngine();
    let mounted: PlayerMount;
    try {
      mounted = mountSimWorld({ host, puzzle: 'fto', interactive: true, sceneRot, maxFramingEdge });
    } catch (error) {
      if (!/webgl|shaderprecisionformat|context lost|reading 'precision'/i.test(String(error))) throw error;
      const { mountFtoSchematic } = await import('./fto-schematic-player');
      mounted = mountFtoSchematic(host, sceneRot, maxFramingEdge);
    }
    mountRef.current = mounted;
    const world = mounted.world;
    resetViewRef.current = () => {
      if (sceneRot) {
        world.scene.rotation.set(sceneRot.x, sceneRot.y, sceneRot.z);
        world.scene.updateMatrix();
      } else {
        resetSceneView(world);
      }
      mounted.invalidate();
    };
    const detachInteraction = attachEmbeddedSimInteraction({
      world,
      dom: mounted.renderer?.domElement ?? host,
      mode: interactionMode,
      onUserMove: move => onUserMoveRef.current?.(move),
    });
    host.setAttribute('role', 'img');
    host.setAttribute('aria-label', t('FTO 公式动画', 'FTO algorithm animation'));

    const previousFrames = timing.frames;
    timing.frames = previewTiming.frames;
    return () => {
      timing.frames = previousFrames;
      detachInteraction();
      mounted.dispose();
      mountRef.current = null;
      resetViewRef.current = null;
      lastRef.current = null;
      instantStepRef.current = null;
    };
  }, [interactionMode, maxFramingEdge, previewTiming.frames, sceneRot, t]);

  useEffect(() => {
    const mounted = readyMount;
    const recolor = !!set && !!stageViews[set];
    if (!mounted || (!pieceFocus && !focusStickers && !recolor)) return;
    const cube = mounted.world.cube as FtoCube;
    const gray = new MeshPhongMaterial({ color: FM_FIXED_COLOR[FM_IGNORED] });
    const palette = ftoStagePalette(set);
    const paints = new Map<number, MeshPhongMaterial>();
    if (recolor) eifCapFaces.forEach((face, index) => {
      paints.set(face, new MeshPhongMaterial({ color: palette[FTO_EIF_FACE_KEYS[index]] }));
    });
    const originals = new Map<Mesh, Material[]>();
    const visible = focusStickers && new Set(focusStickers.map(engineCapMask));
    for (const piece of cube.pieces) {
      const show = pieceFocus ? piece.stickerFaces.length === stickersByPieceType[pieceFocus]
        : !visible || visible.has(piece.homeCapMask);
      if (show && !recolor) continue;
      piece.pivot.traverse(node => {
        if (!(node instanceof Mesh) || node.userData.simRole !== 'sticker' || !Array.isArray(node.material)) return;
        const paint = show ? paints.get(node.userData.ftoFace) : gray;
        if (!paint) return;
        originals.set(node, node.material);
        node.material = [paint, ...node.material.slice(1)];
      });
    }
    mounted.invalidate();
    return () => {
      for (const [mesh, material] of originals) mesh.material = material;
      gray.dispose();
      paints.forEach(paint => paint.dispose());
      if (mountRef.current === mounted) mounted.invalidate();
    };
  }, [focusStickers, pieceFocus, readyMount, set]);

  const resetView = useCallback(() => resetViewRef.current?.(), []);

  const handledMove = useRef<typeof moveRequest>(null);
  useEffect(() => {
    const mounted = mountRef.current;
    if (!mounted || !ready) return;
    const twister = mounted.world.cube.twister as FtoTwister;
    const scene = scenes.findLast(scene => scene.start <= step) ?? scenes[0];
    const last = lastRef.current;
    const instantSeek = instantStepRef.current === step || last?.sceneStart !== scene.start;
    instantStepRef.current = null;
    lastRef.current = { setupAlg: scene.setup, step, sceneStart: scene.start };

    const transition = resolvePreviewStepTransition(last, scene.setup, step, instantSeek, true);
    if (!mounted.renderer) {
      twister.setupMoves([...scene.parsed.groups.flat(), ...moves.slice(scene.start, step).flat()], scene.setup);
    } else if (moveRequest && moveRequest !== handledMove.current && step === moveRequest.index + 1) {
      handledMove.current = moveRequest;
      twister.setupMoves([...scene.parsed.groups.flat(), ...moves.slice(scene.start, moveRequest.index).flat()], scene.setup);
      twister.pushMoves(moves[moveRequest.index]);
    } else if (transition === 'forward') {
      twister.pushMoves(moves[step - 1]);
    } else if (transition === 'backward') {
      twister.pushMoves(invertFtoAnimationMoves(moves[step]));
    } else {
      twister.setupMoves([
        ...scene.parsed.groups.flat(),
        ...moves.slice(scene.start, step).flat(),
      ], scene.setup);
    }
    mounted.invalidate();
  }, [moves, ready, scenes, step, moveRequest]);

  const togglePlayback = useCallback(() => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (stepRef.current >= moves.length) jumpToStep(0);
    setPlaying(true);
  }, [jumpToStep, moves.length, playing]);
  const replay = useCallback(() => {
    jumpToStep(0);
    setPlaying(true);
    setReplayRequest(request => request + 1);
  }, [jumpToStep]);

  useEffect(() => {
    if (!playing) return;
    const atEnd = step >= moves.length;
    if (atEnd && !loop && !onPlaybackEnd) {
      setPlaying(false);
      return;
    }
    const physicalTurnCount = moves[step - 1]?.length ?? 0;
    const delay = atEnd
      ? physicalTurnCount * previewTiming.stepMs + LOOP_PAUSE_MS
      : step === 0
        ? Math.min(previewTiming.stepMs, 260)
        : physicalTurnCount * previewTiming.stepMs;
    const readingPause = (!atEnd && (step > 0 || pauseAtStart) && pauseAfterSteps?.includes(step))
      ? typeof sectionPauseMs === 'function' ? sectionPauseMs(step) : sectionPauseMs ?? 0
      : 0;
    const timer = setTimeout(
      () => {
        if (!atEnd) stepForward();
        else if (loop) jumpToStep(0);
        else {
          setPlaying(false);
          onPlaybackEnd?.();
        }
      },
      delay + readingPause,
    );
    return () => clearTimeout(timer);
  }, [jumpToStep, loop, onPlaybackEnd, moves, pauseAfterSteps, pauseAtStart, playing, previewTiming.stepMs, replayRequest, sectionPauseMs, step, stepForward]);

  return (
    <div className={`alg-sim-player${fillPane ? ' is-fill' : ''}`} style={{ '--alg-player-size': `${size}px` } as CSSProperties}>
      <SimStage square={squareStage}
        size={size}
        mount={mount}
        onReady={() => { setReadyMount(mountRef.current); onReady?.(); }}
        onResetView={controlMode === 'none' ? resetView : undefined}
        busyLabel={t('正在加载 FTO', 'Loading the FTO')}
      >{squareStage && stageOverlay}</SimStage>
      {!squareStage && stageOverlay}
      {invalid.length > 0 && (
        <p className="fto-eif-player-error" role="alert">
          {t('不支持的 EIF 记号', 'Unsupported EIF notation')}: {invalid.join(' ')}
        </p>
      )}
      {controlMode === 'replay' ? (
        <AlgPlaybackControls
          mode="replay"
          count={moves.length}
          onReplay={replay}
          onResetView={resetView}
        />
      ) : controlMode === 'full' ? (
        <AlgPlaybackControls
          step={step}
          count={moves.length}
          playing={playing}
          stepMarkers={stepMarkers}
          onScrub={next => { if (onPlaybackEnd) setPlaying(false); jumpToStep(next); }}
          onStepBack={() => { if (onPlaybackEnd) setPlaying(false); stepBack(); }}
          onTogglePlay={togglePlayback}
          onStepForward={() => { if (onPlaybackEnd) setPlaying(false); stepForward(); }}
          onResetView={resetView}
        />
      ) : null}
    </div>
  );
});

export default FtoEifAlgPlayer;
