import { FTO_DRAW_ELEMENTS } from './fto-draw-elements';
import {
  ftoEifStickerPermutation,
  ftoEifStickerState,
  type FtoEifFaceKey,
  type FtoEifStickerState,
} from '@cuberoot/shared/fto-notation';
import { L2C_COLORS } from './fto-l2c-diagram';

export {
  FTO_EIF_ACTION_SEQUENCES,
  FTO_EIF_BASE_MOVES,
  FTO_EIF_FACE_KEYS,
  canonicalFtoEifAlgorithm,
  invertFtoEifAlgorithm,
  isFtoEifSolved,
  parseFtoEifAlgorithm,
  parseFtoEifToken,
  reduceFtoEifAlgorithm,
  type FtoEifBaseMove,
  type FtoEifFaceKey,
  type FtoEifStickerState,
  type FtoEifTokenParts,
} from '@cuberoot/shared/fto-notation';

export interface FtoEifPalette extends Record<FtoEifFaceKey, string> {
  stroke: string;
}

export const DEFAULT_FTO_EIF_PALETTE: FtoEifPalette = {
  u: '#0fcc09',
  f: '#deff26',
  r: '#666666',
  l: '#ff9900',
  d: '#2997fd',
  e: '#8830e3',
  i: '#d80f0f',
  b: '#ffffff',
  stroke: '#000000',
};

// The LBT sheets identify the chosen triangles by blue and red. The grey in
// this palette is a real face, so use a darker neutral for unspecified slots.
const ink = DEFAULT_FTO_EIF_PALETTE;
export const LBT_PALETTE: FtoEifPalette = {
  f: ink.f, d: ink.i, l: ink.r, e: ink.d, b: ink.b, r: ink.u, u: ink.l, i: ink.e, stroke: ink.stroke,
};
export const FTO_HIDDEN = '#292929';
// Offset the three peripheral faces along their normals so fixed edge
// references D3 and E8 can be read in the COLBT corner orientation diagrams.
const unfolded: Record<string, string> = {
  d: 'translate(0 34)', e: 'translate(-29 -17)', i: 'translate(29 -17)',
};
export function ftoStagePalette(set?: string): FtoEifPalette {
  if (set === 'l2c') return { ...L2C_COLORS, stroke: ink.stroke };
  return set === 'lbt' ? LBT_PALETTE : ink;
}

export const FTO_EIF_FACE_LABELS: Record<FtoEifFaceKey, string> = {
  u: 'U', f: 'F', r: 'R', l: 'L', d: 'D', e: 'Bl', i: 'Br', b: 'B',
};

export function ftoEifState(
  algorithm: string,
  palette: FtoEifPalette = DEFAULT_FTO_EIF_PALETTE,
): FtoEifStickerState {
  return ftoEifStickerState(algorithm, palette);
}

/** The formula image and the painter use identical sticker IDs and geometry. */
export function ftoEifDrawElements(algorithm: string, palette: FtoEifPalette = DEFAULT_FTO_EIF_PALETTE) {
  const state = ftoEifState(algorithm, palette);
  return FTO_DRAW_ELEMENTS.map(element => ({
    ...element,
    defaultFill: element.key === 'body' ? palette.stroke : state[element.key.toLowerCase() as keyof FtoEifStickerState],
    strokeWidthScale: element.key.startsWith('B') || element.key.startsWith('F') ? 2 : 1,
  }));
}

function escapeXml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function renderFtoEifSvg(
  algorithm: string,
  palette: FtoEifPalette = DEFAULT_FTO_EIF_PALETTE,
  options: {
    title?: string; visibleSlots?: string[]; view?: string; unfoldRim?: boolean;
    /** Material-independent marks on recognition keys, never inferred from a solution. */
    highlights?: Partial<FtoEifStickerState>;
  } = {},
): string {
  const state = ftoEifState(algorithm, palette);
  // A change of camera affects the drawing only. The mask refers to the
  // unrotated case, just as the setup and the first move in the player do.
  const view = options.view && ftoEifStickerPermutation(options.view);
  const visible = options.visibleSlots && new Set(options.visibleSlots);
  const title = options.title ? `<title>${escapeXml(options.title)}</title>` : '';
  const paths = FTO_DRAW_ELEMENTS.map((element) => {
    if (element.key === 'body') return `<path d="${element.d}" fill="${escapeXml(palette.stroke)}"/>`;
    const key = element.key.toLowerCase() as keyof FtoEifStickerState;
    const strokeWidth = element.key.startsWith('B') || element.key.startsWith('F') ? 4 : 2;
    const slot = view ? view[key] : key;
    const fill = options.highlights?.[slot] ?? (visible && !visible.has(slot) ? FTO_HIDDEN : state[slot]);
    const offset = options.unfoldRim && unfolded[key[0]];
    const transform = offset ? ` transform="${offset}"` : '';
    return `<path d="${element.d}" fill="${escapeXml(fill)}"${transform} stroke="${escapeXml(palette.stroke)}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>`;
  }).join('');
  const viewBox = options.unfoldRim ? '-31 -19 341.92 356.94' : '0 0 279.92 301.94';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img">${title}${paths}</svg>`;
}
