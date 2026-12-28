import { replayRing, ringAngle, ringFraction, type RingStage } from '@cuberoot/timer-ui/reconstruct/timeline-model';
import { facePermFor, normalizeSolve, type CubeFace } from '@cuberoot/shared/timer/reconstruct/orient';
import { CUBE_COLOR_LETTER_FOR_FACE } from '@cuberoot/puzzle-render-core/support/cube-colors';
import type { Solve } from '@cuberoot/shared/timer/types';
import { encodeReplayPayload } from '@cuberoot/shared/timer/replay-encode';
import {
  playbackEndMs, playbackFrame, playbackMoveDurationTicks, playbackSeek, playbackTrack, rawPlaybackTarget,
  rawRecapMoveRows, reconstructionSummary, shouldAutoRecap,
} from '@cuberoot/shared/timer/reconstruct/recap';
import { sliceReconstruction } from '@cuberoot/shared/timer/reconstruct/slice';
import { detectSolveMethod, walkMethod } from '@cuberoot/shared/timer/reconstruct/method-walk';
import { methodById, type MethodId } from '@cuberoot/shared/timer/reconstruct/methods';
import { computeStepMetrics } from '@cuberoot/shared/timer/reconstruct/step-metrics';
import { STAGE_SEGMENT_EVENTS } from '@cuberoot/shared/timer/reconstruct/stage-segments';
import { detectWastedWork } from '@cuberoot/shared/timer/reconstruct/error-detect';
import { computeF2lSlots } from '@cuberoot/shared/timer/reconstruct/f2l-slots';
import { getMiniProgramLocale, type MiniProgramLocale } from './i18n';
import { nativeTimerPreview } from './native-timer-preview';
import { nativeTimerGyroPlayback } from './native-timer-gyro';
import { miniProgramApi } from './platform';

export { shouldAutoRecap };

