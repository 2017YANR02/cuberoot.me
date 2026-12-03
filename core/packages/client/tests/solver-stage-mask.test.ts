import { expect, it } from 'vitest';
import { solverStageMask } from '@cuberoot/puzzle-render-core/engine/nxn/solverStageMask';
import { resolveStageMaskFn, stageStickerColors } from '@cuberoot/puzzle-render-core/engine/nxn/vcStageMask';
import { STAGE_SOLVER_METHODS, VARIANT_STAGES } from '@cuberoot/shared/timer/scramble-variants';

it('provides a mask for every stage in the timer picker', () => {
  for (const method of STAGE_SOLVER_METHODS) {
    for (const stage of VARIANT_STAGES[method]) {
      const mask = solverStageMask(stage, { m: '', c: '' }, '', 'D');
      expect(mask, stage).toBeTypeOf('function');
      expect(stageStickerColors(3, mask), stage).not.toEqual(stageStickerColors(3, null));
    }
  }
});

it('uses the simulator mask in the original solution frame and tracks the selected pair', () => {
  const colors = (stage: string, c: string) =>
    stageStickerColors(3, solverStageMask(stage, { m: 'z2 R', c }, "R'", 'U'));
  expect(colors('daisy', 'U')).toEqual(stageStickerColors(3, resolveStageMaskFn(3, 'Daisy', 'z2')));
  expect(colors('xcross', 'FR')).not.toEqual(colors('xcross', 'BL'));
  expect(colors('xxcross', 'FR FL')).not.toEqual(colors('xxcross', 'FR BL'));
});
