'use client';

import ReadingFit from '../../components/ReadingFit';

import TutorialCubeCallout from '../../components/TutorialCubeCallout';
import { AlgFormulaReadRow } from '@/components/AlgFormulaRow';
import { VisualCube } from '@/components/VisualCube';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Color } from 'three';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { resolvePreviewTiming, resolveSimPreviewMoves } from '@/components/AlgPlayer/player-setup';
import { FM_FIXED_COLOR, FM_IGNORED, stickeringMaskFn } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import ProgressSlider from '@/components/ProgressSlider';
import VideoControls from '../../components/VideoControls';
import VideoStage from '../components/VideoStage';
import TerminologySummary from '../components/TerminologySummary';
import NonstandardSummary from '../components/NonstandardSummary';
import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';
import { tr, T } from '@/i18n/tr';
import { orientedCubeFaceColors } from '@/lib/cube-orientation';
import type { CubeFace } from '@/lib/cube-colors';
import { nonstandardIntroScenes, NONSTANDARD_INTRO_EDGE_STICKERS, NONSTANDARD_INTRO_PAIR_STICKERS, TERMINOLOGY_OUTRO_MS, type NonstandardIntroScene } from '../data/nonstandard-intro';
import type { LocalizedText } from '../data/chapters';
import { f2lDiagramFacelets } from '../lib/cube-preview';
import './nonstandard-intro.css';

const frontRight = { x: Math.PI / 8, y: -Math.PI / 5, z: 0 };
const frontLeft = { ...frontRight, y: Math.PI / 7 };
function sceneYawAt(scene: NonstandardIntroScene, time: number): number {
  const turn = scene.viewTurn;
  if (!turn) return scene.viewYaw ?? 0;
  const t = Math.max(0, Math.min(1, (time - turn.start) / turn.duration));
  return turn.from + (turn.to - turn.from) * t * t * (3 - 2 * t);
}
function sceneInitialView(scene: NonstandardIntroScene) {
  if (scene.viewTurn || scene.viewYaw !== undefined) return { ...frontRight, y: frontRight.y + sceneYawAt(scene, 0) };
  return scene.leftView ? frontLeft : frontRight;
}
const SHOT_FADE_MS = 450;
const easeTransition = (t: number) => t * t * (3 - 2 * t);
const noHighlights: readonly string[] = [];
const pairMask = stickeringMaskFn(3, 'F2LPair')!;
const pairStickering = () => pairMask;
const edgeStickering = () => (initial: number, face: number) => initial === 20 ? FM_IGNORED : pairMask(initial, face);
const cornerStickering = () => (initial: number, face: number) => initial === 23 ? FM_IGNORED : pairMask(initial, face);
const crossMask = () => (initial: number, face: number) => initial === 20 || initial === 23 ? FM_IGNORED : pairMask(initial, face);

