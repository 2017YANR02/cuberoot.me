import { Group, PerspectiveCamera, Quaternion, Scene, Vector3, WebGLRenderer } from 'three';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { setSpeedCube } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { filmMotion } from './film-motion';
import { resetFactory, selectFactory } from '@/app/[lang]/sim/factorySelection';
import { capMark, loadLogoTexture } from '@/app/[lang]/sim/engine/nxn/logo';
import { products } from '@/lib/wca-hardware/wca-three';
import { ALL_FORMATS, BlobSource, CanvasSink, Input } from 'mediabunny';
import { detectVideoBars } from '@/lib/video-recon/engine/source-crop';
import { frameSampleTime } from './timing';
import type { Clip } from './project';
import { scheduleEffects } from './effects';
import { filmSeed, performanceTrack, tableVariation } from './simulation';
import { drawShadow, drawTimer } from './table';

const up = new Vector3(0, 0, 1);
const axes = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), up];
const radians = Math.PI / 180;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

// Smooth, seekable wrist angles. Sample in solve time so shutter samples,
// replays and exports are independent of the number of frames drawn.
function wrist(seed: number, time: number) {
  function knot(index: number) {
    const n = Math.imul(index ^ seed, 0x9e3779b1);
    return Math.imul(n ^ (n >>> 16), 0x85ebca6b) / 0x80000000;
  }
  const i = Math.floor(time);
  return knot(i) + (knot(i + 1) - knot(i)) * smooth(time - i);
}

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
  const replay = clip.replay!;
  const puzzle = replay.manual?.puzzle ?? '333';
  const track = performanceTrack(clip);
  const { cloth, landing } = tableVariation(tableKey);
  const grip = filmSeed(clip.source.file.name + replay.solution);
  const plate = new Image();
  plate.src = '/images/round-film/' + cloth + '.webp';
  const selection = puzzle === '333'
    ? selectFactory(products, puzzle, { ...resetFactory, hardware: '333-gan16', edition: 'max', film: null })
    : selectFactory((await import('@/lib/wca-hardware/wca-layers')).products, puzzle,
      { ...resetFactory, hardware: null, edition: null, film: null });
  if (!selection) throw Error('Missing cube model');
  const { hardware, legacy } = selection;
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
  const shutter = document.createElement('canvas');
  shutter.width = renderer.domElement.width;
  shutter.height = renderer.domElement.height;
  const composite = shutter.getContext('2d')!;
  const scene = new Scene();
  const model = new Group();
  const cube = new Cube(Number(puzzle[0]));
  let driver: ReturnType<typeof filmMotion>;
  const dispose = () => {
    driver?.dispose();
    setSpeedCube(cube, null);
    cube.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  try {
    driver = filmMotion(cube, replay, track);
    setSpeedCube(cube, { factory: hardware, maglev: legacy, spread: 0, finish: 'stock',
      decal: mark && texture ? { ...mark, texture } : undefined });
  } catch (error) { dispose(); throw error; }
  model.add(cube);
  scene.add(model);
  // Only measured poses face the solver. Manual notation is already in
  // solver coordinates, with U toward the ceiling and F toward the player.
  const seat = new Quaternion().setFromAxisAngle(up, (replay.manual ? -24 : 188) * radians)
    .multiply(new Quaternion().setFromAxisAngle(axes[0], (replay.manual ? 90 : 73) * radians));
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
    const turning = driver.draw(time);
    const q = seat.clone().multiply(cube.quaternion);
    if (replay.manual && lift > 0) {
      const held = time - pickup;
      q.premultiply(new Quaternion().setFromAxisAngle(axes[0], (-12 + 3 * wrist(grip, held * 2.4)) * radians * lift));
      q.premultiply(new Quaternion().setFromAxisAngle(axes[1], 2 * wrist(grip + 17, held * 2.9) * radians * lift));
      q.premultiply(new Quaternion().setFromAxisAngle(up, 4 * wrist(grip + 31, held * 2.1) * radians * lift));
    }
    q.slerp(level(q), 1 - smooth((time - pickup + .02) / .16));
    q.slerp(new Quaternion().setFromAxisAngle(edge, lean).multiply(rest), smooth((age + .1) / .09));
    model.quaternion.copy(q).multiply(cube.quaternion.clone().invert());
    const mag = 1.21 - .07 * lift;
    model.scale.setScalar(6.016 * mag / 193.68);
    const support = axes.reduce((n, v) => n + Math.abs(v.clone().applyQuaternion(q).z), 0) * 3.008 * mag;
    // Translation is confined to pickup and landing, including for tracked solves.
    const x = (-.65 + (landing + .65) * smooth(drop)) * (1 - lift);
    const y = (4.1 + .95 * smooth(drop)) * (1 - lift) - 7.1 * lift;
    const bounce = age > 0 && age < .065 ? .24 * Math.sin(age / .065 * Math.PI) : 0;
    model.position.set(x, y, Math.max(support, 3.64 + lift * 8.64) + bounce);
    const shadow = new Vector3(x, y, 0).project(gate);
    ctx.drawImage(plate, 0, 0);
    drawShadow(ctx, (1 + shadow.x) * 540, (1 - shadow.y) * 494, lift);
    if (lift < .15) {
      // Only the loaded edge touches the mat during the first rocking motion.
      const half = mag * 3.008;
      const down = axes.map(axis => axis.clone().applyQuaternion(q))
        .reduce((a, b) => Math.abs(a.z) > Math.abs(b.z) ? a : b);
      const normal = down.z < 0 ? down.negate() : down;
      const floor = axes.map(axis => axis.clone().applyQuaternion(q)).filter(v => Math.abs(v.dot(normal)) < .5);
      ctx.save();
      ctx.beginPath();
      for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
        const p = model.position.clone().addScaledVector(normal, -half)
          .addScaledVector(floor[0], a * half).addScaledVector(floor[1], b * half);
        p.z = 0;
        p.project(gate);
        ctx.lineTo((1 + p.x) * 540, (1 - p.y) * 494);
      }
      ctx.globalAlpha = .61 * (1 - lift / .15) * (1 - bounce);
      ctx.shadowBlur = 16;
      ctx.shadowColor = ctx.fillStyle = '#09142b';
      ctx.fill();
      ctx.restore();
    }
    drawTimer(ctx, track, time);
    // Integrate a short exposure only during a moving layer. Keep the wrist,
    // static blocks, table and LCD sharp. Preview uses a single real-time sample.
    if (ctx.canvas.width >= 1080 && turning) {
      const orientation = cube.quaternion.clone();
      composite.clearRect(0, 0, shutter.width, shutter.height);
      composite.globalCompositeOperation = 'lighter';
      composite.globalAlpha = 1 / 3;
      for (const ms of [-2, 2, 0]) {
        driver.draw(time + ms / 1000);
        cube.quaternion.copy(orientation);
        cube.updateMatrix();
        renderer.render(scene, camera);
        composite.drawImage(renderer.domElement, 0, 0);
      }
      ctx.drawImage(shutter, 180, 0);
    } else {
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, 180, 0);
    }
  }
  function sound(ctx: BaseAudioContext, from: number, to: number) {
    scheduleEffects(ctx, track, from, to);
  }
  return { drawTable, dispose, zoom, sound, caption: track.caption };
}
