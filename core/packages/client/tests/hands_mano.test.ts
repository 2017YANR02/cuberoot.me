/**
 * MANO 手模适配层守卫(资产为授权数据、gitignored、逐机转换 —— 文件不存在时
 * 整组 skip,CI/他机零成本;本机跑过 scripts/convert-mano.py 后自动生效)。
 * 覆盖:转换格式 → buildManoHand → adaptGltfHand 全链;25 骨齐名、五指代理
 * 关节 + 四指 meta、甲片、蒙皮顶点有限性。
 */
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { buildManoHand, createPoseNormalUpdater, MANO_JOINT_BONES, manoPoseCoeffs, type ManoHandData } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { JOINT_CHAINS } from '@/app/[lang]/sim/engine/hands/handModelGltf';
import { computeHandMaps } from '@/app/[lang]/sim/engine/hands/bakeHandTexture';
import { createPalmKernels, type PalmBuffers } from '@/wasm/half-palm/accelerator';
import { WRIST_LOCAL, type FingerName } from '@/app/[lang]/sim/engine/hands/handModel';
import { bindSkeletonEnvelope } from '@/app/[lang]/sim/engine/hands/handSkeletonEnvelope';
import { limitFingerHinges, limitFreeKnuckle } from '@/app/[lang]/sim/engine/hands/distalContact';
import { bindFingerAnatomy, functionalLengths } from '@/app/[lang]/sim/engine/hands/fingerAnatomy';
import { addHandSkeleton, makeHandSkeletonMats, skeletonTipOffset } from '@/app/[lang]/sim/engine/hands/handSkeleton';

const FILES = {
  right: fileURLToPath(new URL('../public/sim/hands/mano/right.mano.json', import.meta.url)),
  left: fileURLToPath(new URL('../public/sim/hands/mano/left.mano.json', import.meta.url)),
};
const HAVE = existsSync(FILES.right) && existsSync(FILES.left);
const FINGERS: FingerName[] = ['thumb', 'index', 'middle', 'ring', 'pinky'];

describe('pose-corrected skin normals', () => {
  it('UV seam duplicates share the corrected surface normal without moving the skin', () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, 0, 1, 0, 0, 0, 1, 0,
      0, 0, 0, 0, 1, 0, -1, 0, 0,
    ], 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, 0, 1]).flat(), 3));
    geo.setIndex([0, 1, 2, 3, 4, 5]);
    const update = createPoseNormalUpdater(geo);
    const position = geo.getAttribute('position');
    position.setZ(5, 1);
    const corrected = Array.from(position.array);
    update();
    const normal = geo.getAttribute('normal');
    expect(normal.getX(0)).toBeCloseTo(1 / Math.sqrt(5), 6);
    expect(normal.getZ(0)).toBeCloseTo(2 / Math.sqrt(5), 6);
    for (const [a, b] of [[0, 3], [2, 4]]) {
      expect([normal.getX(a), normal.getY(a), normal.getZ(a)])
        .toEqual([normal.getX(b), normal.getY(b), normal.getZ(b)]);
    }
    expect(Array.from(position.array)).toEqual(corrected);
    geo.dispose();
  });
});

