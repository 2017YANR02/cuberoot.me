'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { RotateCcw } from '@app-foundation/icons/lucide';
import { COLORS, STICKER_GAP_DEFAULT } from '@cuberoot/puzzle-render-core/engine/define';
import { useT } from '@/hooks/useT';
import { reviewIndex } from '@/lib/video-recon/engine/frame-review';
import { camera } from '@/lib/video-recon/multi/camera-fit';
import { applyTurn, EMPTY, playTurns, type PuzzleGeometry, type Spin, type Turn, type Vec3 } from '@/lib/video-recon/multi/geometry';
import { puzzleGeometry } from '@/lib/video-recon/multi/puzzles';
import { dot, facing, project, rotate } from '@/lib/video-recon/multi/projection';
import { isSq1SolvedPose, sq1GripAfter, sq1ReplayPoint } from '@/lib/video-recon/multi/sq1-grip';
import type { MultiResult } from '@/lib/video-recon/multi/types';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';

const FourPlayback = dynamic(() => import('./FourPlayback'), { ssr: false });

interface Replay {
  puzzle: PuzzleGeometry;
  frames: { state: Uint8Array; start: number; end: number; turn: Turn; grip?: number }[];
  radius: number;
  views: { timestamp: number; yaw: number; pitch: number; roll: number; perspective: number }[];
}

function solvedPose(puzzle: PuzzleGeometry, state: Uint8Array) {
  // A Square-1 flip changes which half of the middle layer occupies a slot.
  if (puzzle.id === 'sq1') return isSq1SolvedPose(puzzle, state);
  const faceColors = new Map<number, number>();
  for (let i = 0; i < state.length; i++) {
    const face = puzzle.solved[i];
    if ((face === EMPTY) !== (state[i] === EMPTY)) return false;
    if (faceColors.has(face) && faceColors.get(face) !== state[i]) return false;
    faceColors.set(face, state[i]);
  }
  return true;
}

// Use the detector's own layer axes and notation, including FTO, Square-1
// slots and non-WCA Megaminx face labels. Keep the user's orbit as an offset
// from the nearest fitted view, even when the source changes orientation.
function prepareReplay(result: MultiResult): Replay | undefined {
  const segment = result.status === 'partial' ? result.segment : undefined;
  if (!result.moves.length || result.status === 'failed' || result.status === 'partial' && !segment) return;
  try {
    const model = puzzleGeometry(result.puzzle);
    // Fitting a known opening can identify a different reference orientation
    // for the sticker colours. Recolour this replay, never the cached model.
    const order = result.diagnostics?.paletteOrder;
    const puzzle = Array.isArray(order) && order.length === model.palette.length && model.palette.every((_, index) => order.includes(index))
      ? { ...model, palette: order.map(index => model.palette[index]) } : model;
    const turns = new Map(puzzle.turns.map(turn => [turn.token, turn]));
    const setup = [segment?.setup ?? result.scramble, result.initialGrip].filter(Boolean).join(' ');
    const opening = puzzle.parse(setup);
    let state = playTurns(puzzle, opening);
    let grip = puzzle.id === 'sq1' ? sq1GripAfter(opening) : undefined;
    // A complete four-layer path can span a brief obstruction. The notation
    // marks these moves for review. Check the full geometry before rendering.
    const reviewable = result.puzzle === '444' && !segment &&
      (result.status === 'matched' || result.status === 'inferred');
    const frames: Replay['frames'] = [];
    for (const { token, start, end, uncertain } of result.moves) {
      const turn = turns.get(token);
      if ((uncertain && !reviewable) || !turn || !Number.isFinite(start) || !Number.isFinite(end) ||
        start < (frames.at(-1)?.start ?? 0) || end < start) return;
      if (segment && (start < segment.start - .001 || end > segment.end + .001)) return;
      frames.push({ state, start, end, turn, grip });
      state = applyTurn(state, turn);
      if (grip !== undefined) grip = sq1GripAfter([token], grip);
    }
    // Suppress misleading animation when notation and geometry disagree.
    if (segment?.kind !== 'prefix' && !solvedPose(puzzle, state)) return;
    const radius = Math.max(...puzzle.slots.flatMap(slot => slot.vertices.map(vertex => Math.hypot(...vertex))));
    const views = (result.diagnostics?.track ?? []).flatMap(({ time, pose, fit }) => {
      const [, , , yaw, pitch, roll, perspective] = pose;
      if (fit < .32 || ![time, yaw, pitch, roll, perspective].every(Number.isFinite)) return [];
      return [{ timestamp: time, yaw, pitch, roll, perspective }];
    });
    return { puzzle, frames, radius, views };
  } catch {
    // An unsupported rotation must not break the original video and log.
    return;
  }
}

const initialView = { yaw: 0, pitch: 0 };
const fallback = { yaw: .42, pitch: .53, roll: 0, perspective: .08 };
type Orbit = typeof initialView;