// Keep the static SVG out of the frame payload. The native layer only moves the cursor.
function ringImage(ring: ReturnType<typeof replayRing>, layer: 'preview' | 'd') {
  const bars = ring.paths.map(p => `<path fill="${p.fill}" d="${p[layer]}"/>`).join('');
  const captions = ring.labels.map(({ text, transform }) =>
    `<text transform="${transform}" text-anchor="middle" dy="4" font-size="13">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-200 -200 400 400" width="800" height="800" fill="#888888"><path d="${ring.rails.join(' ')}"/><g stroke="#888888" stroke-width=".65" stroke-opacity=".5">${bars}</g>${captions}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

/** Native projection of the same raw encoder track shown in the timer report. */
export function createNativeTimerRecap(
  solve: Solve,
  language: MiniProgramLocale = getMiniProgramLocale(),
  preferredMethod?: MethodId,
) {
  const raw = solve.moves;
  if (!raw?.length) return null;

  const { moves } = playbackTrack(raw, undefined, false);
  const gyro = nativeTimerGyroPlayback(solve.gyro, solve.device?.model);
  const endMs = playbackEndMs(moves, raw);
  const metrics = STAGE_SEGMENT_EVENTS.has(solve.event) ? computeStepMetrics(solve.scramble, raw, solve.timeMs) : null;
  const method = metrics ? preferredMethod ?? detectSolveMethod(solve.scramble, raw, solve.timeMs) : null;
  const walk = method && method !== 'cfop' ? walkMethod(method, solve.scramble, raw, solve.timeMs) : null;
  const definition = method ? methodById(method) : null;
  const segments = metrics?.segments;
  const cfopEnds = [segments?.crossEndIdx, segments?.f2lEndIdx, segments?.ollEndIdx, segments?.solvedEndIdx];
  const stages = (walk?.stages ?? metrics?.steps ?? []).map((step, index) => {
    const stage = definition?.stages[index];
    const endIndex = 'endIdx' in step ? step.endIdx : cfopEnds[index] ?? null;
    return { ...step, key: stage?.key ?? String(index), label: stage?.[language] ?? '', endIndex };
  });
  const slots = method === 'cfop' && segments ? computeF2lSlots(solve.scramble, raw, solve.timeMs, segments) : null;
  const ringStages: RingStage[] = [];
  const perm = slots && facePermFor(normalizeSolve(solve.scramble, raw).rotation);
  const sticker = (side: string) => {
    const face = perm && (Object.keys(perm) as CubeFace[]).find(face => perm[face] === side);
    return face ? CUBE_COLOR_LETTER_FOR_FACE[face] : '';
  };
  let fromMs = 0;
  function append(kind: string, label: string, index: number | null, comment?: string) {
    const toMs = index === null ? undefined : moves[index]?.ts;
    if (toMs === undefined || toMs <= fromMs) return;
    ringStages.push({ kind, label, comment, fromMs, toMs });
    fromMs = toMs;
  }
  for (const stage of stages) {
    if (stage.key === 'f2l' && slots) {
      for (const pair of slots.slots) {
        append('f2l', 'F' + pair.order, pair.endIdx, [...pair.slot].map(sticker).join(''));
      }
    }
    append(stage.key, stage.label, stage.endIndex, stage.key === 'cross' && perm ? sticker('D') + ' cross' : undefined);
  }
  const artwork = replayRing(ringStages, raw, endMs, method === 'cfop');
  // Schedule lightweight spokes against the same native clock as the needle.
  const ring = {
    preview: ringImage(artwork, 'preview'), played: ringImage(artwork, 'd'),
    bars: artwork.bars.map(({ start, mid, width, height, fills }) => ({
      at: Math.round(start * endMs), angle: ringAngle(mid), height: height / 4,
      width: width * 354 * Math.PI / 180 * (150 + height / 2) / 4,
      fill: fills.length === 1 ? fills[0] : `linear-gradient(to top,${fills[0]} 50%,${fills[1]} 50%)`,
    })),
  };
  const slices = sliceReconstruction(raw, solve.timeMs, solve.bld?.memoMs);
  const summary = reconstructionSummary(raw, solve.timeMs, null, walk?.totalExecutionMs ?? metrics?.totalExecutionMs ?? null, solve.bld?.memoMs);
  const waste = metrics ? detectWastedWork(solve.scramble, raw) : null;
  const wasted = new Set<number>();
  for (const span of waste?.spans ?? []) {
    for (let i = span.fromIdx; i <= span.toIdx; i++) wasted.add(i);
  }
  const rows = rawRecapMoveRows(raw, wasted).map(row => ({
    ...row, time: (row.ts / 1000).toFixed(2), gapTime: row.gap === null ? '—' : (row.gap / 1000).toFixed(2),
  }));
  const algorithm = raw.map(move => move.m).join(' ');
  const copyText = [solve.scramble, algorithm].filter(Boolean).join('\n\n');
  let renderedIndex = -1;
  let image = '';
  let setup = solve.scramble;
  function render(position: { index: number; timeMs: number }, playing = false, includeImage = true) {
    const { index, timeMs } = position;
    if (index !== renderedIndex) {
      renderedIndex = index;
      setup = [solve.scramble, ...moves.slice(0, index).map(move => move.m)].join(' ');
      image = includeImage ? nativeTimerPreview(solve.event, setup) : '';
    } else if (includeImage && !image) {
      image = nativeTimerPreview(solve.event, setup);
    }
    return { index, total: moves.length, timeMs, endMs, angle: ringAngle(timeMs / Math.max(1, endMs)), playing, image: includeImage ? image : '', move: moves[index - 1]?.m ?? '', setup };
  }
  return {
    ring, ringFraction, id: solve.id, scramble: solve.scramble, timeMs: solve.timeMs, inspectionMs: solve.inspectionMs ?? null,
    device: solve.device ?? null, method, rows, stages, slots, slices, summary, ...gyro,
    pickupMs: walk?.pickupMs ?? metrics?.pickupMs ?? null,
    putDownMs: walk ? walk.putDownMs : metrics?.putDownMs ?? null,
    endMs, total: moves.length, algorithm, copyText, verifiedText: solve.reconstruction?.join('\n') ?? '',
    moveAt(index: number, speed = 1) {
      const move = moves[index - 1];
      if (!move) return null;
      return { token: move.m, durationTicks: playbackMoveDurationTicks(moves, index, solve.timeMs, speed)! };
    },
    seek(index: number, includeImage = true) { return render(playbackSeek(moves, endMs, Math.trunc(index) || 0), false, includeImage); },
    seekRaw(index: number, timeMs?: number, includeImage = true) { return render(rawPlaybackTarget(moves, raw, index, timeMs), false, includeImage); },
    advance(timeMs: number, includeImage = true) {
      const frame = playbackFrame(moves, endMs, Math.max(0, timeMs));
      return render(frame, frame.playing, includeImage);
    },
    shareUrl() {
      const encodeBinary = typeof btoa === 'function'
        ? btoa
        : (value: string) => miniProgramApi().arrayBufferToBase64(Uint8Array.from(value, character => character.charCodeAt(0)).buffer);
      return `https://cuberoot.me${language === 'zh' ? '/zh' : ''}/timer?replay=${encodeReplayPayload(solve, encodeBinary)}`;
    },
  };
}

export type NativeTimerRecap = NonNullable<ReturnType<typeof createNativeTimerRecap>>;