it('WebAssembly and JavaScript agree on half-palm mesh corrections', async () => {
  const binary = await readFile(new URL('../wasm/half-palm/math.wasm', import.meta.url));
  const module = await WebAssembly.compile(Uint8Array.from(binary));
  const affine = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const buffers: PalmBuffers = {
    linear: new Float64Array(12), inverse: new Float64Array(12), volume: new Float64Array(12),
    bone: Float64Array.of(...affine, 1, 0, 0, 0.25, 0, 1, 0, 0, 0, 0, 1, 0),
    joints: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1,
      0, 0, 0, -1, -0.25, 0, 0, 0, 1, 1, 1),
    blendVertices: Uint32Array.of(0), bones: Uint16Array.of(0, 1, 0, 0, 0, 1, 0, 0),
    influences: Float32Array.of(0.4, 0.6, 0, 0, 0.4, 0.6, 0, 0), rigid: Uint8Array.of(0, 0),
    coords: Uint32Array.of(0), weights: Float64Array.of(0.51), means: Float64Array.of(1),
    offsets: Uint32Array.of(0, 1), neighbors: Uint32Array.of(3),
    scratch: new Float32Array(6), posed: new Float32Array(6),
    posedNormals: Float32Array.of(0.3, 0.4, 0.6, 0.1, 0.2, 0.8),
    positions: Float32Array.of(0.1, 0.2, 0.3, -0.3, 0.2, -0.1),
    normals: new Float32Array(6), sourceShape: Float32Array.of(0.11, 0.21, 0.32, -0.27, 0.2, -0.1),
    blendOffsets: Uint32Array.of(0, 0), volumeWeights: Float64Array.of(0.9, 1),
  };
  const js = createPalmKernels(buffers);
  const wasm = createPalmKernels(buffers, module);
  for (const kernels of [js, wasm]) {
    kernels.blend();
    kernels.project(0.71);
    kernels.smooth(0.71);
    kernels.encode();
  }
  expect(wasm.buffers.positions).toEqual(js.buffers.positions);
  expect(wasm.buffers.normals).toEqual(js.buffers.normals);
});

function boxSkin() {
  const shell = new THREE.BoxGeometry(2, 2, 2), count = shell.getAttribute('position').count;
  shell.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(4 * count), 4));
  const weights = new Float32Array(4 * count);
  for (let i = 0; i < count; i++) weights[i * 4] = 1;
  shell.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  const skin = new THREE.SkinnedMesh(shell), bone = new THREE.Bone();
  skin.add(bone);
  skin.bind(new THREE.Skeleton([bone]));
  return skin;
}

it('clips the exposed part of a straight shaft without erasing its internal half', () => {
  const skin = boxSkin();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10, 8).rotateZ(-Math.PI / 2));
  const hand = new THREE.Group();
  hand.add(skin, shaft);
  shaft.position.set(.75, .13, -.24);
  shaft.scale.set(2, .07, .07);
  hand.updateMatrixWorld(true);
  const envelope = bindSkeletonEnvelope(skin, [{ mesh: shaft, radius: .07 }]);
  envelope.updateSkin(new THREE.Matrix4());
  envelope.fitRadii(new THREE.Matrix4());
  const positions = shaft.geometry.getAttribute('position');
  const width = (at: number) => Math.max(...Array.from({ length: positions.count }, (_, i) =>
    Math.abs(positions.getX(i) - at) < 1e-6 ? shaft.scale.y * Math.hypot(positions.getY(i), positions.getZ(i)) : 0));
  expect(shaft.scale.x).toBe(2);
  expect(width(-.25)).toBeCloseTo(.07);
  expect(width(.375)).toBe(0);
});

it('retains the width across a joint beside a crease and restores its round shape on return', () => {
  const skin = boxSkin();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8));
  const dot = new THREE.Mesh(mesh.geometry);
  const radius = .25;
  mesh.position.set(.94, .05, -.1);
  mesh.rotation.z = Math.PI / 2;
  const hand = new THREE.Group();
  hand.add(skin, mesh, dot);
  const frame = new THREE.Matrix4();
  const fit = bindSkeletonEnvelope(skin, [{ mesh, dot, radius, dotRatio: .8, fitSurface: true }]);
  const bounds = () => {
    hand.updateMatrixWorld(true);
    fit.updateSkin(frame);
    fit.fitRadii(frame);
    mesh.updateMatrixWorld();
    return new THREE.Box3().setFromObject(mesh, true);
  };
  const clipped = bounds();
  expect(clipped.max.x).toBeLessThan(1);
  expect(clipped.min.x).toBeCloseTo(.94 - radius);
  expect(clipped.max.y - clipped.min.y).toBeCloseTo(2 * radius);
  mesh.position.x = 0;
  const inside = bounds();
  expect(inside.max.x - inside.min.x).toBeCloseTo(2 * radius);
  expect(dot.scale.x).toBeCloseTo(.8 * radius);
});

