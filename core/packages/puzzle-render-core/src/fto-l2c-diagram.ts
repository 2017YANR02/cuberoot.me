import {
  ftoEifStickerState,
  parseFtoEifAlgorithm,
  type FtoEifFaceKey,
  type FtoEifStickerState,
} from '@cuberoot/shared/fto-notation';

// Two unfolded faces, read clockwise from the upper-left sector. Every even
// index is an edge with a second sticker outside the hexagon (including B3).
export const L2C_SECTORS = [
  'f3', 'f4', 'f8', 'f7', 'f6', 'f2',
  'd6', 'd7', 'd8', 'd4', 'd3', 'd2',
] as const;
export const L2C_SIDES = ['u7', 'r2', 'l4', 'l7', 'r7', 'b3'] as const;

// Physical colours from the grey-over-green L2C sheet, independent of UI theme.
export const L2C_COLORS: Record<FtoEifFaceKey, string> = {
  f: '#808080', d: '#00b050', u: '#0070c0', r: '#ffff00',
  l: '#ff0000', b: '#7030a0', e: '#ffffff', i: '#ff9900',
};

function aligned(face: string, target: string): boolean {
  return [0, 2, 4].some(offset => (face + face).startsWith(target, offset));
}

/** Both minority pairs must be adjacent, with the correct relative handedness. */
export function isStandardL2c(state: FtoEifStickerState): boolean {
  const sectors = L2C_SECTORS.map(key => state[key]).join('');
  const top = sectors.slice(0, 6);
  const bottom = sectors.slice(6);
  return (aligned(top, 'dffffd') && aligned(bottom, 'ddffdd'))
    || (aligned(top, 'ffffdd') && aligned(bottom, 'dffddd'));
}

const rim = ['-43.3,-25', '0,-50', '43.3,-25', '43.3,25', '0,50', '-43.3,25'];
const tips = ['-32.5,-56.3', '65,0', '-32.5,56.3'];

/** The rear edge is hidden in the regular FTO projection. Unfold both centres
 * so the edge colours that distinguish the four inserts stay legible. */
export function renderL2cSvg(setup: string): string {
  if (parseFtoEifAlgorithm(setup).invalid.length) return '';
  const state = ftoEifStickerState(setup, L2C_COLORS);
  const showSides = isStandardL2c(ftoEifStickerState(setup));
  const faces = [0, 1].map(face => {
    const wedges = rim.map((point, index) => {
      const edge = `${point} ${rim[(index + 1) % 6]}`;
      const key = L2C_SECTORS[face * 6 + index];
      const inner = `<path data-sticker="${key}" d="M0,0L${edge}Z" fill="${state[key]}"/>`;
      if (index % 2) return inner;
      const side = L2C_SIDES[face * 3 + index / 2];
      const fill = showSides ? state[side] : '#e7e6e6';
      return inner + `<path data-sticker="${side}" d="M${tips[index / 2]}L${edge}Z" fill="${fill}"/>`;
    });
    return `<g transform="translate(49 ${61 + 122 * face})">${wedges.join('')}</g>`;
  });
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-62 0 244 244" role="img" stroke="#000000" stroke-width="2.4" stroke-linejoin="round">'
    + faces.join('') + '</svg>';
}
