import { createPieceFocus } from './piece-focus';
import type { StudioCourse } from './studio/studio-model';

function cubeConfig(order: 3 | 4, puzzle: '3x3' | '4x4', orientation: string, scheme: string) {
  return { order, puzzle, orientation, scheme, markers: createPieceFocus(order, scheme) };
}

const three = cubeConfig(3, '3x3', '', 'wrgyob');
const four = cubeConfig(4, '4x4', "z2 y'", 'ygrwbo');

const fto = { puzzle: 'fto', orientation: '', markers: null, order: null, scheme: '' } as const;

export function tutorialCubeConfig(course: StudioCourse) {
  if (course === 'fto-beginner') return fto;
  return course === '3x3-cross' ? three : four;
}
