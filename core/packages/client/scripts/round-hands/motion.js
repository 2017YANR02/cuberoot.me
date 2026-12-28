import * as T from 'three';
import HandsRig from '@/app/[lang]/sim/engine/hands/handsRig';
import { handMotion, restoreHandGrips } from '@/app/[lang]/sim/handMotion';
import { handClock, handFrameMs } from '@/app/[lang]/sim/engine/handClock';
import { planCoaxialPlayback } from '@/app/[lang]/sim/coaxialPlayback';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { animate } from './animate.js';
const clamp = (x) => Math.min(1, Math.max(0, x));
const V = (...a) => new T.Vector3(...a),
  Q = () => new T.Quaternion();
export async function setup({ clip, track, cube, scene, model, camera, take }) {
  const rig = new HandsRig();
  rig.setEnabled(true);
  const sim = new Cube(3, false, { useStackKernel: false });
  rig.attachCube({
    order: 3,
    instancedRenderer: cube.instancedRenderer,
    table: sim.table,
    twister: sim.twister,
  });
  await rig.readyForPlayback();
  const models = [rig.hands.R.model, rig.hands.L.model];
  const world = { hands: rig },
    items = track.turns.map((t) => ({ kind: 'move', action: new TwistAction(t.text) }));
  items.forEach((it, i) => (it.index = i));
  for (const i of [...(take.grips ?? [])].sort((a, b) => b - a))
    items.splice(i, 0, { kind: 'grip', grip: 'home', side: 'L', index: i });
  const strokes = planCoaxialPlayback(items, items);
  restoreHandGrips(world, sim, items, 0, strokes);
  const surface = rig.playbackSurface();
  if (!surface || models.some((m) => !m)) throw Error('Local simulator hand assets are required');
  const motion = handMotion(world, items, strokes, true, false);
  let angles = [0];
  let step = 0,
    done = false,
    frame = 0,
    events = [],
    frames = [];
  sim.twister.onTimedTurn = (a, ticks, curve, dir) => {
    events.push({ start: frame, step: items[step].index, text: a.value, ticks, dir });
  };
  const beat = 14;
  const advance = handClock(
    rig,
    sim,
    (ticks) => {
      if (step === items.length) {
        if (!sim.busy) {
          done = true;
          return false;
        }
        return;
      }
      const move = motion.next(sim, step, ticks);
      if (!move) return;
      if ('problem' in move) throw Error(JSON.stringify(move));
      step = move.end;
    },
    beat,
  );
  for (let i = 0; i < 15; i++) rig.tick(20, false, false);
  frames.push(surface.read());
  while (!done && frame < 100 * items.length + 300) {
    advance(handFrameMs);
    frame++;
    const e = events.at(-1);
    const part = e && sim.table.convert(new TwistAction(e.text))[0];
    angles.push(part ? part.group.angle : 0);
    frames.push(surface.read());
  }
  const ends = events.map((e, i) =>
    Math.min(events[i + 1]?.start ?? frame, Math.round(e.start + (e.ticks * beat) / 60)),
  );

  if (!done || !events.length || !surface || rig.getLoadState().hands !== 'ready')
    throw Error('Incomplete simulator hand animation');
  // A single simulator stroke can span several notation tokens. Fit its last token.
  const samples = [{ time: track.pickup + 0.053, frame: 0 }];
  const markers = track.turns.map((t) => t.end);
  const lead = Math.max(0, markers.at(-1) - track.release + 0.003);
  for (const [i, e] of events.entries()) {
    const j = (events[i + 1]?.step ?? markers.length) - 1;
    const end = markers[j];
    let time = end - Math.max(0, 1 - (markers.length - 1 - j) / 10) * lead;
    if (j > 0 && j < markers.length - 1)
      time += Math.max(-0.014, Math.min(0.015, (markers[j - 1] + markers[j + 1] - 2 * end) * 0.24));
    samples.push({ time, frame: ends[i] });
    e.end = ends[i];
    const part = sim.table.convert(new TwistAction(e.text))[0];
    let angle = angles.slice(e.start + 1, e.end).sort((a, b) => Math.abs(b) - Math.abs(a))[0];
    if (Math.sign(angle) !== Math.sign(part.twist) && Math.abs(part.twist) === 2)
      e.text = e.text.endsWith("'") ? e.text.slice(0, -1) : e.text + "'";
    e.range = (sim.table.convert(new TwistAction(e.text))[0].twist * Math.PI) / 2;
  }
  for (let k = 0; k < 20; k++)
    for (let i = 1; i < samples.length - 1; i++) {
      const w = samples[i].frame - samples[i - 1].frame;
      const min = 0.047 * Math.pow(w / 14, 0.81);
      const before = samples[i - 1],
        cur = samples[i],
        next = samples[i + 1];
      const gap = min - (cur.time - before.time);
      if (gap > 0) {
        cur.time += gap * 0.5;
        before.time -= gap * 0.5;
      }
      if (i === samples.length - 2 && next.time - cur.time < 0.041) cur.time = next.time - 0.041;
    }
  // Allocate extra time to large changes of wrist orientation.
  const offsets = [0, frames[0].pose.length / 2];
  const weight = frames.map(({ pose: p }, i) => {
    if (!i) return 0;
    const prev = frames[i - 1].pose;
    const speed = Math.max(
      ...offsets.map((j) =>
        Q()
          .fromArray(p, j + 3)
          .angleTo(Q().fromArray(prev, j + 3)),
      ),
    );
    return 0.55 + Math.min(5, 5 * speed);
  });
  const lengths = weight.map((v, i) => 0.16 * (weight[i - 1] ?? v) + 0.68 * v + 0.16 * (weight[i + 1] ?? v));
  const path = [0];
  for (let i = 1; i < lengths.length; i++) path[i] = path[i - 1] + lengths[i];
  for (const e of events) {
    let prev = 0;
    for (let i = e.start + 1; i < e.end; i++) {
      const v = angles[i] / e.range;
      if (v < prev - 0.1) {
        angles[i] = e.range;
      }
      prev = angles[i] / e.range;
    }
  }
  function at(time) {
    let i = samples.findIndex((s) => s.time >= time);
    if (i < 0) return ends.at(-1);
    if (!i) return 0;
    const a = samples[i - 1],
      b = samples[i],
      dt = b.time - a.time;
    const duration = Math.min(0.149, dt);
    const aim =
      path[a.frame] + (path[b.frame] - path[a.frame]) * clamp((time - b.time + duration) / duration);
    let k = a.frame;
    while (k < b.frame - 1 && path[k + 1] < aim) k++;
    return k + clamp((aim - path[k]) / lengths[k + 1]);
  }
  scene.scale.setScalar(28);
  camera.position.multiplyScalar(28);
  camera.near = 20;
  camera.far = 4500;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  model.add(rig);
  rig.traverse((o) => {
    if (o.isLight) o.visible = false;
  });
  rig.traverse((o) => {
    if (o.isMesh && o.material?.bumpScale === 1.12) {
      o.material.bumpScale = 0.79;
      o.material.specularIntensity = 0.48;
    }
  });
  const key = new T.DirectionalLight(0xfff2e8, 1.55);
  key.position.set(-9, -7, 22);
  scene.add(key, new T.HemisphereLight(0xfff9f3, 0x9597b4, 1.55));
  return animate({
    track,
    model,
    scene,
    rig,
    models,
    frames,
    surface,
    at,
    camera,
    cube,
    clip,
    events,
    angles,
  });
}