function draw(canvas: HTMLCanvasElement, replay: Replay, orbit: Orbit, time: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { puzzle, frames, radius } = replay;
  const frame = frames.findLast(row => row.start <= time) ?? frames[0];
  const progress = time < frame.start ? 0 : time >= frame.end ? 1 : (time - frame.start) / (frame.end - frame.start);
  const view = replay.views[reviewIndex(replay.views, time)] ?? fallback;
  const pose = camera({
    x: canvas.width / 2, y: canvas.height / 2, scale: canvas.height * .465 / radius,
    perspective: Math.min(.3 / radius, Math.max(0, view.perspective)),
    yaw: view.yaw + orbit.yaw, pitch: view.pitch + orbit.pitch, roll: view.roll,
  });
  const moving = new Map<number, Spin>();
  if (progress > 0) for (const spin of frame.turn.spins) for (const i of spin.slots) moving.set(i, spin);
  const faces = [];
  for (let i = 0; i < puzzle.slots.length; i++) {
    if (frame.state[i] === EMPTY) continue;
    const slot = puzzle.slots[i];
    const spin = moving.get(i);
    const point = (v: Vec3) => frame.grip !== undefined
      ? sq1ReplayPoint(v, frame.grip, frame.turn, spin, progress)
      : spin ? rotate(v, spin.axis, spin.radians * progress) : v;
    const center = point(slot.center), normal = point(slot.normal);
    if (facing(pose, center, normal) <= 0) continue;
    const polygon = slot.vertices.map(v => project(pose, point(v)));
    const path = new Path2D();
    const corner = polygon.length === 4 ? .12 : .055;
    polygon.forEach(([x, y], j) => {
      const [px, py] = polygon[(j + polygon.length - 1) % polygon.length];
      const [nx, ny] = polygon[(j + 1) % polygon.length];
      const ax = x + (px - x) * corner, ay = y + (py - y) * corner;
      if (j === 0) path.moveTo(ax, ay);
      else path.lineTo(ax, ay);
      path.quadraticCurveTo(x, y, x + (nx - x) * corner, y + (ny - y) * corner);
    });
    path.closePath();
    faces.push({ path, depth: dot(pose.toward, center), color: '#' + puzzle.palette[frame.state[i]],
      brightness: .88 + .12 * Math.max(0, dot(normal, pose.up)) });
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLORS.Core;
  const order = Number(puzzle.id[0]);
  ctx.lineWidth = 2 + pose.scale * STICKER_GAP_DEFAULT * (order ? 3 / order : .5);
  faces.sort((a, b) => a.depth - b.depth);
  for (const face of faces) {
    ctx.fillStyle = COLORS.Core;
    ctx.stroke(face.path);
    ctx.fill(face.path);
    ctx.fillStyle = face.color;
    ctx.globalAlpha = face.brightness;
    ctx.fill(face.path);
    ctx.globalAlpha = 1;
  }
}

export default function PuzzlePlayback({ result, position, playing, readTime, replayIndex }: {
  result: MultiResult; position: number; playing: boolean; readTime: VideoWorkspace['readReviewPlaybackTime']; replayIndex?: number;
}) {
  const t = useT();
  const replay = useMemo(() => prepareReplay(result), [result]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; view: Orbit }>(undefined);
  const [orbit, setOrbit] = useState(initialView);
  // The first video frame at or after a turn's end may already show part
  // of the next turn. Hold the model at this turn's boundary during a replay.
  const pinned = replayIndex === undefined ? undefined : result.moves[replayIndex];
  const pausedAt = playing ? undefined : pinned ? Math.min(position, pinned.end) : position;
  const segment = result.status === 'partial' ? result.segment : undefined;
  const outside = !pinned && segment && (position < segment.start - .001 || position > segment.end + .001);
  useEffect(() => {
    const node = canvas.current;
    if (!node || !replay || outside) return;
    if (pausedAt !== undefined) {
      draw(node, replay, orbit, pausedAt);
      return;
    }
    let request: number;
    const tick = (now: number) => {
      const time = readTime(now);
      draw(node, replay, orbit, pinned ? Math.min(time, pinned.end) : time);
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [replay, orbit, pausedAt, readTime, outside, pinned]);
  if (!replay) return null;
  const label = segment ? t('片段回放', 'Segment replay') : t('候选解法回放', 'Proposed solution replay');
  if (result.event === '444') return <FourPlayback result={result} label={label}
    position={position} playing={playing} readTime={readTime} replayIndex={replayIndex} outside={!!outside} />;
  return <figure className="video-puzzle-playback">
    {outside && <span className="video-recon-muted">{t('当前位置不在已识别片段内', 'Outside the reconstructed segment')}</span>}
    <canvas hidden={outside} ref={canvas} width={640} height={480} aria-label={label}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, view: orbit };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (start?.id !== event.pointerId) return;
        setOrbit({
          yaw: start.view.yaw + (event.clientX - start.x) * .012,
          pitch: Math.max(-1.5, Math.min(1.5, start.view.pitch + (event.clientY - start.y) * .012)),
        });
      }}
      onLostPointerCapture={() => { drag.current = undefined; }} />
    <figcaption hidden={outside} className="video-recon-actions">
      <span className="video-recon-muted">{label}</span>
      <button type="button" className="btn-secondary" onClick={() => setOrbit(initialView)}>
        <RotateCcw size={15} aria-hidden />{t('重置视角', 'Reset view')}
      </button>
    </figcaption>
  </figure>;
}
