import { createPieceFocus } from './piece-focus';
import type { StudioCourse } from './studio/studio-model';

function cubeConfig(order: 3 | 4, puzzle: '3x3' | '4x4', orientation: string, scheme: string, focusXray = false) {
  const markers = createPieceFocus(order, scheme, focusXray);
  return { order, puzzle, orientation, scheme, markers, context: { order, orientation, scheme, ...markers } };
}

const cross = cubeConfig(3, '3x3', '', 'wrgyob', true);
const four = cubeConfig(4, '4x4', "z2 y'", 'ygrwbo');

export function diagramCubeConfig(order: 3 | 4) {
  return order === 3 ? cross : four;
}

const fto = { puzzle: 'fto', orientation: '', markers: null, order: null, scheme: '', context: 'fto' } as const;

export function tutorialCubeConfig(course: StudioCourse) {
  if (course === 'fto-beginner') return fto;
  return course === '3x3-cross' ? cross : four;
}
