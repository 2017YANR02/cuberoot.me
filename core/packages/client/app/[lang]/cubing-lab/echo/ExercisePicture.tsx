'use client';

import { useMemo } from 'react';
import { VisualCube } from '@/components/VisualCube';
import { useT } from '@/hooks/useT';
import { visualCubeSchemeForOrientation } from '@/lib/cube-orientation';
import { createPieceFocus } from '../../tutorial/components/course-template/piece-focus';
import type { rehearsal } from './phrase';

type Start = ReturnType<typeof rehearsal>;

// Use the same solved sticker identities as the tutorial. The normalized
// setup puts the selected slot in the player's starting frame.
export function pairStickers({ grip, setup, slot }: NonNullable<Start['pair']>) {
  const scheme = visualCubeSchemeForOrientation(grip);
  const color = (face: string) => scheme['URFDLB'.indexOf(face)];
  const edge = color(slot[0]) + color(slot[1]);
  return createPieceFocus(3, scheme).lessonStickerColors(setup, {
    centers: 'all', wings: [edge], corners: [color('D') + edge],
  });
}

export default function ExercisePicture({ start, full = false, preview = false }: {
  start: Start; full?: boolean; preview?: boolean;
}) {
  const t = useT();
  const { setup, grip, oll, pair } = start;
  const colors = useMemo(() => pair && pairStickers(pair), [pair]);
  if (oll && !full) return <VisualCube local view="oll" hideGreySides setup={oll.setup}
    scheme={visualCubeSchemeForOrientation(oll.grip, true)} size={preview ? 60 : 160}
    alt={preview ? '' : t('顶层朝向图', 'Last layer orientation')} />;
  if (pair && !full && colors) return <VisualCube local view="iso" interactive={!preview} setup={pair.setup}
    stickerColors={colors} size={preview ? 60 : 170}
    alt={preview ? '' : t(`${pair.slot} 槽的角块和棱块`, `Corner and edge for the ${pair.slot} slot`)} />;
  return <VisualCube local view="iso" interactive={!preview} setup={setup} size={preview ? 60 : 170}
    scheme={visualCubeSchemeForOrientation(grip)} alt={preview ? '' : t('接着拧的起始状态', 'Starting state for recall')} />;
}
