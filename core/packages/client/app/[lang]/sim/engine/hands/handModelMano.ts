/**
 * /sim 手部模型 — MANO 加载层(MPI MANO,用户自持授权;资产不入公开 repo,
 * 由 scripts/convert-mano.py 逐机转换到 public/sim/hands/mano/,gitignored)。
 *
 * 思路:转换器已把 MANO 的 16 关节 + 合成关节(四指掌骨 / 五指尖)排成
 * **WebXR 25 关节同名骨骼** + 蒙皮网格 —— 这里只负责把 JSON 解码回
 * THREE.Bone/SkinnedMesh(平铺层级,同 generic-hand GLB 风格),然后整包交给
 * `adaptGltfHand` 走与 generic-hand 完全相同的适配(手系对齐 / 等比缩放 /
 * 代理关节 / meta 掌骨 / 立体甲片 / 顶点明暗)。rig、姿态通道、求解探针全部
 * 零分叉复用;逐资产差异只剩两个标定值(拇指绑定滚转 / 甲宽比例表)。
 *
 * MANO vs generic-hand 的真实差异(为什么值得做):参数化人手扫描模型,
 * 拇指 CMC 是腕上独立真关节、掌型比例解剖准确 —— r11 在 generic-hand 上
 * 证明「真 CMC 沉 D 层」超出该资产可行域,MANO 是下一个自由度上限。
 * 注意:MANO 无作者 UV;转换器 @2 起生成盒式投影无重叠 UV 图集(接缝顶点
 * 复制 + 显式平滑法线),bakeHandTextures(UV 光栅化 + 3D 域特征求值,对
 * 图集布局无要求、只要求单射)与 generic 同路径烘焙,MANO 同享皮肤贴图。
 */
import { bindPalmArch } from './palmArch';
import { blendWristSurface } from './wristSurface';
import * as THREE from "three";
import { createNormalKernel, loadPalmModule } from '@/wasm/half-palm/accelerator';
import { BROWSER_STATIC_ORIGIN, staticUrl } from "@/lib/stats-base";
import { adaptGltfHand, JOINT_CHAINS } from "./handModelGltf";
import { bindFingerAnatomy, controlRotation } from './fingerAnatomy';
import { type FingerName, type HandModel } from "./handModel";

/** scripts/convert-mano.py 的输出格式(@2:盒式投影无重叠 UV 图集 + 接缝顶点
 *  复制 + 显式平滑法线 —— 供 bakeHandTextures 走与 generic 相同的烘焙路径)。 */
export interface ManoHandData {
  format: string;
  hand: "right" | "left";
  counts: { verts: number; faces: number };
  bones: { name: string; pos: [number, number, number] }[];
  position: string; // b64 float32 (n,3)
  normal: string;   // b64 float32 (n,3) — 接缝复制前算的平滑法线(复制后再算会有硬缝)
  index: string;    // b64 uint32 (f,3)
  uv: string;       // b64 float32 (n,2) — 无重叠图集(烘焙贴图要求单射)
  skinIndex: string; // b64 uint8 (n,4) — 25 骨列表内的索引
  skinWeight: string; // b64 float32 (n,4) 已归一
  /** 姿态修正 blendshape(int8,(n,3,135) C 序;系数 k=(j−1)·9+a·3+b 对应
   *  MANO 关节 j 局部旋转 (R−I)_ab)。 */
  posedirs: string;
  posedirsScale: string; // b64 float32 (135,) 逐系数反量化尺度
  /** @4:融合前臂的绑定臂伸向(腕→肘,资产空间单位向量;左手已镜像)。 */
  forearmDir: [number, number, number];
  /** 融合手系基 Rm(行优先 3×3,列 = fwd/ym/zm;左手已镜像)。全身体 rig
   *  焊臂用;旧资产可缺(体臂退化为静止姿)。 */
  handFrame?: number[][];
}

