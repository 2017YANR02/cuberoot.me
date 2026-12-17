import { Axis, type ICubeOptions } from '@cuberoot/visualcube';
import { VisualCube } from '@/components/VisualCube';
import type { Question } from '@cuberoot/shared/speed-training';
import { questionMask } from './mask';

// /sim stores radians and VisualCube uses rotations in degrees of the opposite sign.
type ResultView = 'R' | 'F' | 'L' | 'B' | 'BL' | 'front';
const angles = { left: [26, 34], bottom: [-34, -30], backLeft: [-24, 145], backRight: [-24, -145] } as const;
export function sceneRotation(q: Question) {
  return q.angle && scenes[q.angle];
}
function scene([x, y]: readonly number[]) {
  return { x: x * Math.PI / 180, y: y * Math.PI / 180, z: 0 };
}
const scenes = {
  left: scene(angles.left), bottom: scene(angles.bottom),
  backLeft: scene(angles.backLeft), backRight: scene(angles.backRight),
};
type Camera = { x: number; y: number };
function preview(q: Question, from?: ResultView, camera?: Camera): ICubeOptions['viewportRotations'] {
  if (camera) return [[Axis.Y, -camera.y * 180 / Math.PI], [Axis.X, -camera.x * 180 / Math.PI]];
  if (from === 'front') return [[Axis.Y, 35], [Axis.X, -30]];
  if (from) {
    const rotation = { R: 46, F: 27, B: 146, L: -46, BL: -145 };
    return [[Axis.Y, rotation[from]], [Axis.X, 34]];
  }
  if (!q.angle) return;
  const [x, y] = angles[q.angle];
  return [[Axis.Y, -y], [Axis.X, -x]];
}

/** Same solved sticker colours as the interactive simulator, including the
 * final inspection rotation. VisualCube must not apply its own OLL mask again. */
export function QuestionDiagram({ q, size = 58, setup = q.setup, from, camera, flat }: {
  q: Question; size?: number; setup?: string; from?: ResultView; camera?: Camera; flat?: boolean;
}) {
  return <VisualCube local size={size} setup={setup} stickerColors={questionMask(q).stickerColors}
    viewportRotations={preview(q, from, camera)} view={(flat ?? (q.goal === 'oll' && !q.focus)) ? 'plan' : 'iso'} alt="" />;
}
