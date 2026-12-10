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
type CalloutCopy = { message: Text; position?: CalloutPosition };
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
export type Phase = {
  /** Start a new scene at this state before playing its first move. */
  setup?: string;
  stickerPaint?: StickerPaint;
  moves: string | readonly string[];
  title: Text;
  note: Text;
  showAlg?: boolean;
  ftoPieceFocus?: FtoPieceFocus;
  ftoFocusStickers?: readonly FtoEifStickerKey[];
  callout?: StickerCallout & { afterTurn?: boolean };
  beforeTurnCallouts?: readonly (StickerCallout | PieceSlotCallout)[];
  stageTitle?: { label: Text; colors?: readonly [CubeFace, CubeFace]; summary?: Text; revealCenters?: readonly string[]; showOnCube?: boolean };
  centerPreview?: { from: string; to: string; result: StickerCallout };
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
  setupCutFadeFocus?: PieceFocus;
  phases: readonly Phase[];
  sceneRot?: SceneRotation;
  result?: Text;
};

export const algOf = (moves: Phase['moves']) => typeof moves === 'string' ? moves : moves.join(' ');