/** 拇指弯曲平面 roll(rad,MANO 绑定解剖系)。generic-hand 是 2.074;MANO
 *  模板拇指的旋前角不同,此值 = 资产到位后按「甲片落在拇指背脊线上 +
 *  curl 朝掌心收」目测/探针标定。初值 0.9 ≈ 平摊模板拇指外旋 ~50° 的解剖
 *  经验值,标定后更新(改它必须重跑 MANO home 求解)。 */
export const MANO_THUMB_ROLL = 0.9;

/** MANO 甲宽比例表(K = 背侧指尖满宽 ÷ 末节长)。2026-07-11 探针
 *  MEASURE_NAILK=1 MODEL=mano 实测(真实解剖比例,远窄于 generic-hand 胖低模;
 *  重跑转换器后需复测)。 */
export const MANO_NAIL_HALFW_K: Partial<Record<FingerName, number>> = {
  thumb: 0.227, index: 0.267, middle: 0.272, ring: 0.26, pinky: 0.274,
};

function b64ToArrayBuffer(s: string): ArrayBuffer {
  if (typeof atob === "function") {
    const bin = atob(s);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }
  // Node(vitest 探针路径)
  const buf = Buffer.from(s, "base64");
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

/** Lengthen the three little-finger phalanges in the bind pose. Transport
 * each skin cross-section along its segment, retaining its width and blending
 * continuously into the web according to the original MANO skin weights. */
function fitLittleFinger(data: ManoHandData, positions: Float32Array, indices: Uint8Array, weights: Float32Array) {
  const chain = data.bones.map((bone, index) => ({ bone, index }))
    .filter(({ bone }) => bone.name.startsWith('pinky-finger-') && !bone.name.endsWith('metacarpal'));
  const joints = chain.map(({ bone }) => new THREE.Vector3(...bone.pos));
  const segments = joints.slice(1).map((end, i) => new THREE.Line3(joints[i], end));
  const owners = new Set(chain.map(({ index }) => index));
  const vertex = new THREE.Vector3(), nearest = new THREE.Vector3(), sample = new THREE.Vector3();
  const extension = .12;
  for (let i = 0; i < positions.length / 3; i++) {
    let weight = 0;
    for (let k = 4 * i; k < 4 * i + 4; k++) if (owners.has(indices[k])) weight += weights[k];
    if (!weight) continue;
    vertex.fromArray(positions, 3 * i);
    let distance = Infinity;
    for (const segment of segments) {
      segment.closestPointToPoint(vertex, true, sample);
      const squared = sample.distanceToSquared(vertex);
      if (squared < distance) { distance = squared; nearest.copy(sample); }
    }
    vertex.addScaledVector(nearest.sub(joints[0]), extension * weight).toArray(positions, 3 * i);
  }
  const bones = data.bones.slice();
  for (const [i, { bone, index }] of chain.entries()) {
    const pos = joints[i].clone().sub(joints[0]).multiplyScalar(1 + extension).add(joints[0]);
    bones[index] = { ...bone, pos: [pos.x, pos.y, pos.z] };
  }
  return bones;
}

/** 纯构建步(无 fetch):转换 JSON → HandModel。探针/测试用 fs 读文件直喂。 */
export function buildManoHand(data: ManoHandData, side: 1 | -1, skinMat: THREE.Material, label = "mano", extendedLittle = side === 1): HandModel {
  if (data.format !== "cuberoot-mano-hand@4") {
    throw new Error(`mano hand ${label}: unknown format ${data.format} — re-run scripts/convert-mano.py`);
  }
  if ((side === -1 && data.hand !== "right") || (side === 1 && data.hand !== "left")) {
    throw new Error(`mano hand ${label}: side/hand mismatch (side ${side}, file ${data.hand})`);
  }
  const pos = new Float32Array(b64ToArrayBuffer(data.position));
  const nrm = new Float32Array(b64ToArrayBuffer(data.normal));
  const idx = new Uint32Array(b64ToArrayBuffer(data.index));
  const uv = new Float32Array(b64ToArrayBuffer(data.uv));
  const skinIndex = new Uint8Array(b64ToArrayBuffer(data.skinIndex));
  const skinWeight = new Float32Array(b64ToArrayBuffer(data.skinWeight));
  const n = data.counts.verts;
  if (pos.length !== n * 3 || nrm.length !== n * 3 || skinIndex.length !== n * 4 || skinWeight.length !== n * 4) {
    throw new Error(`mano hand ${label}: buffer size mismatch`);
  }

  // 平铺骨骼(同 generic-hand GLB 的 WebXR 追踪风格):全部 Bone 挂同一根,
  // 局部位置 = 绑定位;adaptGltfHand 会按代理关节链 attach() 重组。
  const src = new THREE.Group();
  src.name = `mano-${data.hand}`;
  const bones: THREE.Bone[] = [];
  for (const b of extendedLittle ? fitLittleFinger(data, pos, skinIndex, skinWeight) : data.bones) {
    const bone = new THREE.Bone();
    bone.name = b.name;
    bone.position.set(b.pos[0], b.pos[1], b.pos[2]);
    src.add(bone);
    bones.push(bone);
  }

  if (data.handFrame) {
    const frame = data.handFrame;
    const palm = new THREE.Vector3(frame[0][2], frame[1][2], frame[2][2]);
    blendWristSurface(pos, idx, bones[0].position, new THREE.Vector3(...data.forearmDir).negate(), palm);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  // 法线用转换器给的(接缝复制前的平滑法线)—— computeVertexNormals 会沿
  // UV 岛边界(顶点已复制)算出硬缝。
  geo.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(Array.from(skinIndex), 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));

  const attachPalm = bindPalmArch(src, bones, geo);
  const mesh = new THREE.SkinnedMesh(geo, skinMat);
  mesh.name = `mano-${data.hand}-skin`;
  src.add(mesh);
  src.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones), mesh.matrixWorld);

  const model = adaptGltfHand(src, side, skinMat, label, {
    thumbRoll: MANO_THUMB_ROLL,
    nailHalfWK: MANO_NAIL_HALFW_K,
    // The dorsal thumb tapers before the tip. A flat ridge leaves opposing
    // nail edges above the fingertip even with both pads seated on B.
    thumbNailRidge: { middle: .65, tip: .30 },
    forearmDirAsset: data.forearmDir,
    handFrame: data.handFrame,
  });
  model.extendedLittleFinger = extendedLittle;
  if (extendedLittle) model.unfittedSurface = () => new Float32Array(b64ToArrayBuffer(data.position));
  model.withLittleFingerFit = extended => buildManoHand(data, side, skinMat, label, extended);
  const updatePalm = attachPalm(model);
  const fingers = (['index', 'middle', 'ring', 'pinky'] as const).map(name => {
    const [, mid] = JOINT_CHAINS[name].drive;
    return bindFingerAnatomy(name, model.fingers[name], model.group.getObjectByName(mid) as THREE.Bone);
  });
  const correct = makePoseCorrective(model, geo, data, n);
  const refresh = () => { for (const update of fingers) update(); };
  model.refreshFingerBones = refresh;
  model.poseCorrective = (positionsOnly, pinkyDetail) => {
    updatePalm();
    refresh();
    correct(positionsOnly, pinkyDetail);
  };
  return model;
}

