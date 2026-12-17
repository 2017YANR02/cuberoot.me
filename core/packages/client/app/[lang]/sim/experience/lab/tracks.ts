import { clockSignedDelta, parseClockSteps } from '@cuberoot/puzzle-render-core/engine/clock/clockBoard';
import { factoryInnerResponse, factoryResponse, maglevResponse, tipResponse } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { puzzleForSize } from '@/lib/wca-hardware/events';
import type { Size } from '@/lib/wca-hardware/wca-types';
import type { FactoryChoice } from '../../factorySelection';

export type Mode = 'align' | 'forward' | 'reverse' | 'rebound' | 'spin' | 'gears';
export type Layer = string;
export type Stroke = { mode: Mode; path: string; layer: Layer; amount: number };
export const isCut = (mode: Mode) => mode === 'forward' || mode === 'reverse';
export const inner = (layer: Layer) => layer === 'M' || layer === 'S' || /^\d[RF]$/.test(layer);
export function orderOf(size: Size) {
  const puzzle = puzzleForSize[size];
  return typeof puzzle === 'number' ? puzzle : 0;
}

/** Only offer moves the assembled sample can make from a solved position.
 * Each non-cubic layer family has its own seat pitch and notation. */
export function tracks(size: Size): { modes: Mode[]; layers: Layer[]; paths: string[] } {
  const order = orderOf(size);
  if (!order) {
    const single: Mode[] = ['align', 'rebound'];
    const paths: string[] = [];
    switch (size) {
      case 'clock': return { paths, modes: ['gears', ...single], layers: ['UR', 'UL', 'DR', 'DL', 'U', 'R', 'D', 'L', 'ALL'] };
      case 'sq1': return { paths, modes: single, layers: ['(1,0)', '(0,1)', '/'] };
      case 'pyram': return { paths, modes: single, layers: ['U', 'u', 'R', 'r', 'L', 'l'] };
      case 'skewb': return { paths, modes: single, layers: ['R', 'L', 'B', 'U'] };
      case 'minx': return { paths, modes: [...single, 'spin'], layers: ['U', 'R', 'F'] };
      default: throw new Error('Unsupported lab puzzle');
    }
  }
  // Mirror-equivalent slices share the same response. Include both mixed
  // directions and all pairs of distinct inner depths, not just U → R.
  const strips = Array.from({ length: Math.floor(order / 2) - 1 }, (_, i) => (i + 2) + 'R');
  if (order % 2) strips.push('M');
  const paths = ['U R'];
  for (const a of strips) {
    paths.push('U ' + a, a + ' U');
    for (const b of strips) paths.push(a + ' ' + (b === 'M' ? 'S' : b.replace('R', 'F')));
  }
  return { paths, layers: ['U', ...strips, 'R'], modes: ['align', 'forward', 'reverse', 'rebound', 'spin'] };
}

export function response(choice: FactoryChoice, layer: Layer) {
  const { hardware, legacy, edition, product: { event } } = choice;
  const order = orderOf(event);
  if (order) {
    if (inner(layer)) return factoryInnerResponse(hardware, order);
    return legacy ? maglevResponse(legacy, hardware.alignment, edition.id) : factoryResponse(hardware, 90, order);
  }
  if (event === 'pyram' && layer === layer.toLowerCase()) return tipResponse(hardware);
  const pitch = event === 'minx' ? 72 : event === 'clock' ? 30 : event === 'sq1' ? layer === '/' ? 180 : 30 : 120;
  return factoryResponse(hardware, pitch);
}

export function gearTrain(layer: Layer) {
  const action = parseClockSteps(layer + '1+')[0];
  if (action?.kind !== 'move' || !action.move?.mask) throw new Error('Invalid Clock wheel');
  const { mask } = action.move;
  const delta = clockSignedDelta(action.move);
  return {
    mask, corner: 31 - Math.clz32(mask & -mask),
    front: delta.slice(0, 9).filter(Boolean).length,
    back: delta.slice(9).filter(Boolean).length,
  };
}
