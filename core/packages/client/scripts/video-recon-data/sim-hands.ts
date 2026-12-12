/** Sample /sim's headless MANO rig before starting Blender. Keep licensed geometry in scratch only. */
import { closeSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Vector3 } from 'three';
import { SIZE } from '@cuberoot/puzzle-render-core/engine/define';
import HandsRig, { gripQuat, type HandDiagnosticFrame, type HandsCubeLike } from '../../app/[lang]/sim/engine/hands/handsRig';
import type { compile } from './motion.mts';

type Motion = ReturnType<typeof compile>;
type Model = HandDiagnosticFrame['models']['L'];
const sides = ['L', 'R'] as const;
const directory = process.argv[2];

// Each side is one Cryptomatte object, including its five separate nail meshes.
function topology(model: Model) {
  let count = 0;
  const faces: number[] = [], nails: number[] = [];
  for (const mesh of model.meshes) {
    const index = mesh.geometry.index;
    if (!index) throw new Error('Expected an indexed /sim mesh');
    const mirrored = mesh.matrixWorld.determinant() < 0;
    for (let j = 0; j < index.count; j += 3) {
      faces.push(count + index.getX(j), count + index.getX(j + (mirrored ? 2 : 1)), count + index.getX(j + (mirrored ? 1 : 2)));
      nails.push(Number(!!model.nailMeshes?.includes(mesh)));
    }
    count += mesh.geometry.getAttribute('position').count;
  }
  return { count, faces, nails };
}

function sample(fd: number, frame: HandDiagnosticFrame, side: typeof sides[number]) {
  const model = frame.models[side], p = new Vector3();
  for (const mesh of model.meshes) {
    const count = mesh.geometry.getAttribute('position').count;
    const xyz = new Float32Array(count * 3);
    for (let i = 0; i < count; ++i) {
      // getVertexPosition includes the current skin deformation. The rig is a sibling
      // of the scaled cube, so its world width for every order is 3 * SIZE.
      mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld).divideScalar(SIZE).toArray(xyz, 3 * i);
    }
    if (!xyz.every(Number.isFinite)) throw new Error('Invalid /sim hand geometry');
    writeFileSync(fd, xyz);
  }
  const tips = Object.fromEntries(Object.entries(model.fingers).map(([name, f]) => {
    const point = f.tipOffset?.clone() ?? new Vector3(f.segLens[2], 0, 0);
    return [name, point.applyMatrix4(f.tip.matrixWorld).divideScalar(SIZE).toArray()];
  }));
  return { grip: frame.grips[side], phase: frame.hands[side].phase, tips };
}

async function bake() {
  const { puzzle, steps, fps, framesPerMove, holdFrames }: Motion & {
    fps: number; framesPerMove: number; holdFrames: number;
  } = JSON.parse(readFileSync(join(directory, 'input.json'), 'utf8'));
  const order = Number(puzzle[0]);
  const layers = () => Array.from({ length: order }, () => ({ angle: 0, isDragging: false }));
  const cube: HandsCubeLike = { order, table: { groups: { x: layers(), y: layers(), z: layers() } }, twister: {} };
  // The simulator's preview rig runs the same skin, joints and per-order contact
  // logic, skipping browser canvas textures, lights and the debug skeleton.
  const rig = new HandsRig('both', true);
  const fd = openSync(join(directory, 'vertices.f32'), 'wx');
  try {
    rig.attachCube(cube);
    rig.setEnabled(true);
    await new Promise<void>((resolve, reject) => {
      const unsubscribe = rig.subscribeLoadState(() => {
        const { hands } = rig.getLoadState();
        if (hands === 'ready' || hands === 'error') {
          unsubscribe();
          if (hands === 'ready') resolve();
          else reject(new Error('Could not load /sim MANO models. Check static asset access or choose --hand-source stew.'));
        }
      });
    });
    rig.setGrips(gripQuat('home'), gripQuat('home'), undefined, false, steps[0].token);
    const starts: number[] = [], radians: number[] = [];
    const substeps = Math.ceil(90 / fps);
    const dt = 1000 / (fps * substeps);
    let count = 0;
    // Borrow the meshes only inside the diagnostic callback, after all pose corrections.
    const save = () => {
      let captured = false;
      const stop = rig.subscribeDiagnostics(frame => {
        if (frame.event !== 'frame') return;
        rig.updateMatrixWorld(true);
        if (!count) writeFileSync(join(directory, 'topology.json'), JSON.stringify(sides.map(s => topology(frame.models[s]))));
        const pose = Object.fromEntries(sides.map(side => [side, sample(fd, frame, side)]));
        writeFileSync(poses, JSON.stringify(pose) + '\n');
        captured = true;
      });
      rig.tick(0, false, false);
      stop();
      if (!captured) throw new Error('No /sim hand pose at frame ' + count);
      count++;
    };
    const hold = () => {
      save();
      for (let j = 0; j < substeps; ++j) rig.tick(dt, false, false);
    };
    const poses = openSync(join(directory, 'poses.jsonl'), 'wx');
    try {
      for (let i = 0; i < holdFrames; ++i) hold();
      for (const [i, step] of steps.entries()) {
        const turn = step.turn!;
        const { axis, layers, dir, quarters } = turn;
        const next = steps[i + 1];
        // Give preparatory reaches and releases their own frames with a stationary cube.
        for (let n = 0; rig.prepareTwist(axis, layers, dir, quarters, false, undefined, next?.token === 'U'); n++) {
          if (n >= fps * 5) throw new Error('Hand preparation stalled on ' + step.token);
          hold();
        }
        rig.stageFollowing({ ...turn, step: i + 1 }, next && { ...next.turn!, step: i + 2 });
        const preferred = quarters === 2 && layers.length === 1 ? cube.twister?.halfTurnDirection?.(axis, layers[0]) : undefined;
        const angle = preferred ? preferred * Math.PI : step.spins[0].radians;
        const groups = layers.map(l => cube.table.groups[axis][l]);
        for (const group of groups) group.targetAngle = angle;
        starts.push(count);
        radians.push(angle);
        console.log(`[sim ${i + 1}/${steps.length}] ${step.token} at frame ${count}`);
        for (let k = 0; k < framesPerMove; ++k) {
          save();
          for (let j = 1; j <= substeps; ++j) {
            const u = (k + j / substeps) / framesPerMove;
            for (const group of groups) group.angle = angle * u * u * (3 - 2 * u);
            rig.tick(dt, false, false);
          }
        }
        for (const group of groups) {
          group.angle = 0;
          group.targetAngle = undefined;
        }
        rig.tick(0, false, false);
      }
      for (let i = 0; i <= holdFrames; ++i) hold();
      writeFileSync(join(directory, 'timing.json'), JSON.stringify({ starts, radians, count }));
    } finally { closeSync(poses); }
  } finally {
    closeSync(fd);
    rig.dispose();
  }
}

void bake();
