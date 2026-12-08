import { F2L_SIDE_RING_BY_CROSS, TIMER_COLOR_HEX, TIMER_COLOR_NAMES, type TimerColorLetter } from './color-subsets';
export const STAGE_SOLVER_SLOT_LABELS = ['BL', 'BR', 'FR', 'FL'] as const;

/** F2L slot combinations in the same order as the solver's pair and triplet tables. */
export function stageSolverSlotCombinations(count: number): number[][] {
  const result: number[][] = [];
  const visit = (start: number, slots: number[]) => {
    if (slots.length === count) { result.push(slots); return; }
    for (let i = start; i < STAGE_SOLVER_SLOT_LABELS.length; i++) visit(i + 1, [...slots, i]);
  };
  visit(0, []);
  return result;
}

export interface HalfSlotSelection {
  fixed: string;     // Same comma-separated slot indices as the XC picker.
  position: string;  // Explicit position in the bottom-face frame, empty = any.
  piece: string;     // Empty, corner, edge, or the physical sticker colors.
}
export const HALF_SLOT_AUTO: HalfSlotSelection = { fixed: '', position: '', piece: '' };
export function hasHalfSlotFilter(selection: HalfSlotSelection | undefined) {
  return !!(selection && (selection.fixed || selection.position || selection.piece));
}

const bottoms = ['Y', 'W', 'O', 'R', 'G', 'B'] as const;
export function stageSlotColors(face: number, slot: number) {
  const ring = F2L_SIDE_RING_BY_CROSS[bottoms[face]];
  const start = (6 - slot) % 4; // BL starts at B, BR at R, FR at F, FL at L.
  return ring[start] + ring[(start + 1) % 4];
}
function physicalSlot(piece: string, face: number) {
  return STAGE_SOLVER_SLOT_LABELS.findIndex((_, slot) => {
    const colors = (piece.length === 3 ? bottoms[face] : '') + stageSlotColors(face, slot);
    return colors.length === piece.length && [...piece].every(color => colors.includes(color));
  });
}
const exactPiece = (piece: string) => /^[BGORWY]{2,3}$/.test(piece);
const fixedSlots = (selection: HalfSlotSelection) => selection.fixed ? selection.fixed.split(',').map(Number) : [];

export function halfSlotGoal(selection: HalfSlotSelection, face: number) {
  const fixed = fixedSlots(selection);
  const { piece, position } = selection;
  const slot = exactPiece(piece) ? physicalSlot(piece, face) : position === '' ? 4 : Number(position);
  if (slot < 0 || (position !== '' && slot !== Number(position)) || fixed.includes(slot)) return null;
  const kind = piece === 'corner' || (exactPiece(piece) && piece.length === 3) ? 1 : piece ? 2 : 0;
  const bits = fixed.reduce((mask, i) => mask | (1 << i), 0);
  return { fixed, slot, kind, combo: bits || slot !== 4 || kind ? [bits, slot, kind].join(':') : '' };
}

// A fixed physical piece can belong to different slots as the bottom changes.
export function halfSlotView(selection: HalfSlotSelection, colors: string, ...preferred: (number | null | undefined)[]) {
  const available = bottoms.map((_, i) => i).filter(i => colors.includes(bottoms[i]));
  const candidates = [...preferred, ...available];
  const face = candidates.find((i): i is number =>
    i != null && available.includes(i) && halfSlotGoal(selection, i) !== null);
  if (face !== undefined) return { face, selection };

  // Keep the requested full slots, half position and piece type on the new bottom.
  const piece = exactPiece(selection.piece) ? (selection.piece.length === 3 ? 'corner' : 'edge') : selection.piece;
  return { face: available[0] ?? 0, selection: { ...selection, piece } };
}

export interface HalfSlotOption { value: string; label: string; ariaLabel?: string; chips?: string[]; row?: number; column?: number }
export function halfSlotChipColors(option: HalfSlotOption) {
  return option.chips?.map(chip => [...chip].map(letter => TIMER_COLOR_HEX[letter as TimerColorLetter]));
}
export interface HalfSlotMenu { key: keyof HalfSlotSelection; label: string; value: string; options: HalfSlotOption[] }

export function halfSlotMenus(stage: number, face: number, sel: HalfSlotSelection, language: 'zh' | 'en'): HalfSlotMenu[] {
  const local = (zh: string, en: string) => ({ zh, en })[language];
  const best = { value: '', label: local('最优', 'Best') };
  const fixed = fixedSlots(sel);
  const specified = exactPiece(sel.piece) ? physicalSlot(sel.piece, face) : -1;
  const half = sel.position !== '' ? Number(sel.position) : specified;
  const menus: HalfSlotMenu[] = [];
  if (stage === 1 || stage === 2) {
    const combos = Array.from({ length: stage }, (_, i) => stageSolverSlotCombinations(i + 1)).flat();
    menus.push({ key: 'fixed', label: local('槽位', 'Slots'), value: sel.fixed, options: [best,
      ...combos.filter(c => !c.includes(half) || c.join(',') === sel.fixed).map(c => ({
        value: c.join(','), chips: c.map(i => stageSlotColors(face, i)),
        label: [...c.map(i => STAGE_SOLVER_SLOT_LABELS[i]), ...(c.length < stage ? [best.label] : [])].join(' + '),
      }))] });
  }
  const names = (colors: string) => [...colors].map(c => TIMER_COLOR_NAMES[c as TimerColorLetter][language]).join(local('', ' '));
  const options: HalfSlotOption[] = [
    { value: '', label: local('角或棱', 'Corner or edge'), row: 1, column: 1 },
    { value: 'corner', label: local('任意角块', 'Any corner'), row: 1, column: 2 },
    { value: 'edge', label: local('任意棱块', 'Any edge'), row: 1, column: 3 },
  ];
  for (const [i, slot] of STAGE_SOLVER_SLOT_LABELS.entries()) {
    if (fixed.includes(i)) continue;
    options.push({ value: 'slot:' + i, label: slot, row: i + 2, column: 1 });
    const edge = stageSlotColors(face, i);
    for (const [column, colors] of [bottoms[face] + edge, edge].entries()) {
      const value = [...colors].sort().join('');
      options.push({ value, chips: [colors], label: slot, ariaLabel: slot + ' · ' + names(colors) + (column ? local('棱', ' edge') : local('角', ' corner')), row: i + 2, column: column + 2 });
    }
  }
  if (exactPiece(sel.piece) && !options.some(o => o.value === sel.piece)) {
    options.push({ value: sel.piece, label: '', ariaLabel: names(sel.piece), chips: [sel.piece] });
  }
  menus.push({ key: 'piece', label: local('目标块', 'Target piece'), value: sel.position !== '' ? 'slot:' + sel.position : sel.piece, options });
  return menus;
}

export function changeHalfSlot(sel: HalfSlotSelection, key: keyof HalfSlotSelection, value: string): HalfSlotSelection {
  if (key === 'piece') {
    if (value.startsWith('slot:')) return { ...sel, position: value.slice(5), piece: '' };
    return { ...sel, position: '', piece: value };
  }
  return { ...sel, [key]: value };
}