/** MANO 关节 id(1..15,标准 kintree 序)→ WebXR 骨名;parent[j] 见 MANO
 *  kintree(四指近节的父 = 腕,MANO 无掌骨关节 —— 合成 meta 的旋转会并入
 *  近节相对腕的局部旋转,posedirs 语义正确)。onepiece 傀儡层(smplxBody)
 *  按同序配对活手骨 ↔ 体网格手骨,导出共用。 */
export const MANO_JOINT_BONES: string[] = [
  "wrist",
  "index-finger-phalanx-proximal", "index-finger-phalanx-intermediate", "index-finger-phalanx-distal",
  "middle-finger-phalanx-proximal", "middle-finger-phalanx-intermediate", "middle-finger-phalanx-distal",
  "pinky-finger-phalanx-proximal", "pinky-finger-phalanx-intermediate", "pinky-finger-phalanx-distal",
  "ring-finger-phalanx-proximal", "ring-finger-phalanx-intermediate", "ring-finger-phalanx-distal",
  "thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal",
];
export const MANO_JOINT_PARENT = [-1, 0, 1, 2, 0, 4, 5, 0, 7, 8, 0, 10, 11, 0, 13, 14];

const _jointRotations = MANO_JOINT_BONES.map(() => new THREE.Quaternion());
const _qr = new THREE.Quaternion();
const _mR = new THREE.Matrix4();

