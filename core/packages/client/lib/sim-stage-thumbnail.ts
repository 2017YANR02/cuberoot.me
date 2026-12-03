import { buildSimpleOptions, renderCubeSVG } from '@cuberoot/visualcube';
import { stageStickerColors } from '@cuberoot/puzzle-render-core/engine/nxn/vcStageMask';
import type { StickeringMaskFn } from '@cuberoot/puzzle-render-core/support/sticker-mask';
import { CUBE_FILL, type CubeFace } from '@/lib/cube-colors';

export { stageStickerColors };

/** Render the same solved-slot mask as the simulator using the catalog's trans view. */
export function renderStageThumbnail(order: number, mask: StickeringMaskFn | null, faceColors: Record<CubeFace, string> = CUBE_FILL): string {
  return renderCubeSVG({ ...buildSimpleOptions({ case: '', view: 'trans', pzl: order, size: 64 }), stickerColors: stageStickerColors(order, mask, faceColors) });
}