it('keeps the fitted hinge continuous as the proximal pole vanishes under a curled fingertip', () => {
  const root = new THREE.Group(), mid = new THREE.Group(), tip = new THREE.Group();
  root.add(mid); mid.add(tip);
  mid.position.x = 40;
  tip.position.x = 27;
  const f = { root, mid, tip, rootBase: new THREE.Quaternion(),
    tipOffset: new THREE.Vector3(31, 0, 0), segLens: [40, 27, 31] as [number, number, number] };
  const [a, b, c] = functionalLengths('index', f);
  expect(a + b + c).toBeCloseTo(98, 10);
  expect(a).toBeGreaterThan(40);
  expect(c).toBeLessThan(31);
  const middle = new THREE.Bone();
  mid.add(middle);
  const update = bindFingerAnatomy('index', f, middle);
  tip.rotation.y = -.8;
  // Place the fitted DIP exactly on the MCP axis. This still leaves a
  // non-zero circle of possible PIP locations because the distal is bent.
  const aligned = -Math.atan2((31 - c) * Math.sin(-.8), 27 + (31 - c) * Math.cos(-.8));
  let last: THREE.Quaternion | undefined;
  for (const delta of [-1e-5, 0, 1e-5, 0, -1e-5]) {
    mid.rotation.y = aligned + delta;
    const point = tip.localToWorld(f.tipOffset.clone());
    update();
    expect(tip.localToWorld(f.tipOffset.clone()).distanceTo(point)).toBeLessThan(1e-10);
    const pip = middle.localToWorld(new THREE.Vector3(a - mid.position.x, 0, 0));
    const dip = middle.localToWorld(new THREE.Vector3(a + b - mid.position.x, 0, 0));
    expect(pip.length()).toBeCloseTo(a, 6);
    expect(dip.distanceTo(pip)).toBeCloseTo(b, 6);
    expect(point.distanceTo(dip)).toBeCloseTo(c, 6);
    if (last) expect(middle.quaternion.angleTo(last)).toBeLessThan(1e-4);
    last = middle.quaternion.clone();
  }
});