/** 姿态修正改变表面形状后更新平滑法线。UV 岛拆开的同位顶点共用面积加权
 * 法线，不能直接 computeVertexNormals()（会把图集边界变成皮肤硬缝）。
 * 拓扑只在绑定姿态建立一次；每次调用复用缓冲，不改几何位置/蒙皮/UV。 */
export function createPoseNormalUpdater(geo: THREE.BufferGeometry, movingVertices?: Uint8Array): () => void {
  const position = geo.getAttribute("position") as THREE.BufferAttribute;
  const normal = geo.getAttribute("normal") as THREE.BufferAttribute;
  const index = geo.getIndex();
  const welded = new Uint32Array(position.count);
  const groups = new Map<string, number>();
  for (let i = 0; i < position.count; i++) {
    const key = `${position.getX(i)},${position.getY(i)},${position.getZ(i)}`;
    let group = groups.get(key);
    if (group === undefined) { group = groups.size; groups.set(key, group); }
    welded[i] = group * 3;
  }
  const sum = new Float32Array(groups.size * 3);
  const count = index?.count ?? position.count;
  const corners = Uint32Array.from({ length: count }, (_, i) => index ? index.getX(i) : i);
  const allVertices = Uint32Array.from({ length: position.count }, (_, i) => i);
  const allGroups = Uint32Array.from({ length: groups.size }, (_, i) => i * 3);
  let changedCorners = corners, changedGroups = allGroups, changedVertices = allVertices;
  if (movingVertices) {
    const moves = new Uint8Array(sum.length);
    for (let i = 0; i < corners.length; i += 3) {
      const a = corners[i], b = corners[i + 1], c = corners[i + 2];
      if (movingVertices[a] || movingVertices[b] || movingVertices[c])
        moves[welded[a]] = moves[welded[b]] = moves[welded[c]] = 1;
    }
    // A fixed face can still contribute to a moving normal at the boundary.
    // Keep those faces in their original order for the same rounded sum.
    const active: number[] = [];
    for (let i = 0; i < corners.length; i += 3) {
      const a = corners[i], b = corners[i + 1], c = corners[i + 2];
      if (moves[welded[a]] || moves[welded[b]] || moves[welded[c]]) active.push(a, b, c);
    }
    changedCorners = Uint32Array.from(active);
    changedGroups = allGroups.filter(i => moves[i]);
    changedVertices = allVertices.filter(i => moves[welded[i]]);
  }
  let initialized = false;
  let accelerated: ReturnType<typeof createNormalKernel> | undefined;
  if (position.array instanceof Float32Array && normal.array instanceof Float32Array
    && position.itemSize === 3 && normal.itemSize === 3 && !position.normalized && !normal.normalized) {
    void loadPalmModule().then(module => {
      if (module) accelerated = createNormalKernel(position.count, {
        sum, welded, corners, groups: allGroups, vertices: allVertices,
        changedCorners, changedGroups, changedVertices,
      }, module);
    }).catch(() => { /* Keep the JavaScript normal updater. */ });
  }
  return () => {
    if (accelerated) {
      accelerated(position.array as Float32Array, normal.array as Float32Array, initialized);
      normal.needsUpdate = true;
      initialized = true;
      return;
    }
    sum.fill(0);
    const xyz = position.array;
    const faces = initialized ? changedCorners : corners;
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i], b = faces[i + 1], c = faces[i + 2];
      const ax = xyz[a * 3], ay = xyz[a * 3 + 1], az = xyz[a * 3 + 2];
      const bx = xyz[b * 3] - ax, by = xyz[b * 3 + 1] - ay, bz = xyz[b * 3 + 2] - az;
      const cx = xyz[c * 3] - ax, cy = xyz[c * 3 + 1] - ay, cz = xyz[c * 3 + 2] - az;
      const nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx;
      const wa = welded[a], wb = welded[b], wc = welded[c];
      sum[wa] += nx; sum[wa + 1] += ny; sum[wa + 2] += nz;
      sum[wb] += nx; sum[wb + 1] += ny; sum[wb + 2] += nz;
      sum[wc] += nx; sum[wc + 1] += ny; sum[wc + 2] += nz;
    }
    const groupsToUpdate = initialized ? changedGroups : allGroups;
    for (let j = 0; j < groupsToUpdate.length; j++) {
      const i = groupsToUpdate[j];
      const len = Math.sqrt(sum[i] ** 2 + sum[i + 1] ** 2 + sum[i + 2] ** 2);
      if (len > 0) { sum[i] /= len; sum[i + 1] /= len; sum[i + 2] /= len; }
    }
    const vertices = initialized ? changedVertices : allVertices;
    for (let j = 0; j < vertices.length; j++) {
      const i = vertices[j];
      const w = welded[i];
      // 退化面保留原法线，避免零法线进入着色器。
      if (sum[w] !== 0 || sum[w + 1] !== 0 || sum[w + 2] !== 0) normal.setXYZ(i, sum[w], sum[w + 1], sum[w + 2]);
    }
    normal.needsUpdate = true;
    initialized = true;
  };
}

