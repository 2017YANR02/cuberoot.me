import type { AlgCase } from '@cuberoot/shared/alg-types';
import { l2cEndFrame } from './fto-l2c-goal';
import { yellowStickers } from './fto-pair-goal';

// Both the web checker and the offline report show exactly the entered
// moves. Reorient finished L2C centers for comparison, never add a turn.
export function ftoResultDiagram(set: string, item: AlgCase, alg: string, passed: boolean) {
  const frame = set === 'l2c' && passed ? l2cEndFrame(item.setup, alg) : '';
  const setup = [item.setup, alg, frame].filter(Boolean).join(' ');
  const start = item.sticker;
  const sticker = set === '1lp' && start.kind === 'raw'
    ? { ...start, attrs: { ...start.attrs, mask: yellowStickers(setup).join(' ') } } : start;
  return { setup, sticker, fullState: set === 'lbt' };
}
