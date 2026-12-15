'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { AllFaces, Axis, CubeData, parseAlgorithm } from '@cuberoot/visualcube';
import { VisualCube } from '@/components/VisualCube';

type CubeProps = Partial<ComponentProps<typeof VisualCube>>;
type Motion =
  | { kind: 'roux' }
  | { kind: 'orbit'; yaw: number; tilt?: number }
  | { kind: 'solve' }
  | { kind: 'leadIn'; moves: string }
  | { kind: 'apply'; moves: string; returnsToStart?: boolean };

type Props = CubeProps & { motion?: Motion; delay?: number; duration?: number };

// In the projection, X points right, Y down, and Z away from the viewer.
const TURNS = {
  R: [Axis.X, 2, 1], L: [Axis.X, 0, -1],
  U: [Axis.Y, 0, 1], D: [Axis.Y, 2, -1],
  F: [Axis.Z, 0, 1], B: [Axis.Z, 2, -1],
} as const;

function ease(t: number) {
  return t * t * (3 - 2 * t);
}

function followStickers(indices: readonly number[], moves: string) {
  const cube = new CubeData(3);
  for (const move of parseAlgorithm(moves)) cube.turn(move);
  // CubeData's solved sticker IDs are one-based, outlines are zero-based.
  const stickers = AllFaces.flatMap(face => cube.faces[face]);
  return indices.map(index => stickers.indexOf(index + 1));
}

function pose(props: Props, progress: number): CubeProps {
  const { motion, algorithm, setup, outlinedFacelets } = props;
  if (!motion) return {};
  if (motion.kind === 'roux') {
    return { projection: { layerTurn: { axis: Axis.X, layer: 1, degrees: 45 + 90 * ease(progress) } } };
  }
  if (!progress) return {};
  if (motion.kind === 'orbit') {
    const t = ease(progress);
    return { viewportRotations: [[Axis.Y, 30 + motion.yaw * t], [Axis.X, -30 + (motion.tilt ?? 0) * t]] };
  }

  // At each boundary the simulator commits one move. Only the next turn is fractional.
  const sequence = motion.kind === 'solve' ? algorithm : motion.moves;
  if (!sequence) return {};
  const moves = sequence.split(' ');
  const step = progress * moves.length;
  const index = Math.floor(step);
  const move = moves[index];
  const completed = moves.slice(0, index).join(' ');
  const frame: CubeProps = {};
  if (motion.kind === 'apply') {
    frame.setup = [setup, completed].filter(Boolean).join(' ');
    if (outlinedFacelets && completed) frame.outlinedFacelets = followStickers(outlinedFacelets, completed);
  } else {
    const tail = motion.kind === 'leadIn' ? algorithm : '';
    frame.algorithm = [...moves.slice(index), tail].filter(Boolean).join(' ');
  }
  if (move) {
    const turn = TURNS[move[0] as keyof typeof TURNS];
    if (!turn) return frame;
    const [axis, layer, sign] = turn;
    const angle = move.endsWith('2') ? 180 : move.endsWith("'") ? -90 : 90;
    frame.projection = { layerTurn: { axis, layer, degrees: sign * angle * ease(step - index) } };
  }
  return frame;
}

// Keep motion local to one thumbnail. The surrounding link owns pointer and keyboard
// interaction, so the drawing never captures a click or interrupts a card drag.
export function LandingBentoCube({ duration = 560, delay = 0, view = 'iso', motion, ...props }: Props) {
  const host = useRef<HTMLSpanElement>(null);
  const [progress, setProgress] = useState(0);
  const kind = motion?.kind;
  const returnsToStart = motion?.kind === 'apply' && motion.returnsToStart;
  useEffect(() => {
    const link = host.current?.closest<HTMLAnchorElement>('a.landing-bento-card');
    if (!kind || !link) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let position = 0;
    let hovered = false;
    let focused = false;
    const update = () => {
      cancelAnimationFrame(frame);
      const target = hovered || focused ? 1 : 0;
      // Don't replay a completed round trip backwards on pointer leave.
      if (reduced.matches || link.closest('.is-editing') || (!target && (kind === 'leadIn' || (returnsToStart && position === 1)))) {
        position = 0;
        setProgress(0);
        return;
      }
      if (position === target) return;
      const start = performance.now() + (target && !position ? delay : 0);
      const from = position;
      const travelTime = target ? duration : Math.max(210, duration * 0.55);
      const tick = (now: number) => {
        const distance = Math.max(0, now - start) / travelTime;
        position = target ? Math.min(1, from + distance) : Math.max(0, from - distance);
        setProgress(position);
        if (position !== target) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const enter = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.buttons) return;
      hovered = true;
      update();
    };
    const leave = () => { hovered = false; update(); };
    const focus = () => { focused = link.matches(':focus-visible'); update(); };
    const blur = () => { focused = false; update(); };
    link.addEventListener('pointerenter', enter);
    link.addEventListener('pointerleave', leave);
    link.addEventListener('focus', focus);
    link.addEventListener('blur', blur);
    reduced.addEventListener('change', update);
    return () => {
      cancelAnimationFrame(frame);
      link.removeEventListener('pointerenter', enter);
      link.removeEventListener('pointerleave', leave);
      link.removeEventListener('focus', focus);
      link.removeEventListener('blur', blur);
      reduced.removeEventListener('change', update);
    };
  }, [kind, duration, delay, returnsToStart]);

  return (
    <span className="bento-cube" ref={host}>
      <VisualCube view={view} size={96} {...props} {...pose({ ...props, motion }, progress)} local loading="lazy" alt="" />
    </span>
  );
}
