import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type RefObject } from 'react';
import type { AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { resolveSimMoveDurationScale, resolveSimPreviewMoves } from '@/components/AlgPlayer/player-setup';
import { sideTurn } from '../lbl/alg-cues';
import { SIDE_VIEW_PAUSE_MS, SIDE_VIEW_TURN_MS } from '../lbl/schedule-demo-play';

const moveDurationMs = 720;
export const twoByTwoWalkthroughViews = {
  R: { x: Math.PI / 6, y: -Math.PI / 6, z: 0 },
  L: { x: Math.PI / 6, y: Math.PI / 6, z: 0 },
};

type Side = keyof typeof twoByTwoWalkthroughViews;
type View = typeof twoByTwoWalkthroughViews[Side];
type SideChange = { view: View; rotationMs: number };
export type WalkthroughObservationFrame = { step: number; elapsed: number; reducedMotion: boolean; baseView: View };

function planSideViews(alg: string, openingSide: Side) {
  const turns = resolveSimPreviewMoves('2x2', alg);
  const quarterTurnMs = moveDurationMs / resolveSimMoveDurationScale('2x2', turns[0] ?? '');
  let side = openingSide;
  const views = [twoByTwoWalkthroughViews[side]];
  const changes = new Map<number, SideChange>();
  turns.forEach((turn, index) => {
    const next = sideTurn(turn);
    if (next && next !== side) {
      const precedingTurn = turns[index - 1] ?? '';
      const rotationMs = /^y(?:2)?'?$/.test(precedingTurn)
        ? quarterTurnMs * resolveSimMoveDurationScale('2x2', precedingTurn) : 0;
      const view = twoByTwoWalkthroughViews[next];
      changes.set(index, { view, rotationMs });
      // The simulator reports the destination step as soon as its y turn starts.
      if (rotationMs) views[index] = view;
      side = next;
    }
    views.push(twoByTwoWalkthroughViews[side]);
  });
  return { views, changes };
}

export function easeWalkthroughView(progress: number) {
  return progress * progress * (3 - 2 * progress);
}

export function interpolateWalkthroughView(from: View, to: View, progress: number): View {
  if (progress <= 0) return from;
  if (progress >= 1) return to;
  const yaw = to.y - from.y;
  return {
    x: from.x + (to.x - from.x) * progress,
    y: from.y + Math.atan2(Math.sin(yaw), Math.cos(yaw)) * progress,
    z: 0,
  };
}

const sideViewPause = (change: SideChange | undefined) => change && !change.rotationMs ? SIDE_VIEW_PAUSE_MS : 0;

export default function useTwoByTwoWalkthroughView({
  player, alg, step, sequenceKey, openingSide = 'R', pauses, pauseMs, observationFrame, onObservationEnd, heldView,
}: {
  player: RefObject<AlgPlayerHandle | null>;
  alg: string;
  step: number;
  sequenceKey: string;
  openingSide?: Side;
  pauses: readonly number[];
  pauseMs: number | ((step: number) => number);
  observationFrame?: (frame: WalkthroughObservationFrame) => View | undefined;
  onObservationEnd?: () => void;
  heldView?: View;
}) {
  const { views, changes } = useMemo(() => planSideViews(alg, openingSide), [alg, openingSide]);
  const [sectionPause, setSectionPause] = useState<{ step: number; key: string } | null>(null);
  const pause = sectionPause?.key === sequenceKey ? sectionPause.step : null;
  const previousStep = useRef({ step: 0, key: sequenceKey });
  const sceneView = useRef(views[0]);
  const showView = useCallback((handle: AlgPlayerHandle | null, view: View) => {
    sceneView.current = view;
    handle?.setSceneRotation?.(view);
  }, []);
  const onSectionPauseChange = useCallback((step: number | null) => {
    setSectionPause(current => step === null
      ? current?.key === sequenceKey ? null : current
      : { step, key: sequenceKey });
  }, [sequenceKey]);
  const pauseAfterSteps = useMemo(() => {
    const stops = new Set(pauses);
    for (const step of changes.keys()) {
      if (step > 0) stops.add(step);
    }
    return [...stops];
  }, [pauses, changes]);
  const basePause = useCallback((step: number) => !pauses.includes(step) ? 0
    : typeof pauseMs === 'function' ? pauseMs(step) : pauseMs, [pauses, pauseMs]);
  const sectionPauseMs = useCallback((step: number) => {
    const change = changes.get(step);
    // Keep y and y2 boundaries until the turn settles, then continue immediately.
    return basePause(step) + sideViewPause(change) || (change?.rotationMs ? 1 : 0);
  }, [basePause, changes]);

  const renderObservation = useEffectEvent((frame: WalkthroughObservationFrame) => observationFrame?.(frame));
  const endObservation = useEffectEvent(() => onObservationEnd?.());
  const hasObservation = !!observationFrame;
  useEffect(() => {
    if (pause === null || heldView) return;
    const change = changes.get(pause);
    const viewPause = sideViewPause(change);
    const duration = basePause(pause);
    let observing = hasObservation && duration > 0;
    if (!observing && !viewPause) return;
    const handle = player.current;
    const baseView = views[pause] ?? views[0];
    const nextView = change?.view ?? baseView;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started = performance.now();
    let frame = 0;
    let observationView = false;
    const finishObservation = () => {
      if (!observing) return;
      observing = false;
      endObservation();
    };
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - started);
      if (elapsed >= duration) {
        if (!viewPause) return;
        finishObservation();
        const progress = reducedMotion ? 1 : Math.min(1, (elapsed - duration) / SIDE_VIEW_TURN_MS);
        showView(handle, interpolateWalkthroughView(baseView, nextView, easeWalkthroughView(progress)));
        if (progress < 1) frame = requestAnimationFrame(tick);
        return;
      }
      if (observing) {
        const view = renderObservation({ step: pause, elapsed, reducedMotion, baseView });
        if (view || observationView) showView(handle, view ?? baseView);
        observationView = !!view;
      }
      frame = requestAnimationFrame(tick);
    };
    tick(started);
    return () => {
      cancelAnimationFrame(frame);
      finishObservation();
      if (observationView || viewPause) showView(handle, nextView);
    };
  }, [pause, views, changes, showView, basePause, hasObservation, player, heldView]);

  useEffect(() => {
    const previous = previousStep.current;
    previousStep.current = { step, key: sequenceKey };
    const handle = player.current;
    const change = changes.get(step);
    const turning = handle?.isUserMovePending?.(false);
    // Seeks land on settled states, so frame the next move when it changes sides.
    const target = heldView ?? (step > 0 && !turning ? change?.view : undefined) ?? views[step] ?? views[0];
    if (sceneView.current === target) return;
    const rotationMs = !heldView && previous.key === sequenceKey && step === previous.step + 1 && turning ? change?.rotationMs : 0;
    if (!rotationMs || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      showView(handle, target);
      return;
    }
    const from = sceneView.current;
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / rotationMs);
      showView(handle, interpolateWalkthroughView(from, target, easeWalkthroughView(progress)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [step, sequenceKey, views, changes, showView, player, heldView]);

  return { sceneRot: views[0], moveDurationMs, pauseAfterSteps, sectionPauseMs, onSectionPauseChange };
}
