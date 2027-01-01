import type { VideoImageTransform } from '@cuberoot/timer-ui/video/image-tools';
import type { SourceCrop } from '../engine/source-crop';
import type { PuzzleId } from './geometry';
import type { CameraPose } from './projection';

/** One physical puzzle per clip. Multi-blind uses one selection per cube. */
export const VIDEO_EVENTS = [
  '333', '222', '444', '555', '666', '777', '333bf', '333fm', '333oh',
  'minx', 'pyram', 'skewb', 'sq1', '444bf', '555bf', '333mbf', 'fto',
] as const;
export type VideoEvent = typeof VIDEO_EVENTS[number];
/** Only these events can open a registered large-cube replay. */
export function reviewCubeEvent(event: VideoEvent | undefined) {
  switch (event) {
    case '444': return '4x4' as const;
    case '555': return '5x5' as const;
    case '666': return '6x6' as const;
    case '777': return '7x7' as const;
  }
}
/** Browser tracking is available on 2x2 too. Do not widen the native replay API. */
export function hasCubePreview(event: VideoEvent | undefined) {
  return event === '222' || !!reviewCubeEvent(event);
}
export function videoPuzzle(event: VideoEvent): PuzzleId {
  switch (event) {
    case '333bf': case '333fm': case '333oh': case '333mbf': return '333';
    case '444bf': return '444';
    case '555bf': return '555';
    default: return event;
  }
}
/** Bound the loopback HTTP header. The browser worker accepts larger lists. */
export const MAX_LOCAL_EXCLUSIONS = 64;
export interface MultiReviewRequest {
  file: File;
  event: VideoEvent;
  scramble: string;
  /** Measured duration, if available, for finding the active interval. */
  officialSeconds?: number;
  /** Original video times in seconds. */
  start: number;
  end: number;
  /** Only automatic boundaries may use nearby frames to stabilize the camera. */
  autoTrimmed?: boolean;
  crop?: SourceCrop;
  /** Fixed regions of the uncropped video, before any user flips or rotation. */
  exclusions?: SourceCrop[];
  /** Display dimensions after the movie's own rotation, before any user edits. */
  sourceSize?: { width: number; height: number };
  transform?: VideoImageTransform;
}
/** Temporary visual evidence, separate from a verified reconstruction.
 * Camera centre and scale are relative to the 160px square thumbnail. */
export interface CubePreview {
  candidate?: boolean;
  time: number;
  frame?: number;
  reverse: boolean;
  pose: CameraPose;
  state: string;
  token?: string;
  angle?: number;
  pitch?: number;
  rgb: string;
}
export interface MultiProgress {
  /** Last completed search pass, independent of the throttled video preview. */
  search?: { lastCompleted: string; trackingFrames: number };
  /** Display-only sample of the selected area, before a reliable pose is available. */
  trackingFrame?: ImageData;
  preview?: CubePreview;
  localNxN?: true;
  localFour?: true;
  phase: 'decoding' | 'tracking' | 'searching' | 'verifying';
  fraction: number;
  frames: number;
}
export const MULTI_ISSUES = ['invalid-scramble', 'no-puzzle', 'no-motion', 'no-finish', 'ambiguous',
  'inconsistent', 'insufficient', 'decode', 'limit', 'timeout', 'engine', 'local-stop', 'local-limit', 'local-engine'] as const;
