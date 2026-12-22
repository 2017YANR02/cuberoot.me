// A y rotation moves FR to FL, then BL and BR.
export const F2L_SLOTS = ['FR', 'FL', 'BL', 'BR'] as const;
export type F2LSlot = (typeof F2L_SLOTS)[number];

export const PSF2L_SLOT_PAIRS = [
  'FR+BR', 'BR+BL', 'BL+FL', 'FL+FR', 'FR+BL', 'FL+BR',
] as const;
export type Psf2lSlotPair = (typeof PSF2L_SLOT_PAIRS)[number];
