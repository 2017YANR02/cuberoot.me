import type { FtoEifStickerKey } from '@cuberoot/shared/fto-notation';
import type { FtoPieceFocus } from '@/components/AlgPlayer/player-setup';
import type { CubeFace } from '@/lib/cube-colors';

export type Text = { zh: string; en: string };
export type StickerPaintColor = CubeFace | 'gray';
export type StickerPaint = Readonly<Record<string, StickerPaintColor>>;
type SceneRotation = { x: number; y: number; z: number };
export type CalloutTail = 'top' | 'bottom' | 'left' | 'right';
/** Normalized tip position. Legacy drafts without a tail used the bubble center. */
export type CalloutPosition = { x: number; y: number; tail?: CalloutTail };
export type CueAnchor = { sceneId: string; kind: 'opening' | 'move' | 'pause' | 'scene'; move: number; fraction: number };
export type CueTiming = { start: CueAnchor; end: CueAnchor };
export type CalloutMark = { start: number; end: number; kind: 'bold' | 'formula' | 'accent' | 'blue' | 'green' };
export type CalloutCopy = {
  message: Text;
  position?: CalloutPosition;
  followSticker?: string;
  tone?: 'blue' | 'green';
  marks?: Partial<Record<keyof Text, CalloutMark[]>>;
  timing?: CueTiming;
};
type StickerCallout = CalloutCopy & { targetStickers: readonly string[] };
type PieceSlotCallout = CalloutCopy & { targetPieceSlots: readonly string[] };
export type PieceFocus = {
  centers?: 'all' | readonly string[];
  wings?: 'all' | readonly string[];
  corners?: 'all' | readonly string[];
  /** Current facelet slots at the start of the demonstration. Selects whole pieces. */
  at?: readonly string[];
  /** Keep the wing pairs present at this checkpoint colored through the whole sequence. */
  pairedWingsFrom?: string;
};
export type TeachingCue = {
  id: string;
  /** Boundaries measured in completed timeline items (moves and pauses). Equal endpoints mark a single settled position. */
  start: number;
  end: number;
  targetStickers: readonly string[];
  timing?: CueTiming;
} & ({ kind: 'highlight' } | ({ kind: 'callout'; holdMs?: number } & CalloutCopy));

export function cueRange(cue: TeachingCue, moveCount: number) {
  return { start: Math.min(cue.start, moveCount), end: Math.min(cue.end, moveCount) };
}

export function teachingCuesAt(cues: readonly TeachingCue[] | undefined, step: number, moveCount: number) {
  return (cues ?? []).filter(cue => {
    const { start, end } = cueRange(cue, moveCount);
    return start === end ? step === start : start <= step && step < end;
  });
}

/** An in-progress turn still occupies the interval between its two boundaries. */
export function visibleTeachingCues(cues: readonly TeachingCue[], position: number, settledPosition: number | undefined) {
  if (position === 0) return teachingCuesAt(cues, 0, Infinity);
  if (settledPosition === undefined || Math.abs(position - settledPosition) > 1) return [];
  return teachingCuesAt(cues, settledPosition, Infinity).filter(({ start, end }) =>
    start === end ? position === start : start <= position && position <= end);
}

export type ObservationPause = { beforeMove: number; durationMs: number };
export type LessonTimelineItem =
  | { kind: 'move'; move: string; moveIndex: number }
  | { kind: 'pause'; pause: ObservationPause };

/** Clamp pauses when the algorithm is shortened, keeping one pause at each move boundary. */
export function observationPausesAt(pauses: readonly ObservationPause[] | undefined, moveCount: number) {
  const byMove = new Map<number, ObservationPause>();
  for (const pause of pauses ?? []) {
    const beforeMove = Math.min(moveCount, pause.beforeMove);
    byMove.set(beforeMove, { ...pause, beforeMove });
  }
  return [...byMove.values()].sort((first, second) => first.beforeMove - second.beforeMove);
}

export function lessonTimeline(moves: readonly string[], pauses?: readonly ObservationPause[]) {
  const items: LessonTimelineItem[] = moves.map((move, moveIndex) => ({ kind: 'move', move, moveIndex }));
  for (const [offset, pause] of observationPausesAt(pauses, moves.length).entries()) {
    items.splice(pause.beforeMove + offset, 0, { kind: 'pause', pause });
  }
  return items;
}

export type DemoPause = { afterMove: number; durationMs: number; message: Text; targetStickers: string[] };

/** Optional alternative from this scene's starting position. */
export type Supplement = {
  label: Text;
  moves: string;
  note: Text;
  beforeTurnCallouts?: Phase['beforeTurnCallouts'];
  openingCalloutMs?: number;
  teachingCues?: readonly TeachingCue[];
  observationPauses?: readonly ObservationPause[];
  sceneRotBeforeTurn?: SceneRotation;
  /** Existing single-stop demos keep their original field in saved drafts. */
  pause?: DemoPause;
  pauses?: DemoPause[];
};

export type Phase = {
  supplement?: Supplement;
  id?: string;
  /** Start a new scene at this state before playing its first move. */
  setup?: string;
  stickerPaint?: StickerPaint;
  moves: string | readonly string[];
  title: Text;
  note: Text;
  showAlg?: boolean;
  teachingCues?: readonly TeachingCue[];
  observationPauses?: readonly ObservationPause[];
  ftoPieceFocus?: FtoPieceFocus;
  ftoFocusStickers?: readonly FtoEifStickerKey[];
  callout?: StickerCallout & { afterTurn?: boolean };
  beforeTurnCallouts?: readonly (StickerCallout | PieceSlotCallout)[];
  /** Reading time of each opening callout, including the center preview result. */
  openingCalloutMs?: number;
  stageTitle?: { label: Text; colors?: readonly [CubeFace, CubeFace]; summary?: Text; revealCenters?: readonly string[]; showOnCube?: boolean };
  centerPreview?: { from: string; to: string; result?: StickerCallout };
  sceneRotBeforeTurn?: SceneRotation;
  sceneRotAfterTurn?: SceneRotation;
  inspection?: { from: SceneRotation; note: Text };
  focus?: PieceFocus;
  revealFocus?: boolean;
};
export type Demo = {
  title: Text;
  intro: Text;
  setup: string;
  stickerPaint?: StickerPaint;
  focus: PieceFocus;
  ftoFocusStickers?: readonly FtoEifStickerKey[];
  /** Match the grip and face colours in the corresponding formula sheet. */
  ftoSet?: 'l2c' | 'lbt' | '1lp' | 'tcp' | '1l3t';
  setupCutFadeFocus?: PieceFocus;
  phases: readonly Phase[];
  previewSource?: { phases: readonly Phase[]; setup: string };
  sceneRot?: SceneRotation;
  result?: Text;
};

export const narrationFadeMs = 420;
export const calloutReadingMs = 4500;
export const stageTitleMs = 1300;
export const centerSwapMs = 2 * narrationFadeMs;
export const tutorialTurnMs = 720;

export const algOf = (moves: Phase['moves']) => typeof moves === 'string' ? moves : moves.join(' ');