export type MultiIssue = typeof MULTI_ISSUES[number];
export interface VideoTurn {
  token: string;
  /** Original frame timestamps in seconds. */
  start: number;
  end: number;
  uncertain: boolean;
  /** A turn can become observable only after a later move. Its net
   * change is supported but the division and times are estimated. */
  inferredTiming?: true;
}
/** Raw observations for post-run comparison only. Never part of a solution. */
export interface FourFailureTrack {
  reverse: boolean;
  initial: string;
  frame: number;
  moves: [frame: number, token: string][];
}
export interface MultiResult {
  localFour?: true;
  localNxN?: 'standard' | 'camera' | 'timing' | 'reopen' | 'standard-wide' | 'edge' | 'motion' | 'gap' | 'deferred' | 'switches' | 'rotation' | 'paired' | 'grouped' | 'colour-grid' | 'pickup-roll' | 'pickup-alternate';
  /** Index within frameTimes. A nearest pair is a diagnostic, never a successful splice. */
  failure?: {
    search?: MultiProgress['search'];
    stage: string; frame?: number; lastFrame?: number; stickerErrors?: number;
    forward?: string; reverse?: string; candidates?: number; paths?: number;
    tracks?: FourFailureTrack[];
  };
  event: VideoEvent;
  puzzle: PuzzleId;
  status: 'matched' | 'inferred' | 'partial' | 'failed';
  issue?: MultiIssue;
  /** Entered scramble or an equivalent setup inferred from a solved ending. */
  scramble: string;
  /** Whole-puzzle reorientation after applying the scramble. */
  initialGrip?: string;
  /** Published single in seconds, when available for a recorded solve.
   * Display only. Never estimate a competition result from clip boundaries. */
  officialSeconds?: number;
  /** Saved experiments can include just one stage's run time. */
  savedReview?: true;
  /** Segmented text for a verified or saved replay. The timeline remains in moves. */
  solution?: string;
  /** A reference can solve a scramble without establishing a visual result. */
  referenceSource?: 'ai-assisted' | 'imported';
  referenceOnly?: true;
  /** A verified portion of a partial result. Times are in the source movie.
   * Never use the whole-solve scramble as the entry state for a suffix. */
  segment?: { kind: 'suffix' | 'prefix'; start: number; end: number; setup: string };
  /** Other independently tracked, disjoint portions of a partial result.
   * Each starts from its own setup. Never concatenate across an unseen gap. */
  additionalSegments?: {
    segment: NonNullable<MultiResult['segment']>;
    moves: VideoTurn[];
    initialGrip?: string;
    diagnostics?: MultiResult['diagnostics'];
  }[];
  moves: VideoTurn[];
  frames: number;
  /** Original presentation timestamps, in seconds. */
  frameTimes?: number[];
  elapsedMs: number;
  /** Fraction of sampled frames with usable visual evidence. */
  coverage: number;
  diagnostics?: {
    version: string;
    /** Optical reader output before mapping the notation to the solver's grip.
     * Each combined span contains inclusive zero-based source move indices. */
    playerView?: { version: number; sourceMoves: VideoTurn[]; combined: [number, number][] };
    width: number;
    height: number;
    /** Optional automatic preview framing. One normalized source rectangle per
     * frameTime, independent of the user's input crop and the stored video. */
    followCrops?: SourceCrop[];
    /** Recolour playback only. Index by canonical sticker colour. */
    paletteOrder?: number[];
    /** Optional equivalent notation after cancelling a visible correction.
     * Only the original timed actions belong on the video timeline. */
    reducedMoves?: string[];
    anchor: number;
    finishScore: number;
    /** Display-only frame, with the pose in solved colour coordinates. */
    finishView?: { time: number; pose: CameraPose; fit: number };
    track: { time: number; pose: [x: number, y: number, scale: number, yaw: number, pitch: number, roll: number, perspective: number]; fit: number; motion: number }[];
    intervals: { from: number; to: number; peak: number; margin?: number; fit?: number;
      gain?: number; historyGain?: number; token?: string }[];
    candidates: number;
    matchFraction?: number;
    /** Consecutive, independently recognised turns used to join two tracks. */
    overlap?: number;
    alternatives?: number;
    attempts?: { method: string; status: MultiResult['status']; issue?: MultiIssue; moves: number; ms: number }[];
  };
}
export function usesCubeReplay(result: MultiResult | undefined) {
  if (!result || !reviewCubeEvent(result.event)) return false;
  return result.event === '444' || !!result.savedReview ||
    !!(result.localNxN && result.status === 'matched' && !result.segment && result.solution);
}
/** A rotation changes the video viewpoint and keeps its timeline slot, but costs zero STM. */
export function isReplayRotation(token: string) {
  return /^[xyz]2?'?$/.test(token);
}
/** Also recognise older local exports which predate referenceSource. */
export function referenceSource(result: MultiResult) {
  if (result.referenceSource) return result.referenceSource;
  if (result.referenceOnly || result.diagnostics?.version === 'reference-backed-v1' ||
      ('reference' in result && (result.reference as { provenance?: string } | null)?.provenance === 'independent-reference'))
    return 'imported';
  return undefined;
}
export interface PixelFrame {
  width: number;
  height: number;
  /** Source time in seconds. */
  time: number;
  /** Row-major RGBA bytes. */
  data: Uint8ClampedArray;
}