/** posedirs 系数:各 MANO 关节「相对父骨的局部旋转」(R−I) 展平成 135 维。
 *  bones = MANO_JOINT_BONES 同序的 16 个关节对象(世界四元数已刷新)。绑定时
 *  全骨世界四元数 = align(attach 保世界),故 qp⁻¹·qj 直接给出模板系局部旋转
 *  (align 共轭抵消,手根位姿同理)。活手修正与 onepiece 傀儡修正共用。 */
export function manoPoseCoeffs(bones: THREE.Object3D[], c: Float32Array): void {
  for (let j = 0; j < MANO_JOINT_BONES.length; j++) controlRotation(bones[j], _jointRotations[j]);
  for (let j = 1; j <= 15; j++) {
    const _qj = _jointRotations[j], _qp = _jointRotations[MANO_JOINT_PARENT[j]];
    _qr.copy(_qp).invert().multiply(_qj);
    _mR.makeRotationFromQuaternion(_qr);
    const e = _mR.elements; // 列主序
    const o = (j - 1) * 9;
    c[o] = e[0] - 1; c[o + 1] = e[4]; c[o + 2] = e[8];
    c[o + 3] = e[1]; c[o + 4] = e[5] - 1; c[o + 5] = e[9];
    c[o + 6] = e[2]; c[o + 7] = e[6]; c[o + 8] = e[10] - 1;
  }
}

/**
 * posedirs 姿态修正闭包:系数 = 各关节「相对父骨的局部旋转」(R−I) 展平。
 * 关键化简:绑定时全骨世界四元数 = align(inner 对齐变换,attach 保世界),故
 * 模板系局部旋转 = qp_world⁻¹·qj_world 直接可得(align 共轭恰好抵消),手根
 * 世界位姿也在共轭里抵消 —— 待机呼吸(只动手根)系数不变,早退零开销。
 * 位移在模板(资产)空间施加于 geometry.position(蒙皮之前的绑定几何),
 * 修正后同步重算法线，保持关节/鱼际高光随实际曲面变化。
 */