export default function NonstandardIntro({ orientation, edgeSetup = '', cornerSetup = '', onComplete, terminologyOnly = false, scenes: suppliedScenes, title, compactReference = false }: {
  orientation: string; edgeSetup?: string; cornerSetup?: string; onComplete?: (complete: boolean) => void; terminologyOnly?: boolean;
  scenes?: readonly NonstandardIntroScene[]; title?: LocalizedText; compactReference?: boolean;
}) {
  const scenes = useMemo(() => suppliedScenes ?? nonstandardIntroScenes(edgeSetup, cornerSetup, orientation, terminologyOnly),
    [suppliedScenes, edgeSetup, cornerSetup, orientation, terminologyOnly]);
  const recognition = !suppliedScenes && !terminologyOnly;
  const player = useRef<AlgPlayerHandle>(null);
  const [position, setPosition] = useState(0);
  const [playing, setPlayingState] = useState(true);
  const playingRef = useRef(true);
  const setPlaying = useCallback((value: boolean) => {
    playingRef.current = value;
    setPlayingState(value);
    player.current?.setAnimationPaused?.(!value);
  }, []);
  const [ready, setReady] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [sceneDone, setSceneDone] = useState(false);
  const [continuous, setContinuous] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [initialView, setInitialView] = useState(() => sceneInitialView(scenes[0]));
  const elapsedRef = useRef(0);
  const appliedMove = useRef(-1);
  const playerStep = useRef(0);
  const viewTilt = useRef(0);
  const viewYaw = useRef(0);
  const pendingTime = useRef<number | null>(null);
  const scrubbing = useRef(false);
  const resumeAfterScrub = useRef(false);
  const { offsets, shots } = useMemo(() => {
    const transitionInto = (shotIndex: number) => {
      const shot = scenes[shotIndex];
      if (shotIndex === 0 || !shot) return;
      if (shot.result || shot.fadePairTransition) return 'pieces';
      if (shot.comparisonSummary) return 'stage';
      if (!shot.continuePrevious) return 'cube';
    };
    const offsets = [0];
    const shots = scenes.map((shot, shotIndex) => {
      const enter = transitionInto(shotIndex);
      const exit = transitionInto(shotIndex + 1);
      const leadIn = enter ? SHOT_FADE_MS : 0;
      const moveCount = resolveSimPreviewMoves('3x3', shot.alg).length;
      const turnTime = resolvePreviewTiming(shot.moveDuration ?? 220).stepMs;
      const duration = leadIn + shot.duration + moveCount * turnTime + (exit ? SHOT_FADE_MS : 0);
      offsets.push(offsets[offsets.length - 1] + duration);
      return { enter, exit, leadIn, duration, moveCount, turnTime, moveStart: shot.moveStart ?? 500, moveInterval: (shot.moveGap ?? 100) + turnTime };
    });
    return { offsets, shots };
  }, [scenes]);
  const index = position;
  const finished = index === scenes.length - 1 && sceneDone;
  const scene = scenes[index];
  const { duration, enter, exit, leadIn, moveCount, moveStart, moveInterval, turnTime } = shots[index];
  const bodyTimeAt = useCallback((time: number) => {
    const local = Math.max(0, time - leadIn);
    const turns = Math.min(moveCount, Math.max(0, Math.floor((local - moveStart) / moveInterval) + 1));
    if (turns === 0) return local;
    // Teaching cues keep their authored timing between turns. The slider also counts the turns themselves.
    const lastTurnStart = moveStart + (turns - 1) * moveInterval;
    return local - (turns - 1) * turnTime - Math.min(turnTime, local - lastTurnStart);
  }, [leadIn, moveCount, moveStart, moveInterval, turnTime]);
  const shotTime = bodyTimeAt(elapsed);
  const fadeIn = enter && !reducedMotion ? easeTransition(Math.min(1, elapsed / leadIn)) : 1;
  const fadeOut = exit && !reducedMotion
    ? easeTransition(Math.max(0, Math.min(1, (duration - elapsed) / SHOT_FADE_MS)))
    : 1;
  const fadeFor = (part: typeof enter) => Math.min(enter === part ? fadeIn : 1, exit === part ? fadeOut : 1);
  const pieceFade = fadeFor('pieces');
  const stageFade = fadeFor('stage');
  const cubeFade = fadeFor('cube');
  const referenceFacelets = useMemo(() => scene.reference ? f2lDiagramFacelets(scene.reference.setup, orientation) : undefined,
    [scene.reference, orientation]);
  const outroStart = terminologyOnly && index === scenes.length - 1 ? scene.duration - TERMINOLOGY_OUTRO_MS : Infinity;
  const outroTime = Math.max(0, shotTime - outroStart);
  const sceneOpacity = reducedMotion ? Number(outroTime === 0) : 1 - Math.min(1, outroTime / 600);
  const summaryOpacity = reducedMotion ? Number(outroTime > 0) : Math.max(0, Math.min(1, (outroTime - 800) / 600));
  const beat = scene.beats?.findLast(item => shotTime >= item.at);
  const applyTime = useCallback((time: number) => {
    if (scene.comparisonSummary) {
      elapsedRef.current = time;
      setElapsed(time);
      setSceneDone(time >= duration);
      return;
    }
    const handle = player.current;
    const instance = handle?.getPlayer();
    if (!handle || !instance) return;
    const localTime = Math.max(0, time - leadIn);
    const completed = Math.min(moveCount, Math.max(0,
      Math.floor((localTime - moveStart) / moveInterval) + 1));
    instance.timestamp = completed;
    if (scene.viewTurn || scene.viewYaw !== undefined) {
      const yaw = sceneYawAt(scene, bodyTimeAt(time));
      handle.orbitView?.(yaw - viewYaw.current, 0);
      viewYaw.current = yaw;
    }
    appliedMove.current = completed - 1;
    playerStep.current = completed;
    elapsedRef.current = time;
    setElapsed(time);
    setSceneDone(time >= duration);
  }, [bodyTimeAt, duration, leadIn, moveCount, moveStart, moveInterval, scene]);
  const pairColors = useMemo(() => {
    if (!scene.flashPair && pieceFade === 1) return undefined;
    const colors = orientedCubeFaceColors(orientation);
    const visibility = pieceFade < 1 ? pieceFade : scene.fadeInPair && shotTime < 650 && !reducedMotion ? shotTime / 650 : reducedMotion ? 1
      : (1 + Math.cos((shotTime - (beat?.at ?? 0)) * Math.PI / 350)) / 2;
    return Object.fromEntries(NONSTANDARD_INTRO_PAIR_STICKERS.map(sticker => [sticker,
      new Color(FM_FIXED_COLOR[FM_IGNORED]!).lerp(new Color(colors[sticker[0] as CubeFace]),
        (beat?.hideCorner && ['D2', 'F8', 'R6'].includes(sticker)) || (beat?.hideEdge && NONSTANDARD_INTRO_EDGE_STICKERS.includes(sticker)) ? 0 : visibility).getStyle(),
    ]));
  }, [orientation, pieceFade, scene.flashPair, scene.fadeInPair, reducedMotion, shotTime, beat]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    update(); preference.addEventListener('change', update);
    if (preference.matches || document.hidden) setPlaying(false);
    const pauseHidden = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener('visibilitychange', pauseHidden);
    return () => { preference.removeEventListener('change', update); document.removeEventListener('visibilitychange', pauseHidden); };
  }, [setPlaying]);

  useEffect(() => { player.current?.setAnimationPaused?.(!playing || scrubbing.current); }, [playing, ready, generation]);

  useEffect(() => { onComplete?.(finished); }, [finished, onComplete]);
  useEffect(() => {
    setReady(false);
    // Keep the requested slider position while a cross-shot seek loads its cube.
    elapsedRef.current = pendingTime.current ?? 0; setElapsed(elapsedRef.current);
    appliedMove.current = -1; playerStep.current = 0;
    viewTilt.current = 0;
    viewYaw.current = sceneYawAt(scene, 0);
    // A static closing shot must also be seekable before its hidden player mounts.
    if (scene.comparisonSummary) {
      setReady(true);
      applyTime(pendingTime.current ?? 0);
      pendingTime.current = null;
      return;
    }
    let frame = 0;
    const check = () => {
      if (!player.current?.getPlayer() || player.current.isUserMovePending?.()) {
        frame = requestAnimationFrame(check); return;
      }
      setReady(true);
      if (pendingTime.current !== null) {
        applyTime(pendingTime.current);
        pendingTime.current = null;
      }
    };
    frame = requestAnimationFrame(check);
    return () => cancelAnimationFrame(frame);
  }, [index, orientation, generation, applyTime]);

  useEffect(() => {
    if (!ready || !playing || sceneDone) return;
    let frame = 0, last = performance.now(), lastRendered = elapsedRef.current;
    const tick = (now: number) => {
      const delta = Math.min(now - last, 100); last = now;
      if (document.hidden) { setPlaying(false); return; }
      // Keep turn requests sequential while the transport counts the animation time.
      const pending = !scene.comparisonSummary && (player.current?.isUserMovePending?.()
        || (appliedMove.current >= 0 && playerStep.current !== appliedMove.current + 1));
      elapsedRef.current = Math.min(duration, elapsedRef.current + delta);
      const bodyTime = bodyTimeAt(elapsedRef.current);
      if (scene.viewTurn || scene.revealLeft) {
        const yaw = scene.viewTurn ? sceneYawAt(scene, bodyTime)
          : (frontLeft.y - frontRight.y) * easeTransition(Math.max(0, Math.min(1, (bodyTime - 600) / 2000)));
        player.current?.orbitView?.(yaw - viewYaw.current, 0);
        viewYaw.current = yaw;
      }
      if (scene.showBottom) {
        const ease = (value: number) => easeTransition(Math.max(0, Math.min(1, value)));
        // Negative pitch brings the D face into view; return before advancing.
        const tilt = -(scene.bottomTilt ?? 1.5) * (ease((bodyTime - 1400) / 1000) - ease((bodyTime - 4300) / 1000));
        player.current?.orbitView?.(0, tilt - viewTilt.current);
        viewTilt.current = tilt;
      }
      const nextMove = appliedMove.current + 1;
      if (!pending && nextMove < moveCount && elapsedRef.current >= leadIn + moveStart + nextMove * moveInterval) {
        appliedMove.current = nextMove;
        player.current?.playMove?.(nextMove);
      } else if (!pending && nextMove >= moveCount && elapsedRef.current >= duration) {
        setElapsed(duration);
        setSceneDone(true);
        if (index === scenes.length - 1) setPlaying(false);
        return;
      }
      if (elapsedRef.current - lastRendered >= (scene.flashPair || bodyTime >= outroStart ? 16 : 32)) {
        lastRendered = elapsedRef.current; setElapsed(lastRendered);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, playing, sceneDone, scene, moveCount, outroStart, index, scenes.length, setPlaying, duration, leadIn, moveStart, moveInterval, bodyTimeAt]);

  useEffect(() => {
    if (!playing || !sceneDone || finished || scrubbing.current) return;
    const target = index + 1;
    const next = scenes[target];
    const keepPlayer = shots[target].enter === 'pieces' || next.continuePrevious === true;
    setContinuous(keepPlayer);
    setReady(false);
    setSceneDone(false);
    setPosition(target);
    elapsedRef.current = 0;
    setElapsed(0);
    if (!keepPlayer) {
      setInitialView(sceneInitialView(next));
      setGeneration(value => value + 1);
    } else if (!!scene.leftView !== !!next.leftView) {
      player.current?.orbitView?.(next.leftView ? frontLeft.y - frontRight.y : frontRight.y - frontLeft.y, 0);
    }
  }, [playing, sceneDone, finished, index, scene, scenes, shots]);

  const seekTime = (time: number) => {
    setPlaying(false);
    const target = Math.max(0, offsets.slice(0, -1).findLastIndex(offset => offset <= time));
    const localTime = time - offsets[target];
    if (target === index && ready) {
      applyTime(localTime);
      return;
    }
    pendingTime.current = localTime;
    setElapsed(localTime);
    setSceneDone(false);
    if (target === index) return;
    setReady(false);
    setContinuous(false);
    setInitialView(sceneInitialView(scenes[target]));
    setPosition(target);
    setGeneration(value => value + 1);
  };
  const replay = () => {
    seekTime(0);
    pendingTime.current = 0;
    setPlaying(true);
    setReady(false);
    setContinuous(false);
    setInitialView(sceneInitialView(scenes[0]));
    setGeneration(value => value + 1);
  };
  const emphasis = beat?.highlight ?? scene.highlight;
  const pulse = beat ? beat.pulse : true;
  const highlights = scene.flashPair ? noHighlights : !pulse || reducedMotion || Math.floor((shotTime - (beat?.at ?? 0)) / 900) % 2 === 0 ? emphasis : noHighlights;
  const captionLines = tr(beat?.caption ?? scene.caption).split('\n');
  const captionStart = beat?.at ?? 0;
  const captionEnd = scene.beats?.find(item => item.at > captionStart)?.at ?? scene.duration;
  const compactCaption = captionLines[Math.min(captionLines.length - 1, Math.floor(Math.max(0, shotTime - captionStart) / Math.max(1, captionEnd - captionStart) * captionLines.length))];
  const comparisonCue = ready && pieceFade === 1 && shotTime >= (scene.bubbleAt ?? 0) && scene.bubble
    ? tr(scene.bubble)
    : null;
  const showResult = ready && cubeFade === 1 && (scene.result ? shotTime >= 1000 : Boolean(beat?.label));
  const resultCue = scene.result ? <>
      <div className="f2l-concept-signal" aria-hidden="true"><TrainingFeedbackOverlay
        kind={scene.result === 'standard' ? 'correct' : 'wrong'} correctLabel="" wrongLabel="" /></div>
      {scene.result === 'standard' ? <T zh="标态" en="Standard" /> : <T zh="非标" en="Non-standard" />}
  </> : beat?.label && tr(beat.label);
  const videoClass = compactReference ? ' f2l-treatment-video' : recognition ? ' f2l-recognition-video' : '';
  return <section className={`f2l-concept-video${videoClass}`} data-playing={playing} data-continuous={continuous} aria-label={tr(title ?? (terminologyOnly
    ? { zh: '术语介绍', en: 'Terminology' }
    : { zh: '标态与非标概念演示', en: 'Standard and non-standard cases: concept demonstration' }))}>
    <VideoStage>
    <div className="f2l-concept-scene f2l-terminology-stage" data-tutorial-mode="timeline" data-tutorial-layout={scene.comparisonSummary || summaryOpacity > 0 ? 'E' : scene.reference ? 'C' : scene.displayAlg ? 'B' : 'A'} data-summary={!!scene.comparisonSummary} style={{ opacity: stageFade }}>
      <div className="f2l-cube f2l-concept-cube" style={{ opacity: sceneOpacity * cubeFade }} aria-hidden={sceneOpacity === 0}
        data-visible={ready || continuous} data-bubble-target={scene.bubbleTarget}><AlgPlayer key={`${orientation}:${generation}`} ref={player} puzzle="3x3" engine="sim" set="f2l-tutorial"
        setup={scene.setup} startSolved={!scene.setup.trim()} alg={scene.alg} orientation={orientation} sceneRot={initialView}
        stickerColorOverrides={pairColors}
        highlightedStickers={highlights} stickeringAtStep={scene.hidePair || scene.crossOnly ? crossMask : beat?.hideCorner ? edgeStickering : beat?.hideEdge ? cornerStickering : pairStickering}
        onStepChange={step => { playerStep.current = step; }}
        moveDurationMs={scene.moveDuration ?? 220} controlMode="none" hideResetView interactionMode="none" fillPane />
        {comparisonCue && <TutorialCubeCallout key={`cue:${index}`}
          className="f2l-concept-comparison" player={player}
          targetStickers={scene.bubbleTarget === 'edge' ? NONSTANDARD_INTRO_EDGE_STICKERS : emphasis} role="status">{comparisonCue}</TutorialCubeCallout>}
        {showResult && <TutorialCubeCallout key={`result:${index}`}
          className="f2l-concept-result" anchorY={beat?.label ? .35 : .5} player={player} targetStickers={emphasis} role="status">
          {resultCue}
        </TutorialCubeCallout>}
      </div>
      <div className={`f2l-concept-caption${!scene.displayAlg && !scene.reference ? ' tutorial-single-caption' : ''}`} style={{ opacity: sceneOpacity }} aria-hidden={sceneOpacity === 0} aria-live="polite" aria-atomic="true"><ReadingFit pane>
        <div className="f2l-concept-explanation">
          <p key={tr(beat?.caption ?? scene.caption)} className="f2l-concept-line"><span className="f2l-shot-full-caption">{tr(beat?.caption ?? scene.caption)}</span><span className="f2l-shot-compact-caption">{compactCaption}</span></p>
          {scene.displayAlg && <code>{scene.displayAlg}</code>}
        </div>
        {scene.reference && referenceFacelets && <figure className="f2l-concept-reference" data-site-surface="panel">
          <VisualCube local view="iso" size={120} faceletColors={referenceFacelets} alt={tr(scene.reference.label)} />
          <figcaption>
            <strong>{tr(scene.reference.label)}</strong>
            {scene.reference.alg && <AlgFormulaReadRow>{scene.reference.segments
              ? scene.reference.segments.map((segment, part, segments) => <span key={part} className="f2l-reference-segment"
                data-active={scene.activeReferenceSegment === part && pieceFade === 1 && !sceneDone}>
                ({segment}){part < segments.length - 1 ? ' ' : ''}
              </span>)
              : scene.reference.alg}</AlgFormulaReadRow>}
          </figcaption>
        </figure>}
      </ReadingFit></div>
      {scene.comparisonSummary && <div className="f2l-treatment-summary-pane">
        <NonstandardSummary rows={scene.comparisonSummary} orientation={orientation} caption={scene.caption} />
      </div>}
      {summaryOpacity > 0 && <div className="tutorial-video-reading" data-tutorial-layout="E"><ReadingFit><div className="f2l-terminology-summary" style={{ opacity: summaryOpacity }} role="status">
        <TerminologySummary orientation={orientation} />
      </div></ReadingFit></div>}
    </div>
    </VideoStage>
    <div className="f2l-intro-progress">
      <ProgressSlider value={offsets[index] + elapsed} max={offsets[offsets.length - 1]} keyboardStep={500}
        onChange={seekTime}
        onInteractionStart={() => {
          if (scrubbing.current) return;
          resumeAfterScrub.current = !finished && playingRef.current;
          scrubbing.current = true; setPlaying(false);
        }}
        onInteractionEnd={() => {
          scrubbing.current = false;
          setPlaying(resumeAfterScrub.current && !finished);
        }}
        formatValue={value => tr({ zh: `${(value / 1000).toFixed(1)} 秒`, en: `${(value / 1000).toFixed(1)} seconds` })}
        ariaLabel={tr({ zh: '概念演示播放进度', en: 'Concept demonstration progress' })} />
      <VideoControls playing={playing && !finished}
        onTogglePlay={() => { if (finished) replay(); else setPlaying(!playingRef.current); }} onReplay={replay} />
    </div>
  </section>;
}
