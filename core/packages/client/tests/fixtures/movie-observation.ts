import type { SharedWireframe } from '@cuberoot/shared/timer/video-share';

// Anonymous synthetic close-up. All coordinates refer to the original 1000 × 800 frame.
export const oneHanded = {
  event: 'oh', scramble: "U' R'", solution: 'R U',
  cues: [{ text: 'R U', start: .6, end: 1.5, marks: [{ start: .78, end: 1 }, { start: 1, end: 1.24 }] }],
  frames: [
    { timestamp: .8, polygons: [[[1000, 1250], [3000, 1500], [2750, 3750], [1000, 3500]]] },
    { timestamp: 1, polygons: [[[1250, 1250], [3000, 1250], [3000, 3750], [1250, 3750]]] },
  ] satisfies SharedWireframe[],
};
