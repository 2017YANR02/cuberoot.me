import { strokeWireframe } from '@cuberoot/timer-ui/video/wireframe';
import { COLORS, STICKER_GAP_DEFAULT } from '@cuberoot/puzzle-render-core/engine/define';
import { EMPTY, type PuzzleGeometry, type Spin, type Turn, type Vec3 } from '@/lib/video-recon/multi/geometry';
import { dot, facing, project, rotate, type CameraPose } from '@/lib/video-recon/multi/projection';
import { sq1ReplayPoint } from '@/lib/video-recon/multi/sq1-grip';

type PuzzleFrame = { state: Uint8Array; grip?: number; turn: Turn };

/** A single geometry pass for the recognition preview, source video and model. */
function visibleFaces(puzzle: PuzzleGeometry, frame: PuzzleFrame, pose: CameraPose, progress: number, outline: boolean, pitch: number) {
  const moving = new Map<number, Spin>();
  if (progress !== 0) for (const spin of frame.turn.spins) for (const i of spin.slots) moving.set(i, spin);
  const faces = [];
  for (let i = 0; i < puzzle.slots.length; i++) {
    if ((!outline || puzzle.id === 'sq1') && frame.state[i] === EMPTY) continue;
    const slot = puzzle.slots[i];
    const spin = moving.get(i);
    const point = (v: Vec3) => frame.grip !== undefined
      ? sq1ReplayPoint(v, frame.grip, frame.turn, spin, progress)
      : spin ? rotate(v, spin.axis, spin.radians * progress) : v;
    const center = point(slot.center), normal = point(slot.normal);
    if (facing(pose, center, normal) <= 0) continue;
    const polygon = slot.vertices.map(v => {
      if (pitch === 1) return project(pose, point(v));
      // The local projection accounts for wider outer layers.
      const n = Number(puzzle.id[0]), ratio = n / (n + 2 * (pitch - 1));
      const scaled = v.map((x, k) => {
        if (slot.normal[k]) return x;
        const edge = Math.abs(slot.center[k]) > 1.5 - 3 / n;
        return edge ? Math.sign(x) * (1.5 - (1.5 - Math.abs(x)) * ratio * pitch) : x * ratio;
      });
      return project(pose, point([scaled[0], scaled[1], scaled[2]]));
    });
    faces.push({ polygon, center, normal, index: i });
  }
  return faces;
}

export function puzzleWireframe(puzzle: PuzzleGeometry, frame: PuzzleFrame, pose: CameraPose, progress: number, pitch = 1) {
  return visibleFaces(puzzle, frame, pose, progress, true, pitch).map(face => face.polygon);
}

export function drawPuzzleFrame(
  ctx: CanvasRenderingContext2D, puzzle: PuzzleGeometry, frame: PuzzleFrame, pose: CameraPose,
  progress: number, outline = false, pitch = 1,
) {
  if (outline) return strokeWireframe(ctx, puzzleWireframe(puzzle, frame, pose, progress, pitch), 1, 1, ctx.canvas.width);
  const faces = [];
  for (const { polygon, center, normal, index } of visibleFaces(puzzle, frame, pose, progress, false, pitch)) {
    const path = new Path2D();
    const corner = polygon.length === 4 ? .12 : .055;
    polygon.forEach(([x, y], j) => {
      const [px, py] = polygon[(j + polygon.length - 1) % polygon.length];
      const [nx, ny] = polygon[(j + 1) % polygon.length];
      const ax = x + (px - x) * corner, ay = y + (py - y) * corner;
      if (j === 0) path.moveTo(ax, ay);
      else path.lineTo(ax, ay);
      path.quadraticCurveTo(x, y, x + (nx - x) * corner, y + (ny - y) * corner);
    });
    path.closePath();
    faces.push({ path, depth: dot(pose.toward, center), color: '#' + puzzle.palette[frame.state[index]],
      brightness: .88 + .12 * Math.max(0, dot(normal, pose.up)) });
  }
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLORS.Core;
  const order = Number(puzzle.id[0]);
  ctx.lineWidth = 2 + pose.scale * STICKER_GAP_DEFAULT * (order ? 3 / order : .5);
  faces.sort((a, b) => a.depth - b.depth);
  for (const face of faces) {
    ctx.fillStyle = COLORS.Core;
    ctx.stroke(face.path);
    ctx.fill(face.path);
    ctx.fillStyle = face.color;
    ctx.globalAlpha = face.brightness;
    ctx.fill(face.path);
    ctx.globalAlpha = 1;
  }
}