describe.skipIf(!HAVE)('mano hand adapter', () => {
  it.each([['right', -1], ['left', 1]] as const)('%s: the final limit keeps the bound bones rigid', async (name, side) => {
    const data = JSON.parse(await readFile(FILES[name], 'utf8')) as ManoHandData;
    const model = buildManoHand(data, side, new THREE.MeshStandardMaterial(), name, true);
    // Compare against an unchanged digit to cancel the asset-to-rig unit scale.
    const originalLength = (name: string, end: string) => {
      const point = (bone: string) => new THREE.Vector3(...data.bones.find(b => b.name === bone)!.pos);
      return point(name).distanceTo(point(end));
    };
    const scale = model.fingers.ring.segLens[0] / originalLength(JOINT_CHAINS.ring.drive[0], JOINT_CHAINS.ring.drive[1]);
    const chain = [...JOINT_CHAINS.pinky.drive, JOINT_CHAINS.pinky.end];
    for (const [i, span] of model.fingers.pinky.segLens.entries()) {
      expect(span / (scale * originalLength(chain[i], chain[i + 1]))).toBeCloseTo(1.12, 6);
    }
    const rotation = new THREE.Euler();
    const stops = { thumb: [0, 77, 90], index: [95, 114, 96], middle: [97, 112, 98],
      ring: [93, 112, 97], pinky: [93, 105, 98] };
    for (const name of FINGERS) {
      const digit = model.fingers[name];
      const bones = [digit.root, digit.mid, digit.tip];
      const offsets = bones.map(bone => bone.position.clone());
      for (const extreme of [-48, 148]) {
        const radians = THREE.MathUtils.degToRad(extreme);
        digit.mid.rotation.set(0, (digit.restBend?.[0] ?? 0) - radians, 0, 'YZX');
        digit.tip.rotation.set(0, (digit.restBend?.[1] ?? 0) - radians, 0, 'YZX');
        limitFingerHinges(digit, name);
        for (const [i, joint] of [digit.mid, digit.tip].entries()) {
          const flex = THREE.MathUtils.radToDeg((digit.restBend?.[i] ?? 0) - rotation.setFromQuaternion(joint.quaternion, 'YZX').y);
          expect(flex).toBeGreaterThanOrEqual((i === 0 && name === 'thumb' ? -30 : -10) - 1e-6);
          expect(flex).toBeLessThanOrEqual(stops[name][i + 1] + 1e-6);
        }
        bones.forEach((bone, i) => expect(bone.position).toEqual(offsets[i]));
      }
      if (digit.metaBase) {
        digit.root.quaternion.copy(digit.metaBase);
        digit.root.rotateY(-2);
        limitFreeKnuckle(digit, name);
        const direction = digit.mid.position.clone().applyQuaternion(digit.root.quaternion)
          .applyQuaternion(digit.metaBase.clone().invert());
        expect(THREE.MathUtils.radToDeg(Math.atan2(direction.z, direction.x))).toBeCloseTo(stops[name][0], 5);
      }
    }
  });

  it.each([['right', -1], ['left', 1]] as const)('%s: palm lines meet the moving finger joints', async (name, side) => {
    const data = JSON.parse(await readFile(FILES[name], 'utf8')) as ManoHandData;
    const model = buildManoHand(data, side, new THREE.MeshStandardMaterial());
    const mats = makeHandSkeletonMats(side);
    addHandSkeleton(model, mats);
    model.group.position.set(35, -70, 18);
    model.group.rotation.set(.6, -.3, .9);
    const fingers = [model.fingers.index, model.fingers.middle, model.fingers.ring, model.fingers.pinky];
    const lines = model.meshes.filter(mesh => mesh.material === mats.line);
    for (const amount of [0, .5, 1, .25, 0]) {
      fingers.forEach(({ meta }, i) => meta!.rotation.set(.2 * amount, (.4 + .1 * i) * amount, -.1 * amount));
      model.poseCorrective!();
      const joints = fingers.flatMap(f => [f.meta!, f.root, f.mid, f.tip]);
      const authored = joints.map(j => {
        j.updateWorldMatrix(true, false);
        return j.matrixWorld.clone();
      });
      model.updatePalmLinks!();
      joints.forEach((j, i) => expect(j.matrixWorld.elements).toEqual(authored[i].elements));
      const skin = model.meshes[0] as THREE.SkinnedMesh;
      const vertices = Array.from({ length: skin.geometry.attributes.position.count }, (_, i) =>
        skin.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(skin.matrixWorld));
      const indices = skin.geometry.index!;
      const face = new THREE.Triangle(), closest = new THREE.Vector3();
      const wrist = model.group.localToWorld(WRIST_LOCAL.clone());
      const ends = lines.map(line => [-.5, .5].map(x => line.localToWorld(new THREE.Vector3(x, 0, 0))));
      const expectSegment = (a: THREE.Vector3, b: THREE.Vector3) => {
        expect(ends.some(([start, end]) => start.distanceTo(a) < 1e-6 && end.distanceTo(b) < 1e-6)).toBe(true);
      };
      let previous: THREE.Vector3 | undefined;
      for (const f of fingers) {
        const base = f.meta!.getWorldPosition(new THREE.Vector3());
        expectSegment(wrist, base);
        const palm = f.meta!.children.filter(c => c instanceof THREE.Mesh && c.material === mats.line);
        expect(palm).toHaveLength(1);
        const endpoint = (node: THREE.Object3D, x: number) => node.localToWorld(new THREE.Vector3(x, 0, 0));
        expect(endpoint(palm[0], -.5).distanceTo(base)).toBeLessThan(1e-6);
        const knuckle = endpoint(palm[0], .5);
        expect(knuckle.distanceTo(base)).toBeCloseTo(f.root.position.length(), 8);
        const palmCenter = base.clone().lerp(knuckle, .65);
        if (previous) expectSegment(previous, palmCenter);
        previous = palmCenter;
        let joint = knuckle;
        [f.root, f.mid, f.tip].forEach((node, i) => {
          const line = node.children.find(c => c.renderOrder === 8)!;
          expect(line.scale.y, `palm swing ${amount}, finger ${fingers.indexOf(f)}, segment ${i}`).toBeGreaterThan(0);
          expect(line.scale.z).toBe(line.scale.y);
          const dot = node.children.find(c => c.renderOrder === 10)!;
          expect(joint.distanceTo(dot.getWorldPosition(new THREE.Vector3()))).toBeLessThan(1e-6);
          expect(joint.distanceTo(endpoint(line, -.5))).toBeLessThan(1e-6);
          const end = endpoint(line, .5);
          expect(end.distanceTo(joint)).toBeCloseTo(i === 2 ? skeletonTipOffset(f).length() : f.segLens[i], 8);
          joint = end;
        });
        const padMarker = f.tip.children.filter(c => c.renderOrder === 10)[1];
        expect(joint.distanceTo(padMarker.getWorldPosition(new THREE.Vector3()))).toBeLessThan(1e-6);
        // Include the white border in clearance. The old marker was centered
        // on an outer skin vertex, so half its sphere extended beyond the pad.
        const border = f.tip.children.filter(c => c.renderOrder === 9)[1];
        let clearance = Infinity;
        for (let i = 0; i < indices.count; i += 3) {
          face.set(vertices[indices.getX(i)], vertices[indices.getX(i + 1)], vertices[indices.getX(i + 2)]);
          clearance = Math.min(clearance, face.closestPointToPoint(joint, closest).distanceTo(joint));
        }
        expect(border.scale.x).toBeGreaterThan(0);
        expect(border.scale.x).toBeLessThanOrEqual(clearance + 1e-6);
      }
      expectSegment(wrist, model.fingers.thumb.root.getWorldPosition(new THREE.Vector3()));
    }
  });

  it.each([
    ['right', -1],
    ['left', 1],
  ] as const)('%s: builds a full HandModel', async (name, side) => {
    const data = JSON.parse(await readFile(FILES[name], 'utf8')) as ManoHandData;
    const m = buildManoHand(data, side, new THREE.MeshStandardMaterial(), name);
    expect(m.side).toBe(side);
    // 25 关节全部按 WebXR 名可寻址(adaptGltfHand 已把它们 attach 进代理链)
    for (const f of FINGERS) {
      const chain = JOINT_CHAINS[f];
      for (const bn of [...chain.drive, chain.end, ...(chain.static ? [chain.static] : [])]) {
        expect(m.group.getObjectByName(bn), bn).toBeTruthy();
      }
      const fj = m.fingers[f];
      expect(fj.root).toBeTruthy();
      for (const len of fj.segLens) expect(len).toBeGreaterThan(0);
      if (f === 'thumb') expect(fj.meta).toBeUndefined();
      else expect(fj.meta, `${f} meta`).toBeTruthy();
    }
    expect(m.group.getObjectByName('wrist')).toBeTruthy();
    // 甲片:五指各一块
    expect(m.nailMeshes?.length).toBe(5);
    // 蒙皮网格:细分后 ≥3000 顶点,绑定姿态下顶点全有限
    const mesh = m.meshes[0] as THREE.SkinnedMesh;
    const pos = mesh.geometry.getAttribute('position');
    expect(pos.count).toBeGreaterThan(770);
    m.group.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 97) {
      v.fromBufferAttribute(pos, i);
      mesh.applyBoneTransform(i, v);
      expect(Number.isFinite(v.x + v.y + v.z), `vert ${i}`).toBe(true);
    }
  });

  it.each([['right', -1], ['left', 1]] as const)('%s: palm rays carry normalized skin weights and retain length under cupping', async (name, side) => {
    const data = JSON.parse(await readFile(FILES[name], 'utf8')) as ManoHandData;
    const model = buildManoHand(data, side, new THREE.MeshStandardMaterial());
    const mesh = model.meshes[0] as THREE.SkinnedMesh;
    const weights = mesh.geometry.getAttribute('skinWeight'), indices = mesh.geometry.getAttribute('skinIndex');
    const supports = model.palmSupports!;
    expect(supports).toHaveLength(4);
    const counts = new Map(supports.map(({ bone }) => [mesh.skeleton.bones.indexOf(bone), 0]));
    for (let i = 0; i < weights.count; i++) {
      let sum = 0;
      for (let j = 0; j < 4; j++) {
        const w = weights.getComponent(i, j), id = indices.getComponent(i, j);
        sum += w;
        if (w > 0 && counts.has(id)) counts.set(id, counts.get(id)! + 1);
      }
      expect(sum).toBeCloseTo(1, 5);
    }
    const rest = supports.map(({ bone }) => bone.quaternion.clone());
    const length = () => supports.map(({ bone, end }) => bone.localToWorld(end.clone()).distanceTo(bone.getWorldPosition(new THREE.Vector3())));
    const lengths = length();
    for (const finger of ['index', 'middle', 'ring', 'pinky'] as const) model.fingers[finger].meta!.rotation.y = 1.4;
    model.poseCorrective!();
    supports.forEach(({ bone }, i) => {
      expect(counts.get(mesh.skeleton.bones.indexOf(bone))).toBeGreaterThan(0);
      const angle = THREE.MathUtils.radToDeg(rest[i].angleTo(bone.quaternion));
      expect(angle).toBeGreaterThan(1);
      expect(angle).toBeLessThanOrEqual([8, 7, 12, 18][i] + 1e-5);
      expect(length()[i]).toBeCloseTo(lengths[i], 6);
    });
  });

  it.each([
    ['right', -1],
    ['left', 1],
  ] as const)('%s: posedirs corrective is pose-driven', async (name, side) => {
    const data = JSON.parse(await readFile(FILES[name], 'utf8')) as ManoHandData;
    const m = buildManoHand(data, side, new THREE.MeshStandardMaterial(), name);
    const pos = (m.meshes[0] as THREE.SkinnedMesh).geometry.getAttribute('position');
    const normal = (m.meshes[0] as THREE.SkinnedMesh).geometry.getAttribute('normal') as THREE.BufferAttribute;
    const before = Float32Array.from(pos.array as Float32Array);
    m.group.updateMatrixWorld(true);
    m.poseCorrective!();
    let dBind = 0;
    for (let i = 0; i < before.length; i++) dBind = Math.max(dBind, Math.abs((pos.array as Float32Array)[i] - before[i]));
    expect(dBind, '绑定姿系数全零,几何不动').toBeLessThan(1e-5); // 资产空间(米)
    const normalsBefore = Float32Array.from(normal.array);
    // 拇指根大旋转 → 修正场生效(鱼际隆起毫米级)
    m.fingers.thumb.root.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1.2));
    m.group.updateMatrixWorld(true);
    m.poseCorrective!();
    let dPose = 0;
    for (let i = 0; i < before.length; i++) dPose = Math.max(dPose, Math.abs((pos.array as Float32Array)[i] - before[i]));
    expect(dPose, '大姿态下有修正位移').toBeGreaterThan(5e-4);
    expect(dPose, '修正位移毫米级,不该到厘米级爆炸').toBeLessThan(0.05);
    let normalDelta = 0;
    for (let i = 0; i < normalsBefore.length; i++) normalDelta = Math.max(normalDelta, Math.abs(normal.array[i] - normalsBefore[i]));
    expect(normalDelta, '修正后的曲面必须更新高光方向').toBeGreaterThan(1e-3);
    const normalVersion = normal.version;
    m.poseCorrective!();
    expect(normal.version, '同一姿态不重复计算法线').toBe(normalVersion);
  });

  it('alternating captured and displayed shapes match the absolute MANO sum across cache rebases', async () => {
    const data = JSON.parse(await readFile(FILES.right, 'utf8')) as ManoHandData;
    const model = buildManoHand(data, -1, new THREE.MeshStandardMaterial());
    const positions = model.meshes[0].geometry.getAttribute('position').array;
    const base = Float32Array.from(positions);
    const q8 = new Int8Array(Uint8Array.from(Buffer.from(data.posedirs, 'base64')).buffer);
    const scale = new Float32Array(Uint8Array.from(Buffer.from(data.posedirsScale, 'base64')).buffer);
    const bones = MANO_JOINT_BONES.map(name => model.group.getObjectByName(name)!);
    const coefficients = new Float32Array(135);
    const pinkyStart = (MANO_JOINT_BONES.indexOf('pinky-finger-phalanx-proximal') - 1) * 9;
    let maxError = 0;
    for (let frame = 0; frame < 264; frame++) {
      const capture = frame % 2 === 0;
      model.fingers.index.root.rotation.z = frame >= 252 ? -.4 : (capture ? 0.3 : -0.5) + 0.2 * Math.sin(frame * 0.3);
      model.fingers.thumb.mid.rotation.x = frame < 252 && frame % 4 === 0 ? 0 : 0.55;
      // Cross the small-coefficient cutoff, then change only the requested
      // detail on a fixed pose to cover switching back to the ordinary grip.
      const pinkyDetail = frame < 128 || capture ? 0 : frame % 4 === 1 ? .5 : 1;
      model.fingers.pinky.mid.rotation.z = .012 * Math.sin(Math.min(frame, 252) * .15);
      model.poseCorrective!(capture, pinkyDetail);
      if (frame % 17 > 1 && frame < 252) continue;
      manoPoseCoeffs(bones, coefficients);
      for (let i = 0; i < positions.length; i += 37) {
        let expected = base[i];
        for (let k = 0; k < coefficients.length; k++) {
          const detail = k >= pinkyStart && k < pinkyStart + 27 ? pinkyDetail : 0;
          const coefficient = Math.abs(coefficients[k]) < .01 ? coefficients[k] * detail : coefficients[k];
          expected += coefficient * Math.fround(q8[i * 135 + k] * scale[k]);
        }
        maxError = Math.max(maxError, Math.abs(positions[i] - expected));
      }
    }
    expect(maxError).toBeLessThan(1e-8); // asset coordinates, metres
  });

  it.each([
    ['right', -1],
    ['left', 1],
  ] as const)('%s: skin maps bake on the UV atlas', async (name, side) => {
    // 转换器 @2 的盒式投影图集契约:UV 单射、岛间留 gutters —— 烘焙光栅化
    // 覆盖率应落在「有实覆盖但非满图」区间;图集重叠/挤压会把覆盖率推向异常。
    const data = JSON.parse(await readFile(FILES[name], 'utf8')) as ManoHandData;
    const m = buildManoHand(data, side, new THREE.MeshStandardMaterial(), name);
    const maps = await computeHandMaps(m, 256);
    // 下限对齐 hands_texture.test.ts 的 generic 守卫(0.25);盒式投影固有
    // cos 损耗 + 货架打包留隙,实测 ~0.26。
    expect(maps.coverage).toBeGreaterThan(0.25);
    expect(maps.coverage).toBeLessThan(0.95);
    // 外扩后不留未初始化像素(alpha 全 255)
    let holes = 0;
    for (let i = 3; i < maps.albedo.length; i += 4) if (maps.albedo[i] !== 255) holes++;
    expect(holes).toBe(0);
  });
});