function makePoseCorrective(model: HandModel, geo: THREE.BufferGeometry, data: ManoHandData, n: number): NonNullable<HandModel["poseCorrective"]> {
  const q8 = new Int8Array(b64ToArrayBuffer(data.posedirs));         // (n,3,135)
  const scale = new Float32Array(b64ToArrayBuffer(data.posedirsScale)); // (135,)
  if (q8.length !== n * 3 * 135 || scale.length !== 135) {
    throw new Error(`mano posedirs: buffer size mismatch (${q8.length}, ${scale.length})`);
  }
  // The fused forearm has no MANO offsets and most hand coefficients
  // affect only part of the mesh. Preserve accumulation order and omit
  // exact zeros from the quantized asset.
  const offsets = new Uint32Array(136);
  for (let i = 0; i < q8.length; i++) if (q8[i]) offsets[i % 135 + 1]++;
  for (let k = 0; k < 135; k++) offsets[k + 1] += offsets[k];
  const movingVertices = new Uint8Array(n);
  const cursor = offsets.slice();
  const coord = new Uint32Array(offsets[135]), delta = new Float32Array(coord.length);
  for (let i = 0; i < n * 3; i++) for (let k = 0; k < 135; k++) {
    const value = q8[i * 135 + k];
    if (!value) continue;
    movingVertices[Math.floor(i / 3)] = 1;
    const slot = cursor[k]++;
    coord[slot] = i;
    delta[slot] = value * scale[k];
  }
  const base = new Float32Array((geo.getAttribute("position") as THREE.BufferAttribute).array as Float32Array);
  model.bindSurface = base;
  const bones = MANO_JOINT_BONES.map((name) => {
    const b = model.group.getObjectByName(name);
    if (!b) throw new Error(`mano posedirs: bone ${name} missing`);
    return b;
  });
  const cLast = new Float32Array(135).fill(NaN);
  const c = new Float32Array(135);
  // Capture and display alternate during a half grip. Keep an independent
  // accumulator for each, so a stationary finger's coefficients contribute
  // once even while another finger or the entire wrist is moving.
  const makeCache = () => ({ coefficients: new Float32Array(135), shape: Float64Array.from(base), updates: 0 });
  const display = makeCache();
  let captured: ReturnType<typeof makeCache> | undefined;
  const updateNormals = createPoseNormalUpdater(geo, movingVertices);
  if (data.handFrame) updateNormals();
  let normalsPending = false;
  let previousPinkyDetail = 0;
  const pinkyStart = (MANO_JOINT_BONES.indexOf("pinky-finger-phalanx-proximal") - 1) * 9;
  const pinkyEnd = pinkyStart + 3 * 9;
  return (positionsOnly = false, pinkyDetail = 0) => {
    manoPoseCoeffs(bones, c);
    // Keep the little finger's small corrective shapes continuous through
    // nail roll and release. Its three joints each contribute nine coefficients.
    let dirty = pinkyDetail !== previousPinkyDetail;
    previousPinkyDetail = pinkyDetail;
    for (let k = 0; k < 135; k++) {
      const tolerance = pinkyDetail > 0 && k >= pinkyStart && k < pinkyEnd ? 1e-6 : 1e-3;
      if (!(Math.abs(c[k] - cLast[k]) < tolerance)) { dirty = true; break; }
    }
    if (!dirty) {
      if (normalsPending && !positionsOnly) { updateNormals(); normalsPending = false; }
      return;
    }
    cLast.set(c);
    const attr = geo.getAttribute("position") as THREE.BufferAttribute;
    const out = attr.array as Float32Array;
    const cache = positionsOnly ? (captured ??= makeCache()) : display;
    // Rebase periodically to bound roundoff on arbitrarily long playback.
    // Accumulate in double precision and round once at the mesh boundary.
    if (++cache.updates >= 128) {
      cache.shape.set(base);
      cache.coefficients.fill(0);
      cache.updates = 0;
    }
    for (let k = 0; k < 135; k++) {
      const smallWeight = k >= pinkyStart && k < pinkyEnd ? pinkyDetail : 0;
      const next = Math.abs(c[k]) < 0.01 ? smallWeight * c[k] : c[k];
      const change = next - cache.coefficients[k];
      if (!change) continue;
      cache.coefficients[k] = next;
      for (let i = offsets[k]; i < offsets[k + 1]; i++) cache.shape[coord[i]] += change * delta[i];
    }
    out.set(cache.shape);
    attr.needsUpdate = true;
    normalsPending = positionsOnly;
    if (!positionsOnly) updateNormals();
  };
}

