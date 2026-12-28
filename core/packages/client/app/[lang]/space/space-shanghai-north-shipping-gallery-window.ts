import { drumArc, drumTop, lantern } from './space-shanghai-bund-ocean-kit';

// One full span between the two aluminium jambs at the river-facing crown.
// The floor is inferred from the six panes, tall ceiling and skyline in the
// Fudan visit photographs. Do not assign a public floor number to the tour.
export const galleryBay = { start: 78, end: 84 } as const;
export const bay = drumArc.slice(galleryBay.start, galleryBay.end + 1);
export const deck = drumTop + .16;
export const foot = drumTop + .756 - deck;
export const cap = lantern - 1.209 - deck;
export const high = 4.263;
