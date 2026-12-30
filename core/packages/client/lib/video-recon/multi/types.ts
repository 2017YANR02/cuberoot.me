import type { VideoImageTransform } from '@cuberoot/timer-ui/video/image-tools';
import type { SourceCrop } from '../engine/source-crop';
import type { PuzzleId } from './geometry';

/** One physical puzzle per clip. Multi-blind uses one selection per cube. */
export const VIDEO_EVENTS = [
  '333', '222', '444', '555', '666', '777', '333bf', '333fm', '333oh',
  'minx', 'pyram', 'skewb', 'sq1', '444bf', '555bf', '333mbf', 'fto',
] as const;
export type VideoEvent = typeof VIDEO_EVENTS[number];
export function videoPuzzle(event: VideoEvent): PuzzleId {
  switch (event) {
    case '333bf': case '333fm': case '333oh': case '333mbf': return '333';
    case '444bf': return '444';
    case '555bf': return '555';
    default: return event;
  }
}
export interface MultiReviewRequest {
  file: File;
  event: VideoEvent;
  scramble: string;
  /** Original video times in seconds. */
  start: number;
  end: number;
  crop?: SourceCrop;
  transform?: VideoImageTransform;
}
export interface MultiProgress {
  phase: 'decoding' | 'tracking' | 'searching' | 'verifying';
  fraction: number;
  frames: number;
}
export const MULTI_ISSUES = ['invalid-scramble', 'no-puzzle', 'no-motion', 'no-finish', 'ambiguous',
  'inconsistent', 'insufficient', 'decode', 'limit', 'engine'] as const;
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
export interface MultiResult {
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
export interface PixelFrame {
  width: number;
  height: number;
  /** Source time in seconds. */
  time: number;
  /** Row-major RGBA bytes. */
  data: Uint8ClampedArray;
}
