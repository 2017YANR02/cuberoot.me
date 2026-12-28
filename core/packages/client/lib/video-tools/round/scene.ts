import { Group, PerspectiveCamera, Quaternion, Scene, Vector3, WebGLRenderer } from 'three';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { setSpeedCube } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { capturedCubeSampler } from '@cuberoot/timer-ui/video/captured-cube-replay';
import { createVideoPoseDriver } from '@cuberoot/timer-ui/video/cube-view-engines';
import { resetFactory, selectFactory } from '@/app/[lang]/sim/factorySelection';
import { capMark, loadLogoTexture } from '@/app/[lang]/sim/engine/nxn/logo';
import { products } from '@/lib/wca-hardware/wca-three';
import { ALL_FORMATS, BlobSource, CanvasSink, Input } from 'mediabunny';
import { detectVideoBars } from '@/lib/video-recon/engine/source-crop';
import { frameSampleTime } from './timing';
import type { Clip } from './project';
import { scheduleEffects } from './effects';
import { performanceTrack, tableVariation } from './simulation';
import { drawShadow, drawTimer } from './table';

const up = new Vector3(0, 0, 1);
const axes = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), up];
const radians = Math.PI / 180;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

// Align the nearest face with the mat without changing which face is on top.
function level(q: Quaternion) {
  const normals = axes.map(v => v.clone().applyQuaternion(q));
  const normal = normals.reduce((a, b) => Math.abs(a.z) > Math.abs(b.z) ? a : b);
  return new Quaternion().setFromUnitVectors(normal.z < 0 ? normal.negate() : normal, up).multiply(q);
}

// Sample the same frame in the preview, still cover and offline render.
const framing = new WeakMap<File, number>();
async function contentZoom({ file, timeline }: Clip['source'], time: number) {
  const cached = framing.get(file);
  if (cached) return cached;
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) return 1;
    const frame = await new CanvasSink(track, { width: 480 }).getCanvas(frameSampleTime(timeline, time, await track.getFirstTimestamp()));
    if (!frame) return 1;
    const bitmap = await createImageBitmap(frame.canvas);
    try {
      const bars = detectVideoBars(bitmap);
      const zoom = bars ? Math.min(1.32, 1 / Math.min(bars.width, bars.height)) : 1;
      framing.set(file, zoom);
      return zoom;
    } finally { bitmap.close(); }
  } catch { return 1; } finally { input.dispose(); }
}

export async function createFilmScene(clip: Clip, signal: AbortSignal, tableKey: string) {
  const captured = clip.replay!.captured!;
  const sample = capturedCubeSampler(captured);
  const track = performanceTrack(clip);
  const { cloth, landing } = tableVariation(tableKey);
  const plate = new Image();
  plate.src = '/images/round-film/' + cloth + '.webp';
  const { hardware, legacy } = selectFactory(products, '333', { ...resetFactory, hardware: '333-gan16', edition: 'max', film: null })!;
  const mark = capMark(legacy, hardware);
  const texture = mark && loadLogoTexture(mark.src, () => {});
  const [zoom] = await Promise.all([contentZoom(clip.source, track.pickup), plate.decode()]);
  signal.throwIfAborted();

  const camera = new PerspectiveCamera(2 * Math.atan(494 / 1260) / radians, 1080 / 988, .1, 250);
  camera.position.set(0, -30, 36);
  camera.up.copy(up);
  camera.lookAt(0, .75, 0);
  camera.updateMatrixWorld();
  const gate = camera.clone();
  camera.setViewOffset(1080, 988, 180, 0, 720, 810);
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(720, 810, false);
  const scene = new Scene();
  const model = new Group();
  const cube = new Cube(3);
  const driver = createVideoPoseDriver(cube);
  const dispose = () => {
    driver.dispose();
    setSpeedCube(cube, null);
    cube.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  try {
    setSpeedCube(cube, { factory: hardware, maglev: legacy, spread: 0, finish: 'stock',
      decal: mark && texture ? { ...mark, texture } : undefined });
  } catch (error) { dispose(); throw error; }
  model.add(cube);
  scene.add(model);
  // The camera faces the solver. Rotate y2 about the table normal, never mirror the notation.
  const seat = new Quaternion().setFromAxisAngle(up, Math.PI + 8 * radians)
    .multiply(new Quaternion().setFromAxisAngle(axes[0], 73 * radians));
  driver.draw(sample(captured.rows.at(-1)!.frame));
  const rest = level(seat.clone().multiply(cube.quaternion));
  const edge = axes.map(v => v.clone().applyQuaternion(rest)).reduce((a, b) => Math.abs(a.y) > Math.abs(b.y) ? a : b);
  if (edge.y < 0) edge.negate();

  function drawTable(ctx: CanvasRenderingContext2D, time: number) {
    if (renderer.getContext().isContextLost()) throw Error('Film renderer lost');
    const { pickup, release, impact } = track;
    const drop = clamp((time - release) / Math.max(.001, impact - release));
    const lift = smooth((time - pickup) / .16) * (1 - drop ** 2);
    const age = time - impact;
    const lean = .18 * Math.cos(Math.max(0, age) * 65) * Math.exp(-Math.max(0, age) * 21);
    driver.draw(sample(time * 1000));
    const q = seat.clone().multiply(cube.quaternion);
    q.slerp(level(q), 1 - smooth((time - pickup + .02) / .16));
    q.slerp(new Quaternion().setFromAxisAngle(edge, lean).multiply(rest), smooth((age + .1) / .09));
    model.quaternion.copy(q).multiply(cube.quaternion.clone().invert());
    const mag = 1.21 - .07 * lift;
    model.scale.setScalar(6.016 * mag / 193.68);
    const support = axes.reduce((n, v) => n + Math.abs(v.clone().applyQuaternion(q).z), 0) * 3.008 * mag;
    const x = (-.65 + (landing + .65) * smooth(drop)) * (1 - lift) + lift * (.76 * Math.sin(time * 7) + .46 * Math.cos(time * 4));
    const y = (4.1 + .95 * smooth(drop)) * (1 - lift) - lift * (7.1 + .86 * Math.cos(time * 7) + .59 * Math.sin(time * 3.15));
    const bounce = age > 0 && age < .065 ? .24 * Math.sin(age / .065 * Math.PI) : 0;
    model.position.set(x, y, Math.max(support, 3.64 + lift * (8.64 + .24 * Math.sin(time * 9))) + bounce);
    const shadow = new Vector3(x, y, 0).project(gate);
    ctx.drawImage(plate, 0, 0);
    drawShadow(ctx, (1 + shadow.x) * 540, (1 - shadow.y) * 494, lift);
    drawTimer(ctx, track, time);
    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, 180, 0);
  }
  function sound(ctx: BaseAudioContext, from: number, to: number) {
    scheduleEffects(ctx, track, from, to);
  }
  return { drawTable, dispose, zoom, sound };
}
