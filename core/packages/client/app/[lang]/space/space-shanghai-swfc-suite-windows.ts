// Grid in the existing SWFC bridge frame, before the tower and parent yaws.
// The openings, interior reveals and replacement panes share these stations.
export const parkWindows = {
  suite: { side: -1, left: -7.2, right: 4.8, courses: [360.6, 362.7, 364.8] },
  lobby: { side: -1, left: -12, right: 12, courses: [381.6, 383.7, 385.8, 387.9] },
} as const;

export const swfcYaw = 85.04 * Math.PI / 180 - .58;
export const swfcRadius = 2537.074, swfcDiagonal = 57.95 / Math.SQRT2;
export const swfcCut = (h: number) =>
  swfcRadius - Math.sqrt(swfcRadius ** 2 - Math.max(0, h - 51.335) ** 2);
export const swfcDepth = (h: number) => swfcDiagonal - swfcCut(h);
