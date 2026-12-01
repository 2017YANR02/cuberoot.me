import { useMemo, type ReactNode } from 'react';
import { Check } from '@app-foundation/icons/lucide';
import { VC_FACE_LETTER } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { dimFaceletColor, FM_FIXED_COLOR, FM_IGNORED } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import type { SimLogState } from '@cuberoot/shared/timer/sim-log';
import type { Quat } from '@cuberoot/shared/smart-cube/orientation';
import AlgPlayer from '@/components/AlgPlayer/AlgPlayer';
import { T, tr } from '@/i18n/tr';
import { CUBE_FILL } from '@/lib/cube-colors';
import { LBL_INITIAL_VIEW } from '../content';
import type { LblLessonStageId } from '../lesson-runs';
import { lessonSolvedMiddleEdgeStickers, PRACTICE_BOTTOM_EDGE_STICKERS, PRACTICE_BOTTOM_LAYER_STICKERS, PRACTICE_MIDDLE_EDGE_STICKERS } from './lesson-guide';

const phases = [
  { id: 'prepare', label: { zh: '准备', en: 'Prepare' } },
  { id: 'practice', label: { zh: '练习', en: 'Practice' } },
  { id: 'complete', label: { zh: '完成', en: 'Complete' } },
] as const;

const grayPracticeStickers: Partial<Record<LblLessonStageId, readonly string[]>> = {
  daisy: PRACTICE_BOTTOM_EDGE_STICKERS,
  cross: PRACTICE_BOTTOM_EDGE_STICKERS,
  corners: PRACTICE_BOTTOM_LAYER_STICKERS,
  middle: [...PRACTICE_BOTTOM_LAYER_STICKERS, ...PRACTICE_MIDDLE_EDGE_STICKERS],
};

export function supportsGrayUnrelatedStickers(stage: LblLessonStageId): boolean {
  return Boolean(grayPracticeStickers[stage]);
}

export function PracticeWorkspace({ phase, visual, actions, children }: {
  phase: (typeof phases)[number]['id'];
  visual: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const current = phases.findIndex(step => step.id === phase);
  return <section className="lbl-smart-workspace" data-site-surface="panel" data-phase={phase}>
    <ol className="lbl-smart-progress" aria-label={tr({ zh: '练习进度', en: 'Practice progress' })}>
      {phases.map((step, index) => <li key={step.id} aria-current={index === current ? 'step' : undefined}
        data-status={index < current || phase === 'complete' ? 'complete' : index === current ? 'current' : 'pending'}>
        <span className="lbl-smart-progress-mark" aria-hidden="true">{(index < current || phase === 'complete') && <Check size={11} strokeWidth={3} />}</span>
        {tr(step.label)}
      </li>)}
    </ol>
    <div className="lbl-smart-flow">
      <div className="lbl-smart-visual">{visual}</div>
      <div className="lbl-smart-instruction">
        <div className="lbl-smart-copy">{children}</div>
        {actions && <div className="lbl-smart-actions">{actions}</div>}
      </div>
    </div>
  </section>;
}

export function practiceStickerColors(targetStickers?: readonly string[], grayUnrelatedStage?: LblLessonStageId,
  deviceFacelets?: string): Readonly<Record<string, string>> | undefined {
  const targets = new Set(targetStickers);
  const grayKeep = grayUnrelatedStage === 'middle' && targets.size
    ? PRACTICE_BOTTOM_LAYER_STICKERS
    : grayUnrelatedStage && grayPracticeStickers[grayUnrelatedStage];
  if (!targets.size && !grayKeep) return undefined;
  const related = grayKeep && new Set(grayKeep);
  const solvedMiddle = grayUnrelatedStage === 'middle' && targets.size && deviceFacelets
    ? new Set(lessonSolvedMiddleEdgeStickers(deviceFacelets)) : undefined;
  const gray = FM_FIXED_COLOR[FM_IGNORED]!;
  const grayColor = targets.size ? dimFaceletColor(gray) : gray;
  const overrides: Record<string, string> = {};
  for (const face of VC_FACE_LETTER) {
    const dim = dimFaceletColor(CUBE_FILL[face]);
    for (let index = 0; index < 9; index++) {
      const sticker = face + index;
      if (targets.has(sticker)) continue;
      if (related && index !== 4 && !related.has(sticker) && !solvedMiddle?.has(sticker)) overrides[sticker] = grayColor;
      else if (targets.size) overrides[sticker] = dim;
    }
  }
  return overrides;
}

export function PracticeCube({ position, liveOrientation, targetStickers, grayUnrelatedStage, deviceFacelets, moveHint, recovery, moveHintStyle }: {
  position?: SimLogState;
  liveOrientation?: { current: Quat | null };
  targetStickers?: readonly string[];
  grayUnrelatedStage?: LblLessonStageId;
  deviceFacelets?: string;
  moveHint?: string;
  moveHintStyle?: 'orbit';
  recovery?: boolean;
}) {
  const stickerColorOverrides = useMemo(() => practiceStickerColors(targetStickers, grayUnrelatedStage, deviceFacelets),
    [targetStickers, grayUnrelatedStage, deviceFacelets]);
  if (!position) return <span className="lbl-smart-sync" role="status"><T zh="正在同步魔方状态…" en="Syncing cube state…" /></span>;
  return <AlgPlayer puzzle="3x3" engine="sim" set="" alg="" controlMode="none" sceneRot={LBL_INITIAL_VIEW}
    livePosition={position} liveOrientation={liveOrientation}
    stickerColorOverrides={stickerColorOverrides} interactionMode="none" moveHint={moveHint}
    moveHintRecovery={recovery} moveHintStyle={moveHintStyle} fillPane hideResetView />;
}