/** 浏览器加载入口(side=-1 → 右手)。资产 gitignored:dev 走本地 public/,
 *  prod 走 static.cuberoot.me(作者授权后手动上传);缺失 404 → 上抛,由 rig
 *  侧显示加载失败并提供重试。内容变更必须 bump ?v=(30 天强缓存,不 bump
 *  = 旧缓存静默降级,2026-07-12 焊臂实测教训)。 */
export async function loadManoHand(side: 1 | -1, skinMat: THREE.Material, signal?: AbortSignal): Promise<HandModel> {
  const name = side === -1 ? "right" : "left";
  const url = `${BROWSER_STATIC_ORIGIN}/sim/hands/mano/${name}.mano.json?v=5`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`mano hand asset missing (${res.status} ${url}) — run scripts/convert-mano.py`);
  const data = (await res.json()) as ManoHandData;
  signal?.throwIfAborted();
  if (!data.handFrame) {
    console.warn(`mano hand asset stale (no handFrame, ${url}) — body arms will stay in T-pose; hard-refresh or re-run scripts/convert-mano.py`);
  }
  return buildManoHand(data, side, skinMat, `${name}.mano.json`);
}

// ---------------------------------------------------------------- SMPL-X 全身(调试查看)

/** convert-mano.py 附带导出的 SMPL-X neutral 全身(米制 T-pose 原样,零变形;
 *  y-up 面朝 +z)。调试开关「SMPL-X 全身」专用 —— 手/前臂比例的上游真值参照。 */
interface SmplxFullBodyData {
  format: string;
  counts: { verts: number; faces: number };
  position: string; // b64 float32 (n,3) 米
  normal: string;   // b64 float32 (n,3)
  index: string;    // b64 uint32 (f,3)
  heightM: number;  // 全身高(米)—— world 侧按它定等比缩放
}

/** 全身资产加载 + 组装几何(米制;缩放由调用方决定)。缺失 404 → 上抛。 */
export async function loadSmplxFullBody(): Promise<{ geometry: THREE.BufferGeometry; heightM: number }> {
  const url = staticUrl("/sim/hands/smplx/fullbody.smplx.json") + "?v=1";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`smplx fullbody asset missing (${res.status} ${url}) — run scripts/convert-mano.py`);
  const data = (await res.json()) as SmplxFullBodyData;
  if (data.format !== "cuberoot-smplx-fullbody@1") {
    throw new Error(`smplx fullbody: unknown format ${data.format} — re-run scripts/convert-mano.py`);
  }
  const n = data.counts.verts;
  const pos = new Float32Array(b64ToArrayBuffer(data.position));
  const nrm = new Float32Array(b64ToArrayBuffer(data.normal));
  const idx = new Uint32Array(b64ToArrayBuffer(data.index));
  if (pos.length !== n * 3 || nrm.length !== n * 3) throw new Error("smplx fullbody: buffer size mismatch");
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return { geometry: geo, heightM: data.heightM };
}
